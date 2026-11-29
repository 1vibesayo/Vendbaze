
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileSpreadsheet,
  Package,
  Search,
  ShoppingBag,
  Upload,
  Wallet,
  X,
} from "lucide-react";
import OrderDetailsDrawer, {
  type OrderDetail,
} from "./order-details-drawer";

export type OrderRow = {
  id: string;
  store_id: string;
  merchant_id: string;
  order_number: string;
  customer_name: string | null;
  customer_email: string | null;
  customer_phone: string | null;
  source: string | null;
  status: string | null;
  payment_status: string | null;
  payment_method: string | null;
  amount_paid: number | string | null;
  currency: string | null;
  delivery_method: string | null;
  delivery_address: string | null;
  delivery_city: string | null;
  delivery_state: string | null;
  delivery_country: string | null;
  delivery_fee: number | string | null;
  subtotal: number | string | null;
  discount_amount: number | string | null;
  total_amount: number | string | null;
  created_at: string;
  updated_at: string;
  item_count: number;
  items?: {
    id?: string;
    product_name: string | null;
    product_image?: string | null;
    variant_name?: string | null;
    sku?: string | null;
    unit_price: number | string | null;
    quantity: number;
    line_total: number | string | null;
  }[] | null;
  customer_note?: string | null;
  merchant_note?: string | null;
};

type OrdersTableProps = {
  orders: OrderRow[];
  currency: string;
};

type DateRange = {
  start: string;
  end: string;
};

function amount(value: number | string | null | undefined) {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatPrice(
  value: number | string | null | undefined,
  currency: string
) {
  const number = amount(value);

  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
      maximumFractionDigits: 2,
    }).format(number);
  } catch {
    return `${currency} ${number.toLocaleString("en-NG")}`;
  }
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-NG", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function humanize(value: string | null | undefined) {
  if (!value) return "Not set";

  return value
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function isPaid(order: OrderRow) {
  const status = (order.payment_status ?? "").toLowerCase();

  if (
    ["paid", "completed", "successful", "fully_paid"].includes(status)
  ) {
    return true;
  }

  const total = amount(order.total_amount);
  const paid = amount(order.amount_paid);

  return total > 0 && paid >= total;
}

function statusTone(value: string | null | undefined) {
  const status = (value ?? "").toLowerCase();

  if (status === "completed") {
    return "bg-[#E1FAED] text-[#218653]";
  }

  if (status === "cancelled" || status === "canceled") {
    return "bg-[#FDECEC] text-[#B02D3E]";
  }

  if (status === "processing") {
    return "bg-[#FFF4E5] text-[#A15C00]";
  }

  return "bg-[#F1F2F3] text-[#555555]";
}

function StatusBadge({
  value,
}: {
  value: string | null | undefined;
}) {
  return (
    <span
      className={`inline-flex min-h-[26px] items-center rounded-md px-2.5 py-1 text-[12px] font-medium ${statusTone(
        value
      )}`}
    >
      {humanize(value)}
    </span>
  );
}

function exportOrders(orders: OrderRow[], currency: string) {
  const escapeCsv = (value: unknown) =>
    `"${String(value ?? "").replace(/"/g, '""')}"`;

  const rows = [
    [
      "Order Number",
      "Customer",
      "Email",
      "Phone",
      "Items",
      "Subtotal",
      "Delivery Fee",
      "Discount",
      "Price",
      "Amount Paid",
      "Payment Status",
      "Order Status",
      "Payment Method",
      "Delivery Method",
      "Source",
      "Date",
    ],
    ...orders.map((order) => [
      order.order_number,
      order.customer_name,
      order.customer_email,
      order.customer_phone,
      order.item_count,
      amount(order.subtotal),
      amount(order.delivery_fee),
      amount(order.discount_amount),
      amount(order.total_amount),
      amount(order.amount_paid),
      isPaid(order) ? "Paid" : "Unpaid",
      order.status,
      order.payment_method,
      order.delivery_method,
      order.source,
      order.created_at,
    ]),
  ];

  const csv = [
    `Currency,${escapeCsv(currency)}`,
    "",
    ...rows.map((row) => row.map(escapeCsv).join(",")),
  ].join("\n");

  const blob = new Blob(["\uFEFF", csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `vendbaze-orders-${new Date()
    .toISOString()
    .slice(0, 10)}.csv`;

  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
}

function SummaryCard({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <div
            key={label}
            className="rounded-xl border border-[#EAEAEA] bg-white p-1"
          >
            <div className="rounded-lg bg-white px-3 pb-2 pt-3">
              <p className="text-[13px] font-semibold text-[#555555]">
                {label}
              </p>
            </div>

            <div className="rounded-lg bg-[#f7f7f7] px-3 py-3">
              <p className="text-[23px] font-semibold tracking-[-0.03em] text-[#222222] tabular-nums">
                {value}
              </p>
            </div>
          </div>
  );
}

/* -------------------------------------------------------
   CUSTOM DROPDOWN
------------------------------------------------------- */

function CustomDropdown({
  value,
  options,
  onChange,
}: {
  value: string;
  options: { label: string; value: string }[];
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function outside(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", outside);
    document.addEventListener("keydown", escape);

    return () => {
      document.removeEventListener("mousedown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, []);

  const selected = options.find((option) => option.value === value);

  return (
    <div ref={ref} className="relative w-full min-w-0">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="inline-flex h-9 w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-[#E7E7E7] bg-white px-4 text-[13px] text-[#444444] transition hover:border-[#cfcfcf] sm:min-w-[125px]"
      >
        <span className="truncate">{selected?.label ?? "All"}</span>

        <ChevronDown
          size={15}
          className={`shrink-0 text-[#777777] transition ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 top-[calc(100%+6px)] z-40 min-w-full overflow-hidden rounded-xl border border-[#EAEAEA] bg-white p-1.5 shadow-[0_8px_30px_rgba(0,0,0,0.10)]">
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => {
                onChange(option.value);
                setOpen(false);
              }}
              className={`flex w-full whitespace-nowrap rounded-lg px-3 py-2.5 text-left text-[13px] transition ${
                value === option.value
                  ? "bg-[#FFF0EB] font-medium text-[#F75221]"
                  : "text-[#444444] hover:bg-[#F7F7F7]"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------
   CUSTOM DATE RANGE PICKER
------------------------------------------------------- */

function toDateString(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function dateLabel(value: string) {
  if (!value) return "";

  const date = new Date(`${value}T00:00:00`);

  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function DateRangePicker({
  range,
  onChange,
}: {
  range: DateRange;
  onChange: (range: DateRange) => void;
}) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [month, setMonth] = useState(() => new Date());
  const [draft, setDraft] = useState<DateRange>(range);
  const [position, setPosition] = useState({
    top: 0,
    left: 0,
  });

  const buttonRef = useRef<HTMLButtonElement>(null);
  const calendarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  function updateCalendarPosition() {
    if (!buttonRef.current) return;

    const rect = buttonRef.current.getBoundingClientRect();

    const calendarWidth = Math.min(270, window.innerWidth - 24);
    const calendarHeight = calendarRef.current?.offsetHeight || 351;
    const spacing = 8;
    const padding = 12;

    let left = rect.right - calendarWidth;

    left = Math.max(
      padding,
      Math.min(left, window.innerWidth - calendarWidth - padding)
    );

    let top = rect.bottom + spacing;

    if (top + calendarHeight > window.innerHeight - padding) {
      top = rect.top - calendarHeight - spacing;
    }

    top = Math.max(
      padding,
      Math.min(top, window.innerHeight - calendarHeight - padding)
    );

    setPosition({ top, left });
  }

  useEffect(() => {
    if (!open) return;

    setDraft(range);

    const frame = requestAnimationFrame(() => {
      updateCalendarPosition();
    });

    return () => cancelAnimationFrame(frame);
  }, [open, range]);

  useEffect(() => {
    if (!open) return;

    function outside(event: MouseEvent) {
      const target = event.target as Node;

      if (
        !buttonRef.current?.contains(target) &&
        !calendarRef.current?.contains(target)
      ) {
        setOpen(false);
      }
    }

    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    function reposition() {
      updateCalendarPosition();
    }

    document.addEventListener("mousedown", outside);
    document.addEventListener("keydown", escape);
    window.addEventListener("resize", reposition);
    window.addEventListener("scroll", reposition, true);

    return () => {
      document.removeEventListener("mousedown", outside);
      document.removeEventListener("keydown", escape);
      window.removeEventListener("resize", reposition);
      window.removeEventListener("scroll", reposition, true);
    };
  }, [open]);

  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const firstDay = new Date(year, monthIndex, 1).getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

  const calendarDays = Array.from(
    { length: firstDay + daysInMonth },
    (_, index) => (index < firstDay ? null : index - firstDay + 1)
  );

  function chooseDate(day: number) {
    const selected = toDateString(new Date(year, monthIndex, day));

    if (!draft.start || (draft.start && draft.end)) {
      setDraft({ start: selected, end: "" });
      return;
    }

    if (selected < draft.start) {
      setDraft({ start: selected, end: draft.start });
    } else {
      setDraft({ start: draft.start, end: selected });
    }
  }

  function applyRange() {
    onChange(draft);
    setOpen(false);
  }

  const displayLabel =
    range.start && range.end
      ? `${dateLabel(range.start)} – ${dateLabel(range.end)}`
      : range.start
        ? dateLabel(range.start)
        : "Date range";

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => {
          if (!open) {
            setDraft(range);
            setOpen(true);
          } else {
            setOpen(false);
          }
        }}
        className={`inline-flex h-9 items-center gap-1.5 rounded-lg border bg-white px-2.5 text-[12px] transition sm:px-3.5 sm:text-[13px] ${
          range.start
            ? "border-[#F75221] text-[#F75221]"
            : "border-[#E7E7E7] text-[#444444] hover:border-[#cfcfcf]"
        }`}
      >
        <CalendarDays size={14} className="shrink-0" />
        <span className="whitespace-nowrap">{displayLabel}</span>
        <ChevronDown
          size={13}
          className={`shrink-0 transition ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open &&
        mounted &&
        createPortal(
          <div
            ref={calendarRef}
            style={{
              position: "fixed",
              top: position.top,
              left: position.left,
              zIndex: 99999,
              width: "min(270px, calc(100vw - 24px))",
              maxHeight: "calc(100vh - 24px)",
              overflowY: "auto",
            }}
            className="rounded-xl border border-[#EAEAEA] bg-white p-3.5 shadow-[0_12px_35px_rgba(0,0,0,0.12)]"
          >
            <div className="mb-3 flex items-center justify-between">
              <button
                type="button"
                onClick={() =>
                  setMonth(new Date(year, monthIndex - 1, 1))
                }
                className="flex h-7 w-7 items-center justify-center rounded-lg text-[#666666] hover:bg-[#F5F5F5]"
              >
                <ChevronLeft size={15} />
              </button>

              <p className="text-[12px] font-semibold text-[#292929]">
                {new Intl.DateTimeFormat("en-NG", {
                  month: "long",
                  year: "numeric",
                }).format(month)}
              </p>

              <button
                type="button"
                onClick={() =>
                  setMonth(new Date(year, monthIndex + 1, 1))
                }
                className="flex h-7 w-7 items-center justify-center rounded-lg text-[#666666] hover:bg-[#F5F5F5]"
              >
                <ChevronRight size={15} />
              </button>
            </div>

            <div className="mb-1 grid grid-cols-7 text-center">
              {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((day) => (
                <span
                  key={day}
                  className="py-1.5 text-[10px] font-medium text-[#999999]"
                >
                  {day}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-y-1">
              {calendarDays.map((day, index) => {
                if (!day) return <span key={`empty-${index}`} />;

                const value = toDateString(
                  new Date(year, monthIndex, day)
                );

                const selected =
                  value === draft.start || value === draft.end;

                const between =
                  Boolean(draft.start && draft.end) &&
                  value > draft.start &&
                  value < draft.end;

                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => chooseDate(day)}
                    className={`flex h-8 items-center justify-center rounded-lg text-[12px] transition ${
                      selected
                        ? "bg-[#F75221] font-semibold text-white"
                        : between
                          ? "bg-[#FFF0EB] text-[#F75221]"
                          : "text-[#444444] hover:bg-[#F5F5F5]"
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 border-t border-[#EEEEEE] pt-2.5">
              <div className="mb-2.5 flex items-center justify-between gap-2 text-[10px]">
                <span className="text-[#999999]">
                  {draft.start ? dateLabel(draft.start) : "Start date"}
                </span>
                <span className="text-[#BBBBBB]">→</span>
                <span className="text-[#999999]">
                  {draft.end ? dateLabel(draft.end) : "End date"}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setDraft({ start: "", end: "" });
                    onChange({ start: "", end: "" });
                    setOpen(false);
                  }}
                  className="h-8 rounded-lg px-2.5 text-[12px] font-medium text-[#777777] hover:bg-[#F5F5F5]"
                >
                  Clear
                </button>

                <button
                  type="button"
                  disabled={!draft.start || !draft.end}
                  onClick={applyRange}
                  className="h-8 rounded-lg bg-[#F75221] px-3.5 text-[12px] font-semibold text-white transition hover:bg-[#E84618] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Apply range
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

/* -------------------------------------------------------
   CSV UPLOAD AND PREVIEW
------------------------------------------------------- */

function parseCsvLine(line: string) {
  const values: string[] = [];
  let current = "";
  let quoted = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      if (quoted && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        quoted = !quoted;
      }
    } else if (char === "," && !quoted) {
      values.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }

  values.push(current.trim());

  return values;
}


function ImportOrdersModal({
  onClose,
}: {
  onClose: () => void;
}) {
  const [fileName, setFileName] = useState("");
  const [headers, setHeaders] = useState<string[]>([]);
  const [preview, setPreview] = useState<string[][]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file?: File) {
    if (!file) return;

    setError("");
    setPreview([]);
    setHeaders([]);
    setFileName(file.name);

    if (!file.name.toLowerCase().endsWith(".csv")) {
      setError("Please upload a CSV file.");
      return;
    }

    setLoading(true);

    try {
      const content = await file.text();

      const lines = content
        .replace(/^\uFEFF/, "")
        .split(/\r?\n/)
        .filter((line) => line.trim().length > 0);

      if (lines.length < 2) {
        setError("The CSV file does not contain any order rows.");
        return;
      }

      const parsedHeaders = parseCsvLine(lines[0]).map((header) =>
        header
          .trim()
          .toLowerCase()
          .replace(/[\s-]+/g, "_")
      );

      if (
        !parsedHeaders.includes("customer_name") &&
        !parsedHeaders.includes("customer_email")
      ) {
        setError(
          "Your CSV must include a customer_name or customer_email column."
        );
        return;
      }

      const rows = lines
        .slice(1)
        .map(parseCsvLine)
        .filter((row) => row.some((value) => value.trim()));

      if (rows.length === 0) {
        setError("No valid order records were found in this CSV.");
        return;
      }

      setHeaders(parsedHeaders);
      setPreview(rows.slice(0, 5));
    } catch {
      setError("We couldn't read this CSV file. Please try another one.");
    } finally {
      setLoading(false);
    }
  }

  function handleDragOver(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(true);
  }

  function handleDragLeave(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();

    if (!event.currentTarget.contains(event.relatedTarget as Node)) {
      setIsDragging(false);
    }
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);

    const file = event.dataTransfer.files?.[0];

    if (!file) return;

    handleFile(file);
  }

  const orderNumberExists = headers.includes("order_number");

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-[600px] overflow-hidden rounded-2xl border border-[#EAEAEA] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#EEEEEE] px-5 py-4">
          <div>
            <h2 className="text-[16px] font-semibold text-[#222222]">
              Import orders
            </h2>

            <p className="mt-1 text-[12px] text-[#888888]">
              Upload a CSV file containing your order records.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#888888] hover:bg-[#F5F5F5]"
          >
            <X size={17} />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div
            onDragEnter={handleDragOver}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-5 py-9 text-center transition ${
              isDragging
                ? "border-[#F75221] bg-[#FFF0EB]"
                : "border-[#DCDCDC] bg-[#FCFCFC] hover:border-[#F75221] hover:bg-[#FFF9F6]"
            }`}
          >
            <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFF0EB] text-[#F75221]">
              <Upload size={19} />
            </span>

            <span className="text-[13px] font-semibold text-[#333333]">
              {isDragging
                ? "Drop your CSV file here"
                : "Drop your CSV file here or browse"}
            </span>

            <span className="mt-1 text-[12px] text-[#999999]">
              CSV files only
            </span>

            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(event) => {
                handleFile(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
          </div>

          {fileName && (
            <div className="flex items-center gap-3 rounded-lg border border-[#EEEEEE] p-3">
              <FileSpreadsheet
                size={20}
                className="shrink-0 text-[#F75221]"
              />

              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium text-[#333333]">
                  {fileName}
                </p>

                <p className="text-[12px] text-[#888888]">
                  {loading
                    ? "Reading file..."
                    : `${preview.length} preview rows`}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setFileName("");
                  setHeaders([]);
                  setPreview([]);
                  setError("");
                }}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#999999] hover:bg-[#F5F5F5] hover:text-[#333333]"
                aria-label="Remove selected file"
              >
                <X size={15} />
              </button>
            </div>
          )}

          {error && (
            <p className="rounded-lg bg-[#FDECEC] px-3 py-2.5 text-[12px] text-[#B02D3E]">
              {error}
            </p>
          )}

          {headers.length > 0 && (
            <>
              <div className="rounded-lg bg-[#F5F5F5] px-3 py-2.5">
                <p className="text-[12px] leading-5 text-[#666666]">
                  {orderNumberExists
                    ? "Order numbers found in your CSV will be preserved."
                    : "No order number column found. Order numbers will be generated automatically when the orders are imported."}
                </p>
              </div>

              <div className="overflow-hidden rounded-lg border border-[#EAEAEA]">
                <div className="border-b border-[#EEEEEE] px-3 py-2.5">
                  <p className="text-[12px] font-semibold text-[#333333]">
                    CSV preview
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[420px] text-left">
                    <thead className="bg-[#FAFAFA]">
                      <tr>
                        {headers.slice(0, 4).map((header, index) => (
                          <th
                            key={`${header}-${index}`}
                            className="whitespace-nowrap px-3 py-2 text-[12px] font-medium text-[#777777]"
                          >
                            {humanize(header)}
                          </th>
                        ))}
                      </tr>
                    </thead>

                    <tbody>
                      {preview.map((row, rowIndex) => (
                        <tr
                          key={rowIndex}
                          className="border-t border-[#F0F0F0]"
                        >
                          {headers.slice(0, 4).map((header, columnIndex) => (
                            <td
                              key={`${rowIndex}-${header}-${columnIndex}`}
                              className="max-w-[150px] truncate px-3 py-2 text-[12px] text-[#555555]"
                            >
                              {row[columnIndex] || "—"}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {preview.length > 0 && (
                  <div className="border-t border-[#EEEEEE] px-3 py-2">
                    <p className="text-[11px] text-[#999999]">
                      Showing {preview.length} of {preview.length} preview rows.
                    </p>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-[#EEEEEE] px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-[#E7E7E7] px-4 text-[13px] font-medium text-[#555555] hover:bg-[#F8F8F8]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}


/* -------------------------------------------------------
   MAIN ORDERS TABLE
------------------------------------------------------- */

export default function OrdersTable({
  orders,
  currency,
}: OrdersTableProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");

  const [dateRange, setDateRange] = useState<DateRange>({
    start: "",
    end: "",
  });

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showImport, setShowImport] = useState(false);
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesSearch =
        !query ||
        [
          order.order_number,
          order.customer_name,
          order.customer_email,
          order.customer_phone,
        ]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(query));

      const matchesStatus =
        statusFilter === "all" || order.status === statusFilter;

      const matchesPayment =
        paymentFilter === "all" ||
        (paymentFilter === "paid" && isPaid(order)) ||
        (paymentFilter === "unpaid" && !isPaid(order));

      const orderDate = order.created_at.slice(0, 10);

      const matchesStart =
        !dateRange.start || orderDate >= dateRange.start;

      const matchesEnd =
        !dateRange.end || orderDate <= dateRange.end;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesPayment &&
        matchesStart &&
        matchesEnd
      );
    });
  }, [orders, search, statusFilter, paymentFilter, dateRange]);

  const statusOptions = useMemo(
    () => [
      { label: "All statuses", value: "all" },
      { label: "Pending", value: "pending" },
      { label: "Processing", value: "processing" },
      { label: "Completed", value: "completed" },
      { label: "Cancelled", value: "cancelled" },
    ],
    []
  );

  const selectedOrders = filteredOrders.filter((order) =>
    selectedIds.includes(order.id)
  );

  const allVisibleSelected =
    filteredOrders.length > 0 &&
    filteredOrders.every((order) => selectedIds.includes(order.id));

  const totalCollected = orders.reduce(
    (sum, order) => sum + amount(order.amount_paid),
    0
  );

  const paidOrders = orders.filter(isPaid).length;
  const unpaidOrders = orders.length - paidOrders;

  const activeOrderIndex = filteredOrders.findIndex(
    (order) => order.id === activeOrderId
  );

  const activeOrder =
    activeOrderIndex >= 0 ? filteredOrders[activeOrderIndex] : null;

  function toggleOrder(id: string) {
    setSelectedIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  }

  function toggleAll() {
    if (allVisibleSelected) {
      const visibleIds = new Set(filteredOrders.map((order) => order.id));

      setSelectedIds((current) =>
        current.filter((id) => !visibleIds.has(id))
      );
    } else {
      setSelectedIds((current) =>
        Array.from(
          new Set([
            ...current,
            ...filteredOrders.map((order) => order.id),
          ])
        )
      );
    }
  }

  function clearFilters() {
    setSearch("");
    setStatusFilter("all");
    setPaymentFilter("all");
    setDateRange({ start: "", end: "" });
  }

  function openOrder(orderId: string) {
    setActiveOrderId(orderId);
  }

  function closeOrderDrawer() {
    setActiveOrderId(null);
  }

  function showPreviousOrder() {
    if (activeOrderIndex > 0) {
      setActiveOrderId(filteredOrders[activeOrderIndex - 1].id);
    }
  }

  function showNextOrder() {
    if (activeOrderIndex >= 0 && activeOrderIndex < filteredOrders.length - 1) {
      setActiveOrderId(filteredOrders[activeOrderIndex + 1].id);
    }
  }

  const hasFilters =
    search.length > 0 ||
    statusFilter !== "all" ||
    paymentFilter !== "all" ||
    Boolean(dateRange.start || dateRange.end);

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.5px] text-[#222222]">
            Orders
          </h1>

          <p className="mt-1 text-[13px] text-[#777777]">
            Manage and keep track of your store orders.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowImport(true)}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#E7E7E7] bg-white px-4 text-[13px] font-medium text-[#444444] transition hover:border-[#F75221] hover:text-[#F75221]"
          >
            <Upload size={15} />
            Import orders
          </button>

          <Link
            href="/dashboard/orders/new"
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-[#F75221] px-5 text-[13px] font-semibold text-white transition hover:bg-[#E84618]"
          >
            Create order
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Total orders"
          value={orders.length.toLocaleString("en-NG")}
        />

        <SummaryCard
          label="Amount collected"
          value={formatPrice(totalCollected, currency)}
        />

        <SummaryCard
          label="Paid orders"
          value={paidOrders.toLocaleString("en-NG")}
        />

        <SummaryCard
          label="Unpaid orders"
          value={unpaidOrders.toLocaleString("en-NG")}
        />
      </div>

      <div className="overflow-hidden rounded-xl border border-[#EAEAEA] bg-white">
        <div className="flex flex-col gap-3 border-b border-[#EEEEEE] p-4 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <h2 className="text-[15px] font-semibold text-[#222222]">
              All orders
            </h2>
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:flex sm:flex-row sm:flex-wrap sm:items-center">
            <div className="relative col-start-1 row-start-1 w-full min-w-0 sm:col-auto sm:row-auto sm:w-[220px]">
              <Search
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#999999]"
              />

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search orders"
                className="h-9 w-full rounded-lg border border-[#E7E7E7] bg-white pl-9 pr-3 text-[13px] text-[#333333] outline-none transition placeholder:text-[#A0A0A0] focus:border-[#F75221]"
              />

              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#999999] hover:text-[#333333]"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <div className="col-start-2 row-start-1 justify-self-end sm:col-auto sm:row-auto">
              <DateRangePicker
                range={dateRange}
                onChange={setDateRange}
              />
            </div>

            <div className="col-start-1 row-start-2 w-full min-w-0 sm:col-auto sm:row-auto sm:w-auto">
              <CustomDropdown
                value={statusFilter}
                onChange={setStatusFilter}
                options={statusOptions}
              />
            </div>

            <div className="col-start-2 row-start-2 w-full min-w-0 sm:col-auto sm:row-auto sm:w-auto">
              <CustomDropdown
                value={paymentFilter}
                onChange={setPaymentFilter}
                options={[
                  { label: "All payments", value: "all" },
                  { label: "Paid", value: "paid" },
                  { label: "Unpaid", value: "unpaid" },
                ]}
              />
            </div>
          </div>
        </div>

        {orders.length === 0 ? (
          <div className="flex min-h-[330px] flex-col items-center justify-center px-5 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#FFF0EB] text-[#F75221]">
              <ShoppingBag size={23} />
            </div>

            <h3 className="text-[15px] font-semibold text-[#222222]">
              No orders yet
            </h3>

            <p className="mt-2 max-w-[340px] text-[13px] leading-6 text-[#888888]">
              Orders placed by customers will appear here.
            </p>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="flex min-h-[280px] flex-col items-center justify-center px-5 text-center">
            <Search size={22} className="mb-3 text-[#999999]" />

            <h3 className="text-[14px] font-semibold text-[#333333]">
              No matching orders
            </h3>

            <p className="mt-1 text-[13px] text-[#888888]">
              Try changing your search or filters.
            </p>

            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 text-[13px] font-semibold text-[#F75221] hover:text-[#E84618]"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[950px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#EEEEEE] bg-[#FAFAFA]">
                    <th className="w-[48px] px-4 py-3">
                      <input
                        type="checkbox"
                        checked={allVisibleSelected}
                        onChange={toggleAll}
                        aria-label="Select all orders"
                        className="h-4 w-4 cursor-pointer accent-[#F75221]"
                      />
                    </th>

                    {[
                      "Order",
                      "Date",
                      "Customer",
                      "Items",
                      "Price",
                      "Payment",
                      "Status",
                    ].map((heading) => (
                      <th
                        key={heading}
                        className="whitespace-nowrap px-4 py-3 text-[12px] font-medium text-[#777777]"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {filteredOrders.map((order) => {
                    const selected = selectedIds.includes(order.id);

                    return (
                      <tr
                        key={order.id}
                        role="button"
                        tabIndex={0}
                        aria-label={`View order ${order.order_number || order.id}`}
                        onClick={() => openOrder(order.id)}
                        onKeyDown={(event) => {
                          if (
                            event.key === "Enter" ||
                            event.key === " "
                          ) {
                            event.preventDefault();
                            openOrder(order.id);
                          }
                        }}
                        className={`cursor-pointer border-b border-[#F0F0F0] last:border-0 transition hover:bg-[#FCFCFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#F75221] ${
                          selected ? "bg-[#FFF9F6]" : ""
                        }`}
                      >
                        <td
                          className="px-4 py-4"
                          onClick={(event) => event.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            checked={selected}
                            onChange={() => toggleOrder(order.id)}
                            aria-label={`Select order ${order.order_number}`}
                            className="h-4 w-4 cursor-pointer accent-[#F75221]"
                          />
                        </td>

                        <td className="px-4 py-4">
                          <p className="text-[13px] font-semibold text-[#292929]">
                            #{order.order_number || order.id.slice(0, 8)}
                          </p>

                          <p className="mt-1 text-[12px] text-[#999999]">
                            {humanize(order.source)}
                          </p>
                        </td>

                        <td className="whitespace-nowrap px-4 py-4">
                          <p className="text-[13px] text-[#444444]">
                            {formatDate(order.created_at)}
                          </p>
                        </td>

                        <td className="px-4 py-4">
                          <p className="max-w-[190px] truncate text-[13px] font-medium text-[#333333]">
                            {order.customer_name || "Customer"}
                          </p>

                          <p className="mt-1 max-w-[190px] truncate text-[12px] text-[#999999]">
                            {order.customer_email ||
                              order.customer_phone ||
                              "—"}
                          </p>
                        </td>

                        <td className="px-4 py-4 text-[13px] tabular-nums text-[#555555]">
                          {order.item_count}
                        </td>

                        <td className="whitespace-nowrap px-4 py-4">
                          <p className="text-[13px] font-semibold tabular-nums text-[#292929]">
                            {formatPrice(order.total_amount, currency)}
                          </p>
                        </td>

                        <td className="px-4 py-4">
                          {isPaid(order) ? (
                            <span className="inline-flex min-h-[26px] items-center rounded-md bg-[#E1FAED] px-2.5 py-1 text-[12px] font-medium text-[#218653]">
                              Paid
                            </span>
                          ) : (
                            <span className="inline-flex min-h-[26px] items-center rounded-md bg-[#FFF4E5] px-2.5 py-1 text-[12px] font-medium text-[#A15C00]">
                              Unpaid
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-4">
                          <StatusBadge value={order.status} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between border-t border-[#EEEEEE] px-4 py-3">
              <p className="text-[12px] text-[#888888]">
                Showing {filteredOrders.length} of {orders.length} orders
              </p>
            </div>
          </>
        )}
      </div>

      {selectedIds.length > 0 && (
         <div className="fixed bottom-6 left-1/2 z-40 flex w-max max-w-[calc(100vw-24px)] -translate-x-1/2 items-center justify-between gap-0 rounded-xl border border-[#333333] bg-[#1F1F1F] p-1 shadow-[0_8px_35px_rgba(0,0,0,0.3)] sm:gap-3 sm:pl-4 sm:pr-1">
  <span className="whitespace-nowrap px-2 text-[12px] font-medium text-white sm:text-[13px]">
    {selectedIds.length}
  </span>

  <span className="h-5 w-px bg-[#444444]" />

  <button
    type="button"
    disabled={selectedOrders.length === 0}
    onClick={() => {
      const firstSelected = selectedOrders[0];

      if (firstSelected) {
        openOrder(firstSelected.id);
      }
    }}
    className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-[12px] font-medium text-[#F75221] transition hover:bg-[#3A2923] disabled:cursor-not-allowed disabled:opacity-40 sm:gap-2 sm:px-3"
  >
    <Eye size={14} />
    View
  </button>

  <button
    type="button"
    onClick={() => exportOrders(selectedOrders, currency)}
    className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-[12px] font-medium text-[#D1D1D1] transition hover:bg-[#333333] sm:gap-2 sm:px-3"
  >
    <Download size={14} />
    Export
  </button>

  <button
    type="button"
    onClick={() => setSelectedIds([])}
    className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-[12px] font-medium text-[#A3A3A3] transition hover:bg-[#333333] sm:gap-2 sm:px-3"
  >
    <X size={14} />
  </button>
</div>
      )}

      {showImport && (
        <ImportOrdersModal onClose={() => setShowImport(false)} />
      )}

      {activeOrder && (
        <OrderDetailsDrawer
          order={activeOrder as OrderDetail}
          currency={currency}
          currentIndex={activeOrderIndex}
          totalOrders={filteredOrders.length}
          onClose={closeOrderDrawer}
          onPrevious={showPreviousOrder}
          onNext={showNextOrder}
        />
      )}
    </div>
  );
}
