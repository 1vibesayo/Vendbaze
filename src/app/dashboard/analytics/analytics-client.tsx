
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
  Eye,
  Globe2,
  MousePointerClick,
  Package,
  RefreshCw,
  Users,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";
import {
  ComposableMap,
  Geographies,
  Geography,
  ZoomableGroup,
} from "react-simple-maps";
import worldMap from "world-atlas/countries-110m.json";

type DateRange =
  | "7days"
  | "30days"
  | "90days"
  | "lastMonth"
  | "custom";

type AnalyticsClientProps = {
  storeId: string;
  storeName: string;
  storeSlug: string;
};

type Country = {
  countryCode: string | null;
  country: string;
  visitors: number;
  sessions: number;
};

type Region = {
  country: string;
  region: string;
  visitors: number;
  sessions: number;
};

type TrafficSource = {
  source: string;
  sessions: number;
  visitors: number;
};

type Page = {
  path: string;
  title: string;
  views: number;
  visitors: number;
};

type Product = {
  id: string;
  name: string;
  slug: string;
  views: number;
  visitors: number;
};

type Trend = {
  date: string;
  visitors: number;
  pageViews: number;
  previousVisitors: number;
};

type AnalyticsData = {
  range: DateRange;
  compare: boolean;
  period: {
    start: string;
    end: string;
  };
  overview: {
    totalVisitors: number;
    uniqueVisitors: number;
    pageViews: number;
    sessions: number;
    changes: {
      totalVisitors: number;
      uniqueVisitors: number;
      pageViews: number;
      sessions: number;
    };
  };
  trend: Trend[];
  geography: {
    countries: Country[];
    regions: Region[];
  };
  trafficSources: TrafficSource[];
  topPages: Page[];
  topProducts: Product[];
};

type AnalyticsResponse = AnalyticsData & {
  error?: string;
};

const dateRanges: { label: string; value: Exclude<DateRange, "custom"> }[] = [
  { label: "Last 7 days", value: "7days" },
  { label: "Last 30 days", value: "30days" },
  { label: "Last 90 days", value: "90days" },
  { label: "Last month", value: "lastMonth" },
];

const metrics = [
  {
    key: "totalVisitors",
    label: "Total visitors",
    description: "New visitors during this period",
    icon: Users,
  },
  {
    key: "uniqueVisitors",
    label: "Unique visitors",
    description: "Individual visitors with sessions",
    icon: MousePointerClick,
  },
  {
    key: "pageViews",
    label: "Page views",
    description: "Total storefront pages viewed",
    icon: Eye,
  },
  {
    key: "sessions",
    label: "Sessions",
    description: "Total storefront visits",
    icon: Activity,
  },
] as const;

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

function formatDate(
  value: string,
  options?: Intl.DateTimeFormatOptions,
) {
  return new Date(`${value}T12:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...options,
  });
}

function formatCustomDateLabel(start: string, end: string) {
  if (!start || !end) return "Custom range";

  const startDate = new Date(`${start}T12:00:00`);
  const endDate = new Date(`${end}T12:00:00`);

  const sameYear =
    startDate.getFullYear() === endDate.getFullYear();

  const startLabel = startDate.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  });

  const endLabel = endDate.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return `${startLabel} â€“ ${endLabel}`;
}

function normalizeCountry(value: string) {
  const aliases: Record<string, string> = {
    "united states of america": "united states",
    "russian federation": "russia",
    "republic of korea": "south korea",
    "korea, republic of": "south korea",
    "democratic people's republic of korea": "north korea",
    "iran, islamic republic of": "iran",
    "viet nam": "vietnam",
    "lao people's democratic republic": "laos",
    "syrian arab republic": "syria",
    "tanzania, united republic of": "tanzania",
    "bolivia, plurinational state of": "bolivia",
    "venezuela, bolivarian republic of": "venezuela",
    "czech republic": "czechia",
    "moldova, republic of": "moldova",
    "taiwan, province of china": "taiwan",
  };

  const normalized = value.trim().toLowerCase();

  return aliases[normalized] ?? normalized;
}

function EmptyState({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
}) {
  return (
    <div className="flex min-h-[170px] flex-col items-center justify-center px-5 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F7F7F7] text-[#A3A3A3]">
        <Icon size={19} strokeWidth={1.7} />
      </div>

      <p className="mt-3 text-[13px] font-semibold text-[#404040]">
        {title}
      </p>

      <p className="mt-1 max-w-[290px] text-[12px] leading-5 text-[#8A8A8A]">
        {description}
      </p>
    </div>
  );
}

function ChangeIndicator({
  value,
  enabled,
}: {
  value: number;
  enabled: boolean;
}) {
  if (!enabled) return null;

  const positive = value > 0;
  const negative = value < 0;

  return (
    <span
      className={`flex items-center gap-0.5 text-[12px] font-medium ${
        positive
          ? "text-[#23966B]"
          : negative
            ? "text-[#D14B4B]"
            : "text-[#A3A3A3]"
      }`}
    >
      {positive ? (
        <ArrowUpRight size={13} />
      ) : negative ? (
        <ArrowDownRight size={13} />
      ) : null}

      {value > 0 ? "+" : ""}
      {value}%
    </span>
  );
}

function TrafficChart({
  data,
  compareEnabled,
}: {
  data: Trend[];
  compareEnabled: boolean;
}) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const chart = useMemo(() => {
    const width = 760;
    const height = 230;
    const left = 36;
    const right = 12;
    const top = 20;
    const bottom = 28;

    const maxValue = Math.max(
      1,
      ...data.map((item) => item.visitors),
      ...(compareEnabled
        ? data.map((item) => item.previousVisitors)
        : []),
    );

    const points = data.map((item, index) => {
      const x =
        data.length <= 1
          ? width / 2
          : left +
            (index / (data.length - 1)) * (width - left - right);

      const y =
        height -
        bottom -
        (item.visitors / maxValue) * (height - top - bottom);

      const previousY =
        height -
        bottom -
        (item.previousVisitors / maxValue) * (height - top - bottom);

      return {
        x,
        y,
        previousY,
        ...item,
      };
    });

    const linePath = points
      .map(
        (point, index) =>
          `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`,
      )
      .join(" ");

    const previousPath = points
      .map(
        (point, index) =>
          `${index === 0 ? "M" : "L"} ${point.x} ${point.previousY}`,
      )
      .join(" ");

    const areaPath = points.length
      ? `${linePath} L ${points[points.length - 1].x} ${
          height - bottom
        } L ${points[0].x} ${height - bottom} Z`
      : "";

    return {
      width,
      height,
      points,
      linePath,
      previousPath,
      areaPath,
      maxValue,
    };
  }, [data, compareEnabled]);

  if (!data.length) {
    return (
      <EmptyState
        icon={Activity}
        title="No traffic data yet"
        description="Your visitor trends will appear here once people start browsing your storefront."
      />
    );
  }

  const activePoint =
    hoveredIndex !== null ? chart.points[hoveredIndex] : null;

  return (
    <div className="px-4 pb-4 pt-5 sm:px-5">
      <div className="mb-3 flex min-h-[35px] items-start justify-between">
        <div className="text-[12px] text-[#8A8A8A]">
          {activePoint ? (
            <>
              <span className="font-medium text-[#404040]">
                {formatDate(activePoint.date, { year: "numeric" })}
              </span>

              <span className="mx-2">Â·</span>

              <span>
                {formatNumber(activePoint.visitors)} visitors
              </span>

              {compareEnabled && (
                <span className="ml-2">
                  Â· Previous: {formatNumber(activePoint.previousVisitors)}
                </span>
              )}
            </>
          ) : (
            "Daily unique visitors"
          )}
        </div>
      </div>

      <div className="w-full">
        <svg
          viewBox={`0 0 ${chart.width} ${chart.height}`}
          className="h-auto w-full overflow-visible"
          role="img"
          aria-label="Daily visitor trend chart"
        >
          {[0, 1, 2, 3].map((index) => {
            const y = 20 + (index / 3) * (chart.height - 48);

            return (
              <g key={index}>
                <line
                  x1="36"
                  x2="748"
                  y1={y}
                  y2={y}
                  stroke="#EEEEEE"
                  strokeDasharray="3 5"
                />

                <text
                  x="27"
                  y={y + 3}
                  textAnchor="end"
                  fontSize="9"
                  fill="#A3A3A3"
                >
                  {Math.round(chart.maxValue * (1 - index / 3))}
                </text>
              </g>
            );
          })}

          <defs>
            <linearGradient
              id="analytics-area-gradient"
              x1="0"
              x2="0"
              y1="0"
              y2="1"
            >
              <stop
                offset="0%"
                stopColor="#F75221"
                stopOpacity="0.16"
              />
              <stop
                offset="100%"
                stopColor="#F75221"
                stopOpacity="0"
              />
            </linearGradient>
          </defs>

          <path
            d={chart.areaPath}
            fill="url(#analytics-area-gradient)"
          />

          {compareEnabled && (
            <path
              d={chart.previousPath}
              fill="none"
              stroke="#D4D4D4"
              strokeWidth="2"
              strokeDasharray="5 5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          <path
            d={chart.linePath}
            fill="none"
            stroke="#F75221"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {chart.points.map((point, index) => (
            <g key={point.date}>
              <rect
                x={point.x - 12}
                y="10"
                width="24"
                height={chart.height - 35}
                fill="transparent"
                onMouseEnter={() => setHoveredIndex(index)}
                onMouseLeave={() => setHoveredIndex(null)}
              />

              {hoveredIndex === index && (
                <line
                  x1={point.x}
                  x2={point.x}
                  y1="18"
                  y2={chart.height - 28}
                  stroke="#D4D4D4"
                  strokeDasharray="3 4"
                />
              )}

              <circle
                cx={point.x}
                cy={point.y}
                r={hoveredIndex === index ? 5 : 2.5}
                fill="#F75221"
                stroke="white"
                strokeWidth="2"
                pointerEvents="none"
              />
            </g>
          ))}

          {chart.points.map((point, index) => {
            if (
              index !== 0 &&
              index !== chart.points.length - 1 &&
              index !== Math.floor(chart.points.length / 2)
            ) {
              return null;
            }

            return (
              <text
                key={`${point.date}-label`}
                x={point.x}
                y={chart.height - 5}
                textAnchor={
                  index === 0
                    ? "start"
                    : index === chart.points.length - 1
                      ? "end"
                      : "middle"
                }
                fontSize="10"
                fill="#A3A3A3"
              >
                {formatDate(point.date)}
              </text>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

function GeographicMap({
  countries,
}: {
  countries: Country[];
}) {
  const [hoveredCountry, setHoveredCountry] = useState<string | null>(
    null,
  );

  const maxVisitors = Math.max(
    1,
    ...countries.map((country) => country.visitors),
  );

  const getCountry = (mapName: string) => {
    const normalized = normalizeCountry(mapName);

    return countries.find(
      (country) =>
        normalizeCountry(country.country) === normalized,
    );
  };

  const selectedCountry = hoveredCountry
    ? getCountry(hoveredCountry)
    : null;

  return (
    <div className="relative">
      <div className="absolute left-4 top-3 z-10 rounded-lg border border-[#EEEEEE] bg-white/95 px-3 py-2 shadow-sm">
        {selectedCountry ? (
          <>
            <p className="text-[12px] font-medium text-[#737373]">
              {selectedCountry.country}
            </p>

            <p className="mt-0.5 text-[15px] font-semibold text-[#262626]">
              {formatNumber(selectedCountry.visitors)}
              <span className="ml-1 text-[10px] font-normal text-[#8A8A8A]">
                visitors
              </span>
            </p>
          </>
        ) : (
          <>
            <p className="text-[12px] text-[#737373]">
              Geographic audience
            </p>

            <p className="mt-0.5 text-[12px] font-semibold text-[#262626]">
              Hover over a country
            </p>
          </>
        )}
      </div>

      <div className="w-full overflow-hidden">
        <ComposableMap
          projection="geoEqualEarth"
          projectionConfig={{ scale: 145 }}
          width={800}
          height={390}
          style={{ width: "100%", height: "auto" }}
        >
          <ZoomableGroup center={[0, 0]} zoom={1}>
            <Geographies geography={worldMap as never}>
              {({ geographies }) =>
                geographies.map((geo) => {
                  const name = String(geo.properties?.name ?? "");
                  const country = getCountry(name);
                  const intensity = country
                    ? country.visitors / maxVisitors
                    : 0;

                  const fill = country
                    ? `rgba(247, 82, 33, ${0.2 + intensity * 0.75})`
                    : "#F0F0F0";

                  const isHovered = hoveredCountry === name;

                  return (
                    <Geography
                      key={geo.rsmKey}
                      geography={geo}
                      onMouseEnter={() => setHoveredCountry(name)}
                      onMouseLeave={() => setHoveredCountry(null)}
                      onClick={() => setHoveredCountry(name)}
                      style={{
                        fill: isHovered ? "#F75221" : fill,
                        stroke: "#FFFFFF",
                        strokeWidth: 0.7,
                        outline: "none",
                        cursor: "pointer",
                        transition: "fill 150ms ease",
                      }}
                    />
                  );
                })
              }
            </Geographies>
          </ZoomableGroup>
        </ComposableMap>
      </div>

      <div className="flex items-center justify-between border-t border-[#F0F0F0] px-5 py-3">
        <span className="text-[10px] text-[#8A8A8A]">
          Visitor distribution by country
        </span>

        <div className="flex items-center gap-2">
          <span className="text-[10px] text-[#A3A3A3]">Low</span>

          <div className="flex gap-0.5">
            {[0.2, 0.4, 0.6, 0.8, 1].map((opacity) => (
              <span
                key={opacity}
                className="h-2.5 w-4 rounded-[2px]"
                style={{
                  backgroundColor: `rgba(247, 82, 33, ${opacity})`,
                }}
              />
            ))}
          </div>

          <span className="text-[10px] text-[#A3A3A3]">High</span>
        </div>
      </div>
    </div>
  );
}

function RankingBar({
  value,
  maximum,
}: {
  value: number;
  maximum: number;
}) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F1F1F1]">
      <div
        className="h-full rounded-full bg-[#F75221]"
        style={{
          width: `${
            maximum > 0
              ? Math.max(3, (value / maximum) * 100)
              : 0
          }%`,
        }}
      />
    </div>
  );
}

export default function AnalyticsClient({
  storeName,
}: AnalyticsClientProps) {
  const [dateRange, setDateRange] = useState<DateRange>("30days");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [showCustomInputs, setShowCustomInputs] = useState(false);
  const [compareEnabled, setCompareEnabled] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");
  const [appliedStartDate, setAppliedStartDate] = useState("");
  const [appliedEndDate, setAppliedEndDate] = useState("");
  const [customError, setCustomError] = useState("");

  const dateFilterRef = useRef<HTMLDivElement | null>(null);
  const dateButtonRef = useRef<HTMLButtonElement | null>(null);
  const [dropdownPosition, setDropdownPosition] = useState({
    top: 0,
    left: 16,
    width: 340,
    maxHeight: 400,
  });

  function updateDropdownPosition() {
    const button = dateButtonRef.current;
    if (!button) return;

    const rect = button.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const width = Math.min(280, viewportWidth - 32);
    const top = Math.max(
      12,
      Math.min(rect.bottom + 8, viewportHeight - 360),
    );

    setDropdownPosition({
      top,
      left: Math.max(16, Math.min(rect.left, viewportWidth - width - 16)),
      width,
      maxHeight: Math.max(160, viewportHeight - top - 16),
    });
  }

  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!dropdownOpen) return;

    function handlePointerDown(event: PointerEvent) {
      if (
        dateFilterRef.current &&
        !dateFilterRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
        setShowCustomInputs(false);
        setCustomError("");
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setDropdownOpen(false);
        setShowCustomInputs(false);
        setCustomError("");
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [dropdownOpen]);

  useEffect(() => {
    if (!dropdownOpen) return;

    updateDropdownPosition();

    window.addEventListener("resize", updateDropdownPosition);
    window.addEventListener("scroll", updateDropdownPosition, true);

    return () => {
      window.removeEventListener("resize", updateDropdownPosition);
      window.removeEventListener("scroll", updateDropdownPosition, true);
    };
  }, [dropdownOpen]);

  const selectedRange =
    dateRange === "custom"
      ? formatCustomDateLabel(appliedStartDate, appliedEndDate)
      : dateRanges.find((range) => range.value === dateRange)?.label ??
        "Last 30 days";

  function selectPresetRange(value: Exclude<DateRange, "custom">) {
    setDateRange(value);
    setAppliedStartDate("");
    setAppliedEndDate("");
    setCustomStartDate("");
    setCustomEndDate("");
    setCustomError("");
    setShowCustomInputs(false);
    setDropdownOpen(false);
  }

  function openCustomRange() {
    setCustomStartDate(appliedStartDate);
    setCustomEndDate(appliedEndDate);
    setCustomError("");
    setShowCustomInputs(true);
  }

  function applyCustomRange() {
    if (!customStartDate || !customEndDate) {
      setCustomError("Select both a start date and an end date.");
      return;
    }

    if (customStartDate > customEndDate) {
      setCustomError("The start date cannot be after the end date.");
      return;
    }

    setAppliedStartDate(customStartDate);
    setAppliedEndDate(customEndDate);
    setDateRange("custom");
    setCustomError("");
    setShowCustomInputs(false);
    setDropdownOpen(false);
  }

  function cancelCustomRange() {
    setCustomStartDate(appliedStartDate);
    setCustomEndDate(appliedEndDate);
    setCustomError("");
    setShowCustomInputs(false);
    setDropdownOpen(false);
  }

  useEffect(() => {
    const controller = new AbortController();

    async function loadAnalytics() {
      if (
        dateRange === "custom" &&
        (!appliedStartDate || !appliedEndDate)
      ) {
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams({
          range: dateRange,
          compare: String(compareEnabled),
        });

        if (dateRange === "custom") {
          params.set("startDate", appliedStartDate);
          params.set("endDate", appliedEndDate);
        }

        const response = await fetch(
          `/api/analytics/overview?${params.toString()}`,
          {
            method: "GET",
            credentials: "same-origin",
            cache: "no-store",
            signal: controller.signal,
          },
        );

        const result =
          (await response.json()) as AnalyticsResponse;

        if (!response.ok) {
          throw new Error(
            result.error || "Unable to load analytics.",
          );
        }

        setData(result);
      } catch (err) {
        if (
          err instanceof Error &&
          err.name === "AbortError"
        ) {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while loading analytics.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadAnalytics();

    return () => controller.abort();
  }, [
    dateRange,
    compareEnabled,
    refreshKey,
    appliedStartDate,
    appliedEndDate,
  ]);

  const countries = data?.geography.countries ?? [];
  const regions = data?.geography.regions ?? [];
  const sources = data?.trafficSources ?? [];
  const pages = data?.topPages ?? [];
  const products = data?.topProducts ?? [];

  const maxCountryVisitors = Math.max(
    1,
    ...countries.map((item) => item.visitors),
  );

  const maxSourceSessions = Math.max(
    1,
    ...sources.map((item) => item.sessions),
  );

  const maxPageViews = Math.max(
    1,
    ...pages.map((item) => item.views),
  );

  const maxProductViews = Math.max(
    1,
    ...products.map((item) => item.views),
  );

  return (
    <div className="space-y-7">
      {/* Page heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.6px] text-[#171717]">
            Analytics
          </h1>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-[#8A8A8A]">
            <span>Showing analytics for</span>
            <span className="font-semibold text-[#525252]">
              {storeName}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Date filter */}
          <div
            ref={dateFilterRef}
            className="relative"
          >
            <button
              ref={dateButtonRef}
              type="button"
              aria-expanded={dropdownOpen}
              aria-haspopup="dialog"
              onClick={() => {
                setDropdownOpen((open) => {
                  if (open) {
                    setShowCustomInputs(false);
                    setCustomError("");
                  }

                  return !open;
                });
              }}
              className="flex h-9 max-w-[min(260px,calc(100vw-2rem))] items-center gap-2 rounded-lg border border-[#E5E5E5] bg-white px-3 text-[12px] font-medium text-[#404040] transition hover:bg-[#FAFAFA]"
            >
              <CalendarDays
                size={15}
                className="shrink-0 text-[#737373]"
              />

              <span className="truncate">{selectedRange}</span>

              <ChevronDown
                size={14}
                className={`shrink-0 text-[#737373] transition-transform ${
                  dropdownOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {dropdownOpen && (
              <div
                role="dialog"
                aria-label="Select analytics date range"
                className="fixed z-50 overflow-y-auto overscroll-contain rounded-xl border border-[#EAEAEA] bg-white p-2 shadow-[0_8px_30px_rgba(0,0,0,0.09)]" style={{ top: dropdownPosition.top, left: dropdownPosition.left, width: dropdownPosition.width, maxHeight: dropdownPosition.maxHeight }}
              >
                {!showCustomInputs ? (
                  <>
                    <div className="space-y-0.5">
                      {dateRanges.map((range) => (
                        <button
                          key={range.value}
                          type="button"
                          onClick={() => selectPresetRange(range.value)}
                          className={`flex h-9 w-full items-center justify-between rounded-lg px-3 text-left text-[12px] transition ${
                            dateRange === range.value
                              ? "bg-[#FFF1EC] font-semibold text-[#F75221]"
                              : "text-[#525252] hover:bg-[#F7F7F7]"
                          }`}
                        >
                          {range.label}

                          {dateRange === range.value && (
                            <span className="h-1.5 w-1.5 rounded-full bg-[#F75221]" />
                          )}
                        </button>
                      ))}
                    </div>

                    <div className="my-2 border-t border-[#F0F0F0]" />

                    <button
                      type="button"
                      onClick={openCustomRange}
                      className={`flex h-9 w-full items-center justify-between rounded-lg px-3 text-left text-[12px] transition ${
                        dateRange === "custom"
                          ? "bg-[#FFF1EC] font-semibold text-[#F75221]"
                          : "text-[#525252] hover:bg-[#F7F7F7]"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <CalendarDays size={14} />
                        Custom range
                      </span>

                      {dateRange === "custom" && (
                        <span className="h-1.5 w-1.5 rounded-full bg-[#F75221]" />
                      )}
                    </button>
                  </>
                ) : (
                  <div className="p-1">
                    <div className="mb-4">
                      <p className="text-[13px] font-semibold text-[#262626]">
                        Custom date range
                      </p>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <label
                          htmlFor="analytics-start-date"
                          className="mb-1.5 block text-[12px] font-medium text-[#525252]"
                        >
                          Start date
                        </label>

                        <input
                          id="analytics-start-date"
                          type="date"
                          value={customStartDate}
                          max={customEndDate || undefined}
                          onChange={(event) => {
                            setCustomStartDate(event.target.value);
                            setCustomError("");
                          }}
                          className="h-9 w-full rounded-lg border border-[#E5E5E5] bg-white px-3 text-[12px] text-[#404040] outline-none transition focus:border-[#F75221] focus:ring-2 focus:ring-[#F75221]/10"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="analytics-end-date"
                          className="mb-1.5 block text-[12px] font-medium text-[#525252]"
                        >
                          End date
                        </label>

                        <input
                          id="analytics-end-date"
                          type="date"
                          value={customEndDate}
                          min={customStartDate || undefined}
                          onChange={(event) => {
                            setCustomEndDate(event.target.value);
                            setCustomError("");
                          }}
                          className="h-9 w-full rounded-lg border border-[#E5E5E5] bg-white px-3 text-[12px] text-[#404040] outline-none transition focus:border-[#F75221] focus:ring-2 focus:ring-[#F75221]/10"
                        />
                      </div>

                      {customError && (
                        <p className="text-[12px] leading-4 text-[#C94A4A]">
                          {customError}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 flex items-center justify-end gap-2 border-t border-[#F0F0F0] pt-3">
                      <button
                        type="button"
                        onClick={cancelCustomRange}
                        className="h-9 rounded-lg px-3 text-[12px] font-medium text-[#737373] transition hover:bg-[#F7F7F7]"
                      >
                        Cancel
                      </button>

                      <button
                        type="button"
                        onClick={applyCustomRange}
                        className="h-9 rounded-lg bg-[#F75221] px-4 text-[12px] font-semibold text-white transition hover:bg-[#E84618]"
                      >
                        Apply range
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Compare toggle */}
          <button
            type="button"
            onClick={() => setCompareEnabled((enabled) => !enabled)}
            className={`flex h-9 items-center gap-2 rounded-lg border px-3 text-[12px] font-medium transition ${
              compareEnabled
                ? "border-[#F6C9BA] bg-[#FFF8F5] text-[#D94A20]"
                : "border-[#E5E5E5] bg-white text-[#737373]"
            }`}
          >
            <RefreshCw size={13} />

            Compare

            <span
              className={`relative h-[15px] w-[26px] rounded-full transition ${
                compareEnabled ? "bg-[#F75221]" : "bg-[#D4D4D4]"
              }`}
            >
              <span
                className={`absolute top-[2px] h-[11px] w-[11px] rounded-full bg-white transition-all ${
                  compareEnabled ? "left-[13px]" : "left-[2px]"
                }`}
              />
            </span>
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-[#F2D5D5] bg-[#FFF8F8] p-4">
          <AlertCircle
            size={17}
            className="mt-0.5 shrink-0 text-[#C94A4A]"
          />

          <div>
            <p className="text-[12px] font-semibold text-[#8F2929]">
              Unable to load analytics
            </p>

            <p className="mt-1 text-[12px] text-[#A34A4A]">
              {error}
            </p>

            <button
              type="button"
              onClick={() => setRefreshKey((key) => key + 1)}
              className="mt-2 text-[12px] font-semibold text-[#D94A20] hover:underline"
            >
              Try again
            </button>
          </div>
        </div>
      )}

      {/* Traffic overview */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[14px] font-semibold text-[#262626]">
            Traffic overview
          </h2>

          <span className="text-[12px] text-[#A3A3A3]">
            {compareEnabled
              ? "Compared with previous period"
              : "Selected period"}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {metrics.map((metric) => {
            const value = data?.overview[metric.key] ?? 0;
            const change = data?.overview.changes[metric.key] ?? 0;

            return (
              <div
                key={metric.key}
                className="rounded-xl border border-[#EAEAEA] bg-white p-1"
              >
                <div className="rounded-lg bg-white px-3 pb-2 pt-3">
                  <p className="text-[13px] font-semibold text-[#555555]">
                    {metric.label}
                  </p>
                </div>

                <div className="rounded-lg bg-[#F3F3F3] px-3 py-3">
                  <div className="flex min-h-[29px] items-center justify-between gap-2">
                    <p className="text-[23px] font-semibold tracking-[-0.03em] text-[#222222] tabular-nums">
                      {loading ? (
                        <span className="inline-block h-6 w-16 animate-pulse rounded-md bg-[#E5E5E5]" />
                      ) : (
                        formatNumber(value)
                      )}
                    </p>

                    {!loading && (
                      <ChangeIndicator
                        value={change}
                        enabled={compareEnabled}
                      />
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Visitors chart */}
      <section className="overflow-hidden rounded-xl border border-[#EAEAEA] bg-white">
        <div className="flex flex-col gap-2 border-b border-[#F0F0F0] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[14px] font-semibold text-[#262626]">
              Visitors over time
            </h2>

            <p className="mt-1 text-[12px] text-[#8A8A8A]">
              Track how traffic to your storefront changes over time.
            </p>
          </div>

          <div className="flex items-center gap-4 text-[12px] text-[#737373]">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#F75221]" />
              Visitors
            </span>

            {compareEnabled && (
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#D4D4D4]" />
                Previous period
              </span>
            )}
          </div>
        </div>

        {loading ? (
          <div className="flex h-[260px] items-center justify-center">
            <LoaderCircle
              size={21}
              className="animate-spin text-[#F75221]"
            />
          </div>
        ) : (
          <TrafficChart
            data={data?.trend ?? []}
            compareEnabled={compareEnabled}
          />
        )}
      </section>

      {/* Geography and traffic sources */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {/* Geography */}
        <section className="overflow-hidden rounded-xl border border-[#EAEAEA] bg-white">
          <div className="border-b border-[#F0F0F0] px-5 py-4">
            <div className="flex items-center gap-2">
              <Globe2 size={16} className="text-[#F75221]" />

              <h2 className="text-[14px] font-semibold text-[#262626]">
                Geographic audience
              </h2>
            </div>

            <p className="mt-1 text-[12px] text-[#8A8A8A]">
              See where your storefront visitors are located.
            </p>
          </div>

          {loading ? (
            <div className="flex h-[260px] items-center justify-center">
              <LoaderCircle
                size={21}
                className="animate-spin text-[#F75221]"
              />
            </div>
          ) : countries.length ? (
            <>
              <GeographicMap countries={countries} />

              <div className="border-t border-[#F0F0F0] px-5 py-4">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-[12px] font-semibold text-[#404040]">
                    Top countries
                  </h3>

                  <span className="text-[10px] text-[#A3A3A3]">
                    By visitors
                  </span>
                </div>

                <div className="space-y-4">
                  {countries.slice(0, 5).map((country) => (
                    <div
                      key={country.countryCode || country.country}
                    >
                      <div className="mb-1.5 flex items-center justify-between gap-3">
                        <span className="truncate text-[12px] font-medium text-[#404040]">
                          {country.country}
                        </span>

                        <span className="shrink-0 text-[12px] tabular-nums text-[#737373]">
                          {formatNumber(country.visitors)}
                        </span>
                      </div>

                      <RankingBar
                        value={country.visitors}
                        maximum={maxCountryVisitors}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {regions.length > 0 && (
                <div className="border-t border-[#F0F0F0] px-5 py-4">
                  <h3 className="mb-3 text-[12px] font-semibold text-[#404040]">
                    Top regions
                  </h3>

                  <div className="space-y-3">
                    {regions.slice(0, 5).map((region) => (
                      <div
                        key={`${region.country}-${region.region}`}
                        className="flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-[12px] font-medium text-[#404040]">
                            {region.region}
                          </p>

                          <p className="mt-0.5 text-[10px] text-[#A3A3A3]">
                            {region.country}
                          </p>
                        </div>

                        <span className="shrink-0 text-[12px] tabular-nums text-[#737373]">
                          {formatNumber(region.visitors)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <EmptyState
              icon={Globe2}
              title="No geographic data yet"
              description="Visitor locations will appear here as people browse your storefront."
            />
          )}
        </section>

        {/* Traffic sources */}
        <section className="overflow-hidden rounded-xl border border-[#EAEAEA] bg-white">
          <div className="border-b border-[#F0F0F0] px-5 py-4">
            <div className="flex items-center gap-2">
              <ArrowUpRight size={16} className="text-[#F75221]" />

              <h2 className="text-[14px] font-semibold text-[#262626]">
                Traffic sources
              </h2>
            </div>

            <p className="mt-1 text-[12px] text-[#8A8A8A]">
              Understand how visitors find your storefront.
            </p>
          </div>

          {loading ? (
            <div className="flex h-[260px] items-center justify-center">
              <LoaderCircle
                size={21}
                className="animate-spin text-[#F75221]"
              />
            </div>
          ) : sources.length ? (
            <div className="space-y-5 px-5 py-5">
              {sources.slice(0, 8).map((source) => (
                <div key={source.source}>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-[12px] font-medium text-[#404040]">
                        {source.source}
                      </p>

                      <p className="mt-0.5 text-[10px] text-[#A3A3A3]">
                        {formatNumber(source.visitors)} visitors
                      </p>
                    </div>

                    <span className="shrink-0 text-[12px] tabular-nums text-[#737373]">
                      {formatNumber(source.sessions)} sessions
                    </span>
                  </div>

                  <RankingBar
                    value={source.sessions}
                    maximum={maxSourceSessions}
                  />
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={MousePointerClick}
              title="No traffic sources yet"
              description="Direct visits, referrals, search traffic and campaign sources will appear here."
            />
          )}
        </section>
      </div>

      {/* Top pages and products */}
      <section className="overflow-hidden rounded-xl border border-[#EAEAEA] bg-white">
        <div className="flex flex-col gap-1 border-b border-[#F0F0F0] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[14px] font-semibold text-[#262626]">
              Top pages and products
            </h2>

            <p className="mt-1 text-[12px] text-[#8A8A8A]">
              Find out which parts of your storefront attract the most attention.
            </p>
          </div>

          <span className="text-[12px] text-[#A3A3A3]">
            Ranked by page views
          </span>
        </div>

        <div className="grid grid-cols-1 divide-y divide-[#F0F0F0] md:grid-cols-2 md:divide-x md:divide-y-0">
          {/* Top pages */}
          <div>
            <div className="flex items-center gap-2 px-5 pt-4">
              <Globe2 size={15} className="text-[#737373]" />

              <h3 className="text-[12px] font-semibold text-[#404040]">
                Top pages
              </h3>
            </div>

            {loading ? (
              <div className="flex h-[180px] items-center justify-center">
                <LoaderCircle
                  size={19}
                  className="animate-spin text-[#F75221]"
                />
              </div>
            ) : pages.length ? (
              <div className="space-y-4 px-5 py-5">
                {pages.slice(0, 8).map((page, index) => (
                  <div key={page.path}>
                    <div className="mb-1.5 flex items-start justify-between gap-3">
                      <div className="flex min-w-0 gap-2">
                        <span className="w-4 shrink-0 text-[10px] text-[#A3A3A3]">
                          {index + 1}.
                        </span>

                        <div className="min-w-0">
                          <p className="truncate text-[12px] font-medium text-[#404040]">
                            {page.title}
                          </p>

                          <p className="mt-0.5 truncate text-[10px] text-[#A3A3A3]">
                            {page.path}
                          </p>
                        </div>
                      </div>

                      <span className="shrink-0 text-[12px] tabular-nums text-[#737373]">
                        {formatNumber(page.views)}
                      </span>
                    </div>

                    <div className="pl-6">
                      <RankingBar
                        value={page.views}
                        maximum={maxPageViews}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={Eye}
                title="No page views yet"
                description="Your most visited storefront pages will appear here."
              />
            )}
          </div>

          {/* Top products */}
          <div>
            <div className="flex items-center gap-2 px-5 pt-4">
              <Package size={15} className="text-[#737373]" />

              <h3 className="text-[12px] font-semibold text-[#404040]">
                Top products
              </h3>
            </div>

            {loading ? (
              <div className="flex h-[180px] items-center justify-center">
                <LoaderCircle
                  size={19}
                  className="animate-spin text-[#F75221]"
                />
              </div>
            ) : products.length ? (
              <div className="space-y-4 px-5 py-5">
                {products.slice(0, 8).map((product, index) => (
                  <div key={product.id}>
                    <div className="mb-1.5 flex items-start justify-between gap-3">
                      <div className="flex min-w-0 gap-2">
                        <span className="w-4 shrink-0 text-[10px] text-[#A3A3A3]">
                          {index + 1}.
                        </span>

                        <div className="min-w-0">
                          <p className="truncate text-[12px] font-medium text-[#404040]">
                            {product.name}
                          </p>

                          <p className="mt-0.5 truncate text-[10px] text-[#A3A3A3]">
                            /products/{product.slug}
                          </p>
                        </div>
                      </div>

                      <span className="shrink-0 text-[12px] tabular-nums text-[#737373]">
                        {formatNumber(product.views)}
                      </span>
                    </div>

                    <div className="pl-6">
                      <RankingBar
                        value={product.views}
                        maximum={maxProductViews}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={Package}
                title="No product views yet"
                description="Your most viewed products will appear here."
              />
            )}
          </div>
        </div>
      </section>
    </div>
  );
}




