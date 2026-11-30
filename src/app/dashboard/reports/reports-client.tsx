"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Banknote,
  CalendarDays,
  ChevronDown,
  Download,
  FileSpreadsheet,
  Package,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
  Wallet,
} from "lucide-react";

type RangeKey =
  | "7d"
  | "30d"
  | "90d"
  | "this_month"
  | "last_month"
  | "custom";

type ReportData = {
  store: {
    id: string;
    name: string;
    currency: string;
  };
  period: {
    startDate: string;
    endDate: string;
    previousStartDate: string;
    previousEndDate: string;
  };
  summary: {
    revenue: number;
    orders: number;
    paidOrders: number;
    productsSold: number;
    averageOrderValue: number;
    previous: {
      revenue: number;
      orders: number;
      paidOrders: number;
      productsSold: number;
      averageOrderValue: number;
    };
    changes: {
      revenue: number | null;
      orders: number | null;
      productsSold: number | null;
      averageOrderValue: number | null;
    };
  };
  trend: {
    date: string;
    revenue: number;
    orders: number;
  }[];
  orderStatuses: { name: string; count: number }[];
  paymentStatuses: { name: string; count: number }[];
  paymentMethods: {
    name: string;
    count: number;
    revenue: number;
  }[];
  sources: { name: string; count: number }[];
  products: {
    name: string;
    image: string | null;
    quantity: number;
    revenue: number;
    orders: number;
  }[];
  ordersForExport: {
    date: string;
    orderNumber: string;
    customer: string;
    status: string;
    paymentStatus: string;
    paymentMethod: string;
    source: string;
    amountPaid: number;
    orderValue: number;
    currency: string;
  }[];
};

const ranges: { value: RangeKey; label: string }[] = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "last_month", label: "Last month" },
  { value: "custom", label: "Custom" },
];

function formatMoney(value: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: currency || "NGN",
      maximumFractionDigits: 2,
    }).format(value || 0);
  } catch {
    return `${currency || "NGN"} ${(value || 0).toLocaleString()}`;
  }
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-NG").format(value || 0);
}

function formatDate(value: string, options?: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    ...(options || {}),
  }).format(new Date(`${value}T00:00:00`));
}

function formatPercent(value: number | null) {
  if (value === null) return "No previous data";
  const prefix = value > 0 ? "+" : "";
  return `${prefix}${value.toFixed(1)}%`;
}

function statusLabel(value: string) {
  return value
    .replaceAll("_", " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function csvCell(value: string | number) {
  const text = String(value ?? "");
  return `"${text.replaceAll('"', '""')}"`;
}

function downloadCsv(filename: string, rows: (string | number)[][]) {
  const csv = rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
  const blob = new Blob(["\uFEFF" + csv], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function ChangeIndicator({ value }: { value: number | null }) {
  if (value === null) {
    return <span className="text-xs text-[#929292]">No previous data</span>;
  }

  const positive = value >= 0;

  return (
    <span
      className={`inline-flex items-center gap-0.5 text-xs font-medium ${
        positive ? "text-[#168653]" : "text-[#D04444]"
      }`}
    >
      {positive ? (
        <ArrowUpRight size={14} />
      ) : (
        <ArrowDownRight size={14} />
      )}
      {formatPercent(value)}
    </span>
  );
}

function MetricCard({
  title,
  value,
  change,
  icon: Icon,
  description,
}: {
  title: string;
  value: string;
  change: number | null;
  icon: typeof Wallet;
  description: string;
}) {
  return (
    <div className="rounded-xl border border-[#EEEEEE] bg-white p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[12px] text-[#777777]">{title}</p>
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FFF2ED] text-[#F75221]">
          <Icon size={16} strokeWidth={1.8} />
        </span>
      </div>
      <p className="mt-4 text-[22px] font-semibold tracking-[-0.6px] text-[#202020]">
        {value}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <ChangeIndicator value={change} />
        <span className="text-xs text-[#999999]">{description}</span>
      </div>
    </div>
  );
}

function EmptyState({ label }: { label: string }) {
  return (
    <div className="flex min-h-[150px] items-center justify-center rounded-lg border border-dashed border-[#E8E8E8] text-[12px] text-[#999999]">
      {label}
    </div>
  );
}

function BreakdownList({
  title,
  items,
  total,
}: {
  title: string;
  items: { name: string; count: number }[];
  total: number;
}) {
  return (
    <section className="rounded-xl border border-[#EEEEEE] bg-white p-4">
      <h3 className="text-sm font-semibold text-[#252525]">{title}</h3>
      {items.length === 0 ? (
        <EmptyState label="No data for this period" />
      ) : (
        <div className="mt-5 space-y-4">
          {items.map((item) => {
            const percentage =
              total > 0 ? (item.count / total) * 100 : 0;

            return (
              <div key={item.name}>
                <div className="mb-2 flex items-center justify-between gap-3 text-[12px]">
                  <span className="capitalize text-[#555555]">
                    {statusLabel(item.name)}
                  </span>
                  <span className="font-medium tabular-nums text-[#292929]">
                    {formatNumber(item.count)}
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-[#F1F1F1]">
                  <div
                    className="h-full rounded-full bg-[#F75221]"
                    style={{ width: `${Math.min(percentage, 100)}%` }}
                  />
                </div>
                <p className="mt-1 text-right text-[12px] text-[#999999]">
                  {percentage.toFixed(1)}%
                </p>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function SalesChart({
  data,
  currency,
}: {
  data: ReportData["trend"];
  currency: string;
}) {
  const width = 720;
  const height = 230;
  const left = 12;
  const right = 12;
  const top = 16;
  const bottom = 32;

  const max = Math.max(...data.map((item) => item.revenue), 0);
  const safeMax = max || 1;
  const points = data.map((item, index) => {
    const x =
      data.length <= 1
        ? width / 2
        : left +
          (index / (data.length - 1)) * (width - left - right);
    const y =
      top +
      (1 - item.revenue / safeMax) * (height - top - bottom);

    return { x, y, ...item };
  });

  const line = points.map((point) => `${point.x},${point.y}`).join(" ");
  const area =
    points.length > 0
      ? `${points[0].x},${height - bottom} ${line} ${
          points[points.length - 1].x
        },${height - bottom}`
      : "";

  const maxOrders = Math.max(...data.map((item) => item.orders), 0);

  return (
    <div>
      {data.length === 0 || data.every((item) => item.revenue === 0) ? (
        <EmptyState label="No revenue recorded for this period" />
      ) : (
        <>
          <div className="mb-3 flex flex-wrap items-center gap-4 text-xs text-[#777777]">
            <span className="inline-flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#F75221]" />
              Revenue
            </span>
            <span className="text-[#999999]">
              Highest day: {formatMoney(max, currency)}
            </span>
          </div>
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-auto w-full overflow-visible"
            role="img"
            aria-label="Revenue over time chart"
          >
            {[0, 1, 2, 3].map((step) => {
              const y =
                top + (step / 3) * (height - top - bottom);

              return (
                <line
                  key={step}
                  x1={left}
                  x2={width - right}
                  y1={y}
                  y2={y}
                  stroke="#EEEEEE"
                  strokeDasharray="4 5"
                />
              );
            })}
            <polygon points={area} fill="#F75221" opacity="0.08" />
            <polyline
              points={line}
              fill="none"
              stroke="#F75221"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {points.map((point) => (
              <circle
                key={point.date}
                cx={point.x}
                cy={point.y}
                r="2.5"
                fill="#F75221"
              >
                <title>
                  {formatDate(point.date)}:{" "}
                  {formatMoney(point.revenue, currency)}
                </title>
              </circle>
            ))}
            {points.length > 0 &&
              [0, Math.floor((points.length - 1) / 2), points.length - 1]
                .filter((value, index, array) => array.indexOf(value) === index)
                .map((index) => (
                  <text
                    key={index}
                    x={points[index].x}
                    y={height - 7}
                    textAnchor={
                      index === 0
                        ? "start"
                        : index === points.length - 1
                          ? "end"
                          : "middle"
                    }
                    fill="#999999"
                    fontSize="11"
                  >
                    {formatDate(points[index].date)}
                  </text>
                ))}
          </svg>
        </>
      )}

      <div className="mt-4 border-t border-[#F0F0F0] pt-4">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-[12px] font-medium text-[#555555]">
            Orders per day
          </p>
          <p className="text-xs text-[#999999]">
            Peak: {formatNumber(maxOrders)}
          </p>
        </div>
        <div className="flex h-12 items-end gap-[3px]">
          {data.map((item) => {
            const barHeight =
              maxOrders > 0 ? (item.orders / maxOrders) * 100 : 0;

            return (
              <div
                key={item.date}
                className="group relative flex h-full min-w-0 flex-1 items-end"
                title={`${formatDate(item.date)}: ${item.orders} orders`}
              >
                <div
                  className="w-full rounded-t-sm bg-[#FFD1C0] transition-colors group-hover:bg-[#F75221]"
                  style={{
                    height: `${Math.max(barHeight, item.orders ? 5 : 0)}%`,
                  }}
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function ReportsClient() {
  const [range, setRange] = useState<RangeKey>("30d");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [exportOpen, setExportOpen] = useState(false);
  const [rangeOpen, setRangeOpen] = useState(false);

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({ range });

      if (range === "custom") {
        if (!startDate || !endDate) {
          setLoading(false);
          return;
        }

        params.set("startDate", startDate);
        params.set("endDate", endDate);
      }

      const response = await fetch(
        `/api/reports/overview?${params.toString()}`,
        {
          method: "GET",
          cache: "no-store",
        }
      );

      const result = (await response.json()) as ReportData & { error?: string };

      if (!response.ok) {
        throw new Error(result.error || "Unable to load reports.");
      }

      setData(result);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Unable to load reports."
      );
    } finally {
      setLoading(false);
    }
  }, [range, startDate, endDate]);

  useEffect(() => {
    if (range !== "custom" || (startDate && endDate)) {
      loadReports();
    }
  }, [loadReports, range, startDate, endDate]);

  const periodLabel = useMemo(() => {
    if (!data) return "";

    return `${formatDate(data.period.startDate, {
      year: "numeric",
    })} � ${formatDate(data.period.endDate, {
      year: "numeric",
    })}`;
  }, [data]);

  function exportOrders() {
    if (!data) return;

    const rows: (string | number)[][] = [
      [
        "Date",
        "Order number",
        "Customer",
        "Order status",
        "Payment status",
        "Payment method",
        "Source",
        "Amount paid",
        "Order value",
        "Currency",
      ],
      ...data.ordersForExport.map((order) => [
        order.date,
        order.orderNumber,
        order.customer,
        order.status,
        order.paymentStatus,
        order.paymentMethod,
        order.source,
        order.amountPaid,
        order.orderValue,
        order.currency,
      ]),
    ];

    downloadCsv("vendbaze-orders-report.csv", rows);
    setExportOpen(false);
  }

  function exportProducts() {
    if (!data) return;

    const rows: (string | number)[][] = [
      ["Product", "Quantity sold", "Orders", "Revenue"],
      ...data.products.map((product) => [
        product.name,
        product.quantity,
        product.orders,
        product.revenue,
      ]),
    ];

    downloadCsv("vendbaze-products-report.csv", rows);
    setExportOpen(false);
  }

  function exportSummary() {
    if (!data) return;

    const rows: (string | number)[][] = [
      ["Metric", "Current period", "Previous period", "Change"],
      [
        "Revenue received",
        data.summary.revenue,
        data.summary.previous.revenue,
        formatPercent(data.summary.changes.revenue),
      ],
      [
        "Orders",
        data.summary.orders,
        data.summary.previous.orders,
        formatPercent(data.summary.changes.orders),
      ],
      [
        "Average order value",
        data.summary.averageOrderValue,
        data.summary.previous.averageOrderValue,
        formatPercent(data.summary.changes.averageOrderValue),
      ],
      [
        "Products sold",
        data.summary.productsSold,
        data.summary.previous.productsSold,
        formatPercent(data.summary.changes.productsSold),
      ],
    ];

    downloadCsv("vendbaze-summary-report.csv", rows);
    setExportOpen(false);
  }

  return (
    <div className="min-h-full">
      <div className="mx-auto max-w-[1440px]">
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-[21px] font-semibold tracking-[-0.5px] text-[#202020]">
              Reports
            </h1>
            <p className="mt-1 text-[12px] text-[#888888]">
              Track your store&apos;s sales and business performance.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setRangeOpen((value) => !value);
                  setExportOpen(false);
                }}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#E8E8E8] bg-white px-3 text-[12px] font-medium text-[#555555] transition hover:bg-[#F8F8F8]"
              >
                <CalendarDays size={14} />
                {ranges.find((item) => item.value === range)?.label || "Last 30 days"}
                <ChevronDown
                  size={14}
                  className={`transition-transform ${rangeOpen ? "rotate-180" : ""}`}
                />
              </button>

              {rangeOpen && (
                <>
                  <button
                    type="button"
                    aria-label="Close date range menu"
                    className="fixed inset-0 z-10 cursor-default"
                    onClick={() => setRangeOpen(false)}
                  />

                  <div className="absolute right-0 z-20 mt-2 w-[230px] rounded-xl border border-[#EEEEEE] bg-white p-1.5 shadow-[0_8px_28px_rgba(0,0,0,0.10)]">
                    {ranges.map((item) => (
                      <button
                        key={item.value}
                        type="button"
                        onClick={() => {
                          setRange(item.value);
                          if (item.value !== "custom") {
                            setStartDate("");
                            setEndDate("");
                            setRangeOpen(false);
                          }
                        }}
                        className={`flex h-9 w-full items-center justify-between rounded-md px-3 text-left text-[12px] transition ${
                          range === item.value
                            ? "bg-[#FFF2ED] font-medium text-[#E84618]"
                            : "text-[#555555] hover:bg-[#F7F7F7]"
                        }`}
                      >
                        {item.label}
                        {range === item.value && (
                          <span className="h-1.5 w-1.5 rounded-full bg-[#F75221]" />
                        )}
                      </button>
                    ))}

                    {range === "custom" && (
                      <div className="mt-2 border-t border-[#EEEEEE] px-2 pb-2 pt-3">
                        <p className="mb-2 text-xs font-medium text-[#666666]">
                          Select date range
                        </p>

                        <label className="mb-1 block text-[12px] text-[#999999]">
                          Start date
                        </label>
                        <input
                          type="date"
                          value={startDate}
                          max={endDate || undefined}
                          onChange={(event) => setStartDate(event.target.value)}
                          className="mb-3 h-9 w-full rounded-lg border border-[#E8E8E8] bg-white px-2 text-[12px] text-[#555555] outline-none focus:border-[#F75221]"
                        />

                        <label className="mb-1 block text-[12px] text-[#999999]">
                          End date
                        </label>
                        <input
                          type="date"
                          value={endDate}
                          min={startDate || undefined}
                          onChange={(event) => setEndDate(event.target.value)}
                          className="h-9 w-full rounded-lg border border-[#E8E8E8] bg-white px-2 text-[12px] text-[#555555] outline-none focus:border-[#F75221]"
                        />

                        <button
                          type="button"
                          disabled={!startDate || !endDate || startDate > endDate}
                          onClick={() => setRangeOpen(false)}
                          className="mt-3 h-9 w-full rounded-lg bg-[#F75221] text-[12px] font-medium text-white transition hover:bg-[#E84618] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Apply date range
                        </button>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setExportOpen((value) => !value)}
                disabled={!data || loading}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#F75221] px-4 text-[12px] font-medium text-white transition hover:bg-[#E84618] disabled:opacity-50"
              >
                <Download size={15} />
                Export
                <ChevronDown size={14} />
              </button>

              {exportOpen && (
                <>
                  <button
                    aria-label="Close export menu"
                    className="fixed inset-0 z-10 cursor-default"
                    onClick={() => setExportOpen(false)}
                  />
                  <div className="absolute right-0 z-20 mt-2 w-48 overflow-hidden rounded-xl border border-[#EEEEEE] bg-white p-1.5 shadow-[0_8px_28px_rgba(0,0,0,0.10)]">
                    {[
                      {
                        label: "Summary report",
                        action: exportSummary,
                      },
                      {
                        label: "Orders report",
                        action: exportOrders,
                      },
                      {
                        label: "Products report",
                        action: exportProducts,
                      },
                    ].map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        onClick={item.action}
                        className="flex h-9 w-full items-center gap-2 rounded-md px-3 text-left text-[12px] text-[#555555] hover:bg-[#FFF2ED] hover:text-[#E84618]"
                      >
                        <FileSpreadsheet size={14} />
                        {item.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        

        {error && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F2D4D4] bg-[#FFF5F5] px-4 py-3 text-[12px] text-[#A52D2D]">
            <span>{error}</span>
            <button
              type="button"
              onClick={loadReports}
              className="font-medium underline"
            >
              Try again
            </button>
          </div>
        )}

        {data ? (
          <>
          <div className="mb-5 grid grid-cols-1 gap-3 xl:grid-cols-4">
              {[
                {
                  label: "Revenue received",
                  value: formatMoney(data.summary.revenue, data.store.currency),
                },
                {
                  label: "Total orders",
                  value: formatNumber(data.summary.orders),
                },
                {
                  label: "Average order value",
                  value: formatMoney(
                    data.summary.averageOrderValue,
                    data.store.currency
                  ),
                },
                {
                  label: "Products sold",
                  value: formatNumber(data.summary.productsSold),
                },
              ].map((card) => (
                <div
                  key={card.label}
                  className="rounded-xl border border-[#EAEAEA] bg-white p-1"
                >
                  <div className="rounded-lg bg-white px-3 pb-2 pt-3">
                    <p className="text-[12px] font-semibold text-[#555555]">
                      {card.label}
                    </p>
                  </div>

                  <div className="rounded-lg bg-[#f7f7f7] px-3 py-3">
                    <p className="text-[23px] font-semibold tracking-[-0.03em] text-[#222222] tabular-nums">
                      {card.value}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(300px,1fr)]">
              <section className="rounded-xl border border-[#EEEEEE] bg-white p-4">
                <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-[#252525]">
                      Sales over time
                    </h2>
                    <p className="mt-1 text-xs text-[#999999]">
                      Revenue received and order volume
                    </p>
                  </div>
                  <span className="rounded-md bg-[#F7F7F7] px-2.5 py-1 text-[12px] text-[#777777]">
                    {data.trend.length} days
                  </span>
                </div>
                <SalesChart
                  data={data.trend}
                  currency={data.store.currency}
                />
              </section>

              <section className="rounded-xl border border-[#EEEEEE] bg-white p-4">
                <h2 className="text-sm font-semibold text-[#252525]">
                  Payment methods
                </h2>
                <p className="mt-1 text-xs text-[#999999]">
                  Revenue by payment method
                </p>

                {data.paymentMethods.length === 0 ? (
                  <div className="mt-5">
                    <EmptyState label="No paid orders for this period" />
                  </div>
                ) : (
                  <div className="mt-5 space-y-4">
                    {data.paymentMethods.map((method) => {
                      const totalRevenue = data.paymentMethods.reduce(
                        (sum, item) => sum + item.revenue,
                        0
                      );
                      const percentage =
                        totalRevenue > 0
                          ? (method.revenue / totalRevenue) * 100
                          : 0;

                      return (
                        <div key={method.name}>
                          <div className="mb-2 flex items-center justify-between gap-3">
                            <div>
                              <p className="text-[12px] font-medium capitalize text-[#444444]">
                                {statusLabel(method.name)}
                              </p>
                              <p className="mt-0.5 text-[12px] text-[#999999]">
                                {method.count} paid orders
                              </p>
                            </div>
                            <p className="text-right text-[12px] font-medium text-[#292929]">
                              {formatMoney(
                                method.revenue,
                                data.store.currency
                              )}
                            </p>
                          </div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-[#F1F1F1]">
                            <div
                              className="h-full rounded-full bg-[#F75221]"
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              <BreakdownList
                title="Order status"
                items={data.orderStatuses}
                total={data.summary.orders}
              />
              <BreakdownList
                title="Payment status"
                items={data.paymentStatuses}
                total={data.summary.orders}
              />
              <BreakdownList
                title="Order sources"
                items={data.sources}
                total={data.summary.orders}
              />
            </div>

            <section className="mt-5 overflow-hidden rounded-xl border border-[#EEEEEE] bg-white">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEEEEE] px-4 py-4">
                <div>
                  <h2 className="text-sm font-semibold text-[#252525]">
                    Product performance
                  </h2>
                  <p className="mt-1 text-xs text-[#999999]">
                    Best-performing products from paid orders
                  </p>
                </div>
                <button
                  type="button"
                  onClick={exportProducts}
                  disabled={!data.products.length}
                  className="inline-flex h-8 items-center gap-2 rounded-lg border border-[#E8E8E8] px-3 text-xs font-medium text-[#666666] hover:bg-[#F8F8F8] disabled:opacity-40"
                >
                  <Download size={13} />
                  Export CSV
                </button>
              </div>

              {data.products.length === 0 ? (
                <div className="p-4">
                  <EmptyState label="No product sales for this period" />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[620px] text-left">
                    <thead>
                      <tr className="border-b border-[#F0F0F0] bg-[#FCFCFC] text-[12px] font-medium uppercase tracking-wide text-[#999999]">
                        <th className="px-4 py-3">Product</th>
                        <th className="px-4 py-3 text-right">Quantity sold</th>
                        <th className="px-4 py-3 text-right">Orders</th>
                        <th className="px-4 py-3 text-right">Revenue</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.products.map((product, index) => (
                        <tr
                          key={`${product.name}-${index}`}
                          className="border-b border-[#f7f7f7] last:border-0"
                        >
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              {product.image ? (
                                <img
                                  src={product.image}
                                  alt=""
                                  className="h-9 w-9 rounded-lg border border-[#EEEEEE] object-cover"
                                />
                              ) : (
                                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F7F7F7] text-[#999999]">
                                  <Package size={16} />
                                </span>
                              )}
                              <span className="max-w-[280px] truncate text-[12px] font-medium text-[#333333]">
                                {product.name}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right text-[12px] tabular-nums text-[#555555]">
                            {formatNumber(product.quantity)}
                          </td>
                          <td className="px-4 py-3 text-right text-[12px] tabular-nums text-[#555555]">
                            {formatNumber(product.orders)}
                          </td>
                          <td className="px-4 py-3 text-right text-[12px] font-medium tabular-nums text-[#292929]">
                            {formatMoney(
                              product.revenue,
                              data.store.currency
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        ) : loading ? (
          <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
            {["Revenue received", "Total orders", "Average order value", "Products sold"].map((label) => (
              <div key={label} className="rounded-xl border border-[#EAEAEA] bg-white p-1">
                <div className="rounded-lg px-3 pb-2 pt-3">
                  <p className="text-[12px] font-semibold text-[#555555]">{label}</p>
                </div>
                <div className="rounded-lg bg-[#f7f7f7] px-3 py-3">
                  <div className="h-7 w-28 animate-pulse rounded bg-[#E7E7E7]" />
                </div>
              </div>
            ))}
          </div>
        ) : !error ? (
          <div className="rounded-xl border border-[#EEEEEE] bg-white p-8 text-center text-[12px] text-[#888888]">
            Select a date range to view your reports.
          </div>
        ) : null}
      </div>
    </div>
  );
}




