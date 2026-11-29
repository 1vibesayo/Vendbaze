
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  ChevronDown,
  Copy,
  Check,
  ShoppingBag,
  Package,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import OrderDetailsDrawer, {
  type OrderDetail,
} from "./order-details-drawer";

type DatePeriod = "Last 7 days" | "Last 30 days" | "Last month" | "Custom";

type DashboardItem = {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string | null;
  product_image: string | null;
  variant_name: string | null;
  sku: string | null;
  unit_price: number | string | null;
  quantity: number;
  line_total: number | string | null;
};

type DashboardOrder = {
  id: string;
  orderNumber: string | number | null;
  customer: string;
  status: string;
  paymentStatus: string;
  amountPaid: number;
  totalAmount: number;
  date: string;
  detail: OrderDetail;
};

type DashboardProduct = {
  id: string;
  name: string;
  image: string | null;
};

interface DashboardData {
  merchantName: string;
  storeUrl: string;
  currency: string;
  products: number;
  orders: DashboardOrder[];
  orderItems: DashboardItem[];
  productsList: DashboardProduct[];
}

type PerformancePoint = {
  date: string;
  revenue: number;
  visits: number;
};

type AnalyticsResponse = {
  overview?: {
    totalVisitors?: number;
    uniqueVisitors?: number;
  };
  trend?: {
    date: string;
    visitors: number;
    previousVisitors?: number;
  }[];
};

const periods: DatePeriod[] = [
  "Last 7 days",
  "Last 30 days",
  "Last month",
  "Custom",
];

function localDateString(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getPeriodDates(
  period: DatePeriod,
  startDate: string,
  endDate: string
) {
  const now = new Date();
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);

  const start = new Date(now);
  start.setHours(0, 0, 0, 0);

  if (period === "Last 7 days") {
    start.setDate(start.getDate() - 6);
  } else if (period === "Last 30 days") {
    start.setDate(start.getDate() - 29);
  } else if (period === "Last month") {
    start.setDate(1);
    start.setMonth(start.getMonth() - 1);
    end.setDate(0);
  } else if (period === "Custom") {
    return {
      start: startDate,
      end: endDate,
    };
  }

  return {
    start: localDateString(start),
    end: localDateString(end),
  };
}

function formatCurrency(value: number, currencyCode: string) {
  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: currencyCode,
      maximumFractionDigits: 0,
    }).format(value);
  } catch {
    return `${currencyCode} ${value.toLocaleString("en-NG")}`;
  }
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-NG").format(value);
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function isPaid(order: DashboardOrder) {
  const status = order.paymentStatus.toLowerCase();

  return (
    ["paid", "completed", "successful", "fully_paid"].includes(status) ||
    (order.totalAmount > 0 && order.amountPaid >= order.totalAmount)
  );
}

function PerformanceChart({
  data,
  currencyCode,
}: {
  data: PerformancePoint[];
  currencyCode: string;
}) {
  const [activeMetric, setActiveMetric] = useState<"revenue" | "visits">(
    "revenue"
  );

  const values = data.map((item) => item[activeMetric]);
  const maxValue = Math.max(...values, 1);
  const minValue = Math.min(...values, 0);
  const range = maxValue - minValue || 1;

  const points = values.map((value, index) => ({
    x: data.length > 1 ? (index / (data.length - 1)) * 100 : 50,
    y: 90 - ((value - minValue) / range) * 75,
  }));

  const line = points
    .map(
      (point, index) =>
        `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`
    )
    .join(" ");

  const area = points.length ? `${line} L 100 100 L 0 100 Z` : "";
  const total = values.reduce((sum, value) => sum + value, 0);

  return (
    <div className="w-full">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveMetric("revenue")}
            className={`rounded-lg px-3 py-1.5 text-[12px] transition ${
              activeMetric === "revenue"
                ? "bg-[#FFF0EB] font-medium text-[#F75221]"
                : "text-[#777] hover:bg-[#F7F7F7]"
            }`}
          >
            Revenue
          </button>

          <button
            type="button"
            onClick={() => setActiveMetric("visits")}
            className={`rounded-lg px-3 py-1.5 text-[12px] transition ${
              activeMetric === "visits"
                ? "bg-[#FFF0EB] font-medium text-[#F75221]"
                : "text-[#777] hover:bg-[#F7F7F7]"
            }`}
          >
            Store visits
          </button>
        </div>

        <span className="text-[12px] text-[#888]">
          {activeMetric === "revenue"
            ? formatCurrency(total, currencyCode)
            : formatNumber(total)}
        </span>
      </div>

      {data.length < 2 ? (
        <div className="flex h-[210px] items-center justify-center rounded-lg bg-[#FAFAFA]">
          <p className="text-[13px] text-[#999]">
            Performance data will appear here.
          </p>
        </div>
      ) : (
        <>
          <div className="relative h-[210px] w-full">
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="h-full w-full overflow-visible"
            >
              {[15, 40, 65, 90].map((y) => (
                <line
                  key={y}
                  x1="0"
                  y1={y}
                  x2="100"
                  y2={y}
                  stroke="#EEEEEE"
                  strokeWidth="0.5"
                  strokeDasharray="2 2"
                />
              ))}

              <defs>
                <linearGradient
                  id="dashboardChartGradient"
                  x1="0"
                  x2="0"
                  y1="0"
                  y2="1"
                >
                  <stop offset="0%" stopColor="#F75221" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#F75221" stopOpacity="0" />
                </linearGradient>
              </defs>

              <path d={area} fill="url(#dashboardChartGradient)" />

              <path
                d={line}
                fill="none"
                stroke="#F75221"
                strokeWidth="1.6"
                vectorEffect="non-scaling-stroke"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>

            {points.map((point, index) => (
              <div
                key={index}
                className="pointer-events-none absolute h-[10px] w-[10px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#F75221] bg-white"
                style={{
                  left: `${point.x}%`,
                  top: `${point.y}%`,
                }}
              />
            ))}
          </div>

          <div className="mt-3 flex justify-between gap-2">
            {data.map((item, index) => (
              <span
                key={`${item.date}-${index}`}
                className="text-[11px] text-[#929292]"
              >
                {item.date}
              </span>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const normalized = status.toLowerCase();

  const styles: Record<string, string> = {
    pending: "bg-[#FFF5E5] text-[#B7791F]",
    processing: "bg-[#EEF4FF] text-[#4775C6]",
    completed: "bg-[#EAF8F0] text-[#269866]",
    cancelled: "bg-[#FDECEC] text-[#C74646]",
    failed: "bg-[#FDECEC] text-[#C74646]",
  };

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium ${
        styles[normalized] || "bg-[#f7f7f7] text-[#777]"
      }`}
    >
      {status || "Pending"}
    </span>
  );
}

export default function DashboardClient({
  data,
}: {
  data?: DashboardData;
}) {
  const [period, setPeriod] = useState<DatePeriod>("Last 7 days");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsError, setAnalyticsError] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  const today = localDateString(new Date());
  const defaultStart = localDateString(
    new Date(Date.now() - 6 * 24 * 60 * 60 * 1000)
  );

  const [customStart, setCustomStart] = useState(defaultStart);
  const [customEnd, setCustomEnd] = useState(today);
  const [appliedCustomStart, setAppliedCustomStart] = useState(defaultStart);
  const [appliedCustomEnd, setAppliedCustomEnd] = useState(today);

  const dropdownRef = useRef<HTMLDivElement>(null);

  const currencyCode = data?.currency || "NGN";
  const merchantName = data?.merchantName || "there";
  const storeUrl = data?.storeUrl || "";

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setDropdownOpen(false);
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const periodDates = useMemo(
    () =>
      getPeriodDates(
        period,
        appliedCustomStart,
        appliedCustomEnd
      ),
    [period, appliedCustomStart, appliedCustomEnd]
  );

  useEffect(() => {
    if (period === "Custom" && (!periodDates.start || !periodDates.end)) {
      return;
    }

    let cancelled = false;

    async function loadAnalytics() {
      setAnalyticsLoading(true);
      setAnalyticsError(false);

      try {
        const params = new URLSearchParams();

        if (period === "Custom") {
          params.set("range", "custom");
          params.set("startDate", periodDates.start);
          params.set("endDate", periodDates.end);
        } else {
          params.set(
            "range",
            period === "Last 7 days"
              ? "7days"
              : period === "Last 30 days"
                ? "30days"
                : "lastMonth"
          );
        }

        const response = await fetch(
          `/api/analytics/overview?${params.toString()}`,
          { cache: "no-store" }
        );

        if (!response.ok) {
          throw new Error("Unable to load analytics");
        }

        const result = (await response.json()) as AnalyticsResponse;

        if (!cancelled) setAnalytics(result);
      } catch {
        if (!cancelled) {
          setAnalytics(null);
          setAnalyticsError(true);
        }
      } finally {
        if (!cancelled) setAnalyticsLoading(false);
      }
    }

    loadAnalytics();

    return () => {
      cancelled = true;
    };
  }, [period, periodDates.start, periodDates.end]);

  async function copyStoreUrl() {
    if (!storeUrl) return;

    try {
      await navigator.clipboard.writeText(
        storeUrl.startsWith("http") ? storeUrl : `https://${storeUrl}`
      );
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  function applyCustomRange() {
    if (
      !customStart ||
      !customEnd ||
      customStart > customEnd ||
      customEnd > today
    ) {
      return;
    }

    setAppliedCustomStart(customStart);
    setAppliedCustomEnd(customEnd);
    setDropdownOpen(false);
  }

  const orders = data?.orders ?? [];
  const orderItems = data?.orderItems ?? [];
  const productsList = data?.productsList ?? [];

  const startTime = new Date(`${periodDates.start}T00:00:00`).getTime();
  const endTime = new Date(`${periodDates.end}T23:59:59.999`).getTime();

  const periodOrders = orders.filter((order) => {
    const time = new Date(order.date).getTime();
    return time >= startTime && time <= endTime;
  });

  const previousDuration = Math.max(1, endTime - startTime + 1);
  const previousStart = startTime - previousDuration;
  const previousEnd = startTime - 1;

  const previousOrdersList = orders.filter((order) => {
    const time = new Date(order.date).getTime();
    return time >= previousStart && time <= previousEnd;
  });

  const revenue = periodOrders.reduce(
    (sum, order) => sum + order.amountPaid,
    0
  );

  const previousRevenue = previousOrdersList.reduce(
    (sum, order) => sum + order.amountPaid,
    0
  );

  const visitCount = analytics?.overview?.totalVisitors ?? 0;

  const previousVisitCount = (analytics?.trend ?? []).reduce(
    (sum, item) => sum + Number(item.previousVisitors ?? 0),
    0
  );

  const metrics = [
    {
      label: "Revenue",
      value: formatCurrency(revenue, currencyCode),
      current: revenue,
      previous: previousRevenue,
    },
    {
      label: "Orders",
      value: formatNumber(periodOrders.length),
      current: periodOrders.length,
      previous: previousOrdersList.length,
    },
    {
      label: "Products",
      value: formatNumber(data?.products ?? 0),
    },
    {
      label: "Store visits",
      value: analyticsLoading && !analytics ? "..." : formatNumber(visitCount),
      current: visitCount,
      previous: previousVisitCount,
    },
  ];

  const performance = useMemo(() => {
    const revenueByDate = new Map<string, number>();

    periodOrders.forEach((order) => {
      if (!isPaid(order)) return;

      const date = localDateString(new Date(order.date));
      revenueByDate.set(
        date,
        (revenueByDate.get(date) ?? 0) + order.amountPaid
      );
    });

    const visitsByDate = new Map<string, number>();

    (analytics?.trend ?? []).forEach((item) => {
      visitsByDate.set(item.date, Number(item.visitors ?? 0));
    });

    const dates = Array.from(
      new Set([...revenueByDate.keys(), ...visitsByDate.keys()])
    ).sort();

    return dates.map((date) => ({
      date: new Date(`${date}T00:00:00`).toLocaleDateString("en-NG", {
        day: "numeric",
        month: "short",
      }),
      revenue: revenueByDate.get(date) ?? 0,
      visits: visitsByDate.get(date) ?? 0,
    }));
  }, [periodOrders, analytics]);

  const topProducts = useMemo(() => {
    const eligibleOrderIds = new Set(
      periodOrders.filter(isPaid).map((order) => order.id)
    );

    const productMap = new Map<
      string,
      {
        id: string;
        name: string;
        image: string | null;
        orders: Set<string>;
        revenue: number;
      }
    >();

    orderItems.forEach((item) => {
      if (!eligibleOrderIds.has(item.order_id)) return;

      const key = item.product_id || item.product_name || item.id;
      const existing = productMap.get(key);

      if (existing) {
        existing.orders.add(item.order_id);
        existing.revenue += Number(item.line_total ?? 0);
      } else {
        const product = productsList.find(
          (entry) => entry.id === item.product_id
        );

        productMap.set(key, {
          id: key,
          name: item.product_name || product?.name || "Product",
          image: item.product_image || product?.image || null,
          orders: new Set([item.order_id]),
          revenue: Number(item.line_total ?? 0),
        });
      }
    });

    return Array.from(productMap.values())
      .map((product) => ({
        id: product.id,
        name: product.name,
        image: product.image,
        orders: product.orders.size,
        revenue: product.revenue,
      }))
      .sort((a, b) => b.orders - a.orders || b.revenue - a.revenue)
      .slice(0, 5);
  }, [periodOrders, orderItems, productsList]);

  const sortedOrders = useMemo(
    () =>
      [...orders].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      ),
    [orders]
  );

  const recentOrders = sortedOrders.slice(0, 5);

  const selectedOrderIndex = sortedOrders.findIndex(
    (order) => order.id === selectedOrderId
  );

  const selectedOrder =
    selectedOrderIndex >= 0 ? sortedOrders[selectedOrderIndex] : null;

  const customRangeInvalid =
    !customStart ||
    !customEnd ||
    customStart > customEnd ||
    customEnd > today;

  return (
    <div className="min-h-full">
      <div className="mx-auto w-full max-w-[1500px]">
        {/* Welcome header and date picker */}
        <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-xl font-semibold tracking-tight text-[#222] sm:text-2xl">
              Welcome back, {merchantName}
            </h1>

            <div className="mt-1 flex items-center gap-2">
              <span className="text-[13px] text-[#777]">
                {storeUrl || "Your store URL"}
              </span>

              <button
                type="button"
                onClick={copyStoreUrl}
                disabled={!storeUrl}
                title="Copy store URL"
                className="flex h-7 w-7 items-center justify-center rounded-md text-[#888] transition hover:bg-[#F0F0F0] hover:text-[#F75221] disabled:opacity-40"
              >
                {copied ? (
                  <Check size={15} className="text-[#269866]" />
                ) : (
                  <Copy size={14} />
                )}
              </button>

              {copied && (
                <span className="text-[12px] text-[#269866]">Copied!</span>
              )}
            </div>
          </div>

          <div ref={dropdownRef} className="relative mr-auto shrink-0 sm:ml-auto sm:mr-0">
            <button
              type="button"
              onClick={() => setDropdownOpen((open) => !open)}
              className="flex h-[36px] items-center gap-2 rounded-lg border border-[#E7E7E7] bg-white px-4 text-[13px] font-medium text-[#444] transition hover:border-[#D2D2D2]"
            >
              <CalendarDays size={14} className="text-[#888]" />
              {period}
              <ChevronDown
                size={14}
                className={`text-[#888] transition ${
                  dropdownOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {dropdownOpen && (
              <div className="absolute left-0 top-[42px] z-30 w-[260px] overflow-hidden rounded-xl border border-[#E9E9E9] bg-white py-1 shadow-lg">
                {periods.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => {
                      if (option === "Custom") {
                        setPeriod("Custom");
                        return;
                      }

                      setPeriod(option);
                      setDropdownOpen(false);
                    }}
                    className={`flex w-full items-center justify-between px-4 py-2.5 text-left text-[13px] transition hover:bg-[#FFF5F1] ${
                      period === option
                        ? "font-medium text-[#F75221]"
                        : "text-[#555]"
                    }`}
                  >
                    {option}
                    {period === option && <Check size={13} />}
                  </button>
                ))}

                {period === "Custom" && (
                  <div className="mt-1 border-t border-[#EEEEEE] p-4">
                    <p className="mb-3 text-[12px] font-medium text-[#555]">
                      Select date range
                    </p>

                    <div className="space-y-3">
                      <div>
                        <label className="mb-1.5 block text-[12px] text-[#777]">
                          Start date
                        </label>
                        <input
                          type="date"
                          value={customStart}
                          max={customEnd || today}
                          onChange={(event) =>
                            setCustomStart(event.target.value)
                          }
                          className="h-9 w-full rounded-lg border border-[#dedede] bg-white px-3 text-[13px] text-[#333] outline-none focus:border-[#F75221]"
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block text-[12px] text-[#777]">
                          End date
                        </label>
                        <input
                          type="date"
                          value={customEnd}
                          min={customStart}
                          max={today}
                          onChange={(event) =>
                            setCustomEnd(event.target.value)
                          }
                          className="h-9 w-full rounded-lg border border-[#dedede] bg-white px-3 text-[13px] text-[#333] outline-none focus:border-[#F75221]"
                        />
                      </div>
                    </div>

                    {customRangeInvalid && (
                      <p className="mt-2 text-[11px] text-[#D14B4B]">
                        Choose a valid date range.
                      </p>
                    )}

                    <button
                      type="button"
                      onClick={applyCustomRange}
                      disabled={customRangeInvalid}
                      className="mt-4 flex h-[36px] w-full items-center justify-center rounded-lg bg-[#F75221] px-4 text-[13px] font-medium text-white transition hover:bg-[#E84618] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Apply date range
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Overview */}
        <section className="mb-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {metrics.map((metric) => (
              <div
                key={metric.label}
                className="rounded-xl border border-[#EAEAEA] bg-white p-1"
              >
                <div className="px-3 py-1.5">
                  <span className="text-[13px] font-semibold text-[#555]">
                    {metric.label}
                  </span>
                </div>

                <div className="rounded-lg bg-[#f7f7f7] px-3 py-3">
                  <div className="text-[23px] font-semibold tracking-tight text-[#222]">
                    {metric.value}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {analyticsError && (
            <p className="mt-2 text-[12px] text-[#D14B4B]">
              Store visit analytics could not be loaded.
            </p>
          )}
        </section>

        {/* Performance and top products */}
        <div className="mb-7 grid grid-cols-1 gap-4 xl:grid-cols-[1.5fr_1fr]">
          <section className="min-w-0 rounded-xl border border-[#EAEAEA] bg-white p-4 sm:p-5">
            <div className="mb-6">
              <h2 className="text-[14px] font-semibold text-[#222]">
                Store performance
              </h2>
            </div>

            <PerformanceChart
              data={performance}
              currencyCode={currencyCode}
            />
          </section>

          <section className="min-w-0 rounded-xl border border-[#EAEAEA] bg-white p-4 sm:p-5">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-[14px] font-semibold text-[#222]">
                  Top products
                </h2>
              </div>

              <Link
                href="/dashboard/products"
                className="text-[13px] font-medium text-[#F75221] hover:text-[#E84618]"
              >
                View all
              </Link>
            </div>

            {topProducts.length === 0 ? (
              <div className="flex min-h-[220px] items-center justify-center text-center">
                <div>
                  <Package
                    size={25}
                    className="mx-auto mb-3 text-[#BBBBBB]"
                    strokeWidth={1.5}
                  />
                  <p className="text-[13px] text-[#888]">
                    No product sales data yet.
                  </p>
                </div>
              </div>
            ) : (
              <div className="divide-y divide-[#F0F0F0]">
                {topProducts.map((product, index) => (
                  <div
                    key={product.id}
                    className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F5F5F5] text-[12px] font-medium text-[#777]">
                      {index + 1}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium text-[#333]">
                        {product.name}
                      </p>
                      <p className="mt-1 text-[12px] text-[#888]">
                        {formatNumber(product.orders)} orders
                      </p>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="text-[13px] font-bold text-[#222]">
                        {formatCurrency(product.revenue, currencyCode)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Recent orders */}
        <section className="overflow-hidden rounded-xl border border-[#EAEAEA] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
            <div>
              <h2 className="text-[14px] font-semibold text-[#222]">
                Recent orders
              </h2>
            </div>

            <Link
              href="/dashboard/orders"
              className="text-[13px] font-medium text-[#F75221] transition hover:text-[#E84618]"
            >
              View all orders
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <div className="flex min-h-[180px] flex-col items-center justify-center border-t border-[#EEEEEE] px-4 text-center">
              <ShoppingBag
                size={26}
                strokeWidth={1.5}
                className="mb-3 text-[#BBBBBB]"
              />
              <p className="text-[13px] font-medium text-[#555]">
                No orders yet
              </p>
              <p className="mt-1 text-[13px] text-[#999]">
                Your recent orders will appear here.
              </p>
            </div>
          ) : (
            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-left">
                <thead>
                  <tr className="border-y border-[#EEEEEE] bg-[#FAFAFA]">
                    {[
                      "Order ID",
                      "Customer",
                      "Products",
                      "Date",
                      "Amount",
                      "Status",
                    ].map((heading) => (
                      <th
                        key={heading}
                        className="px-5 py-3 text-[12px] font-medium text-[#888]"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {recentOrders.map((order) => {
                    const itemNames = orderItems
                      .filter((item) => item.order_id === order.id)
                      .map((item) => item.product_name)
                      .filter((name): name is string => Boolean(name));

                    const uniqueNames = [...new Set(itemNames)];
                    const productLabel =
                      uniqueNames.length > 0
                        ? uniqueNames.join(", ")
                        : "—";

                    return (
                      <tr
                        key={order.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => setSelectedOrderId(order.id)}
                        onKeyDown={(event) => {
                          if (
                            event.key === "Enter" ||
                            event.key === " "
                          ) {
                            event.preventDefault();
                            setSelectedOrderId(order.id);
                          }
                        }}
                        className="cursor-pointer border-b border-[#F0F0F0] text-left transition hover:bg-[#FCFCFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#F75221] last:border-0"
                      >
                        <td className="px-5 py-4 text-[13px] font-medium text-[#333]">
                          {order.orderNumber || order.id.slice(0, 8)}
                        </td>

                        <td className="px-5 py-4 text-[13px] text-[#555]">
                          {order.customer}
                        </td>

                        <td className="max-w-[220px] truncate px-5 py-4 text-[13px] text-[#777]">
                          {productLabel}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-[13px] text-[#777]">
                          {formatDate(order.date)}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-[13px] font-medium text-[#333]">
                          {formatCurrency(order.totalAmount, currencyCode)}
                        </td>

                        <td className="px-5 py-4">
                          <StatusBadge status={order.status} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Order details drawer */}
      {selectedOrder && (
        <OrderDetailsDrawer
          order={selectedOrder.detail}
          currency={currencyCode}
          currentIndex={selectedOrderIndex}
          totalOrders={sortedOrders.length}
          onClose={() => setSelectedOrderId(null)}
          onPrevious={() => {
            if (selectedOrderIndex > 0) {
              setSelectedOrderId(
                sortedOrders[selectedOrderIndex - 1].id
              );
            }
          }}
          onNext={() => {
            if (selectedOrderIndex < sortedOrders.length - 1) {
              setSelectedOrderId(
                sortedOrders[selectedOrderIndex + 1].id
              );
            }
          }}
        />
      )}
    </div>
  );
}
