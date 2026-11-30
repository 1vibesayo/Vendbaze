
"use client";

import { useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  MapPin,
  Pencil,
  Phone,
  Mail,
  X,
} from "lucide-react";

export type OrderDetailItem = {
  id?: string;
  product_name: string | null;
  product_image?: string | null;
  variant_name?: string | null;
  sku?: string | null;
  unit_price: number | string | null;
  quantity: number;
  line_total: number | string | null;
};

export type OrderDetail = {
  id: string;
  order_number: string;
  customer_name: string | null;
  customer_email: string | null;
  customer_phone: string | null;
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
  source: string | null;
  created_at: string;
  customer_note?: string | null;
  merchant_note?: string | null;
  items?: OrderDetailItem[] | null;
  item_count?: number;
};

type Props = {
  order: OrderDetail;
  currency: string;
  currentIndex: number;
  totalOrders: number;
  onClose: () => void;
  onPrevious: () => void;
  onNext: () => void;
};

function numberValue(value: number | string | null | undefined) {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

function price(
  value: number | string | null | undefined,
  currency: string
) {
  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
      maximumFractionDigits: 2,
    }).format(numberValue(value));
  } catch {
    return `${currency} ${numberValue(value).toLocaleString("en-NG")}`;
  }
}

function readable(value: string | null | undefined) {
  if (!value) return "Not provided";

  return value
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function dateTime(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function badgeTone(value: string | null | undefined) {
  const status = (value ?? "").toLowerCase();

  if (status === "completed") {
    return "bg-[#E1FAED] text-[#218653]";
  }

  if (status === "cancelled") {
    return "bg-[#FDECEC] text-[#B02D3E]";
  }

  if (status === "processing") {
    return "bg-[#FFF4E5] text-[#A15C00]";
  }

  return "bg-[#F1F2F3] text-[#555555]";
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-b border-[#EEEEEE] px-5 py-5">
      <h3 className="mb-4 text-[12px] font-semibold text-[#292929]">
        {title}
      </h3>
      {children}
    </section>
  );
}

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-1.5">
      <span className="text-[12px] text-[#888888]">{label}</span>
      <span className="text-right text-[12px] font-medium text-[#444444]">
        {value || "—"}
      </span>
    </div>
  );
}

export default function OrderDetailsDrawer({
  order,
  currency,
  currentIndex,
  totalOrders,
  onClose,
  onPrevious,
  onNext,
}: Props) {
  const router = useRouter();

  const canGoPrevious = currentIndex > 0;
  const canGoNext = currentIndex >= 0 && currentIndex < totalOrders - 1;

  const handlePrevious = useCallback(() => {
    if (canGoPrevious) onPrevious();
  }, [canGoPrevious, onPrevious]);

  const handleNext = useCallback(() => {
    if (canGoNext) onNext();
  }, [canGoNext, onNext]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
        return;
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        handlePrevious();
      }

      if (event.key === "ArrowRight") {
        event.preventDefault();
        handleNext();
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose, handlePrevious, handleNext]);

  const items = order.items ?? [];

  const deliveryAddress = [
    order.delivery_address,
    order.delivery_city,
    order.delivery_state,
    order.delivery_country,
  ]
    .filter(Boolean)
    .join(", ");

  const paymentStatus =
    (order.payment_status ?? "").toLowerCase() === "paid" ||
    (
      numberValue(order.total_amount) > 0 &&
      numberValue(order.amount_paid) >= numberValue(order.total_amount)
    );

  return (
    <div className="fixed inset-0 z-[120]">
      <button
        type="button"
        aria-label="Close order details"
        onClick={onClose}
        className="absolute inset-0 bg-black/35 transition-opacity"
      />

      <aside className="absolute right-0 top-0 flex h-full w-full max-w-[560px] flex-col border-l border-[#EAEAEA] bg-white shadow-2xl">
        <header className="flex shrink-0 items-center justify-between border-b border-[#EEEEEE] px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#EAEAEA] text-[#666666] transition hover:bg-[#F7F7F7]"
            >
              <X size={17} />
            </button>

            <div className="min-w-0">
              <h2 className="truncate text-[16px] font-semibold text-[#222222]">
                Order #{order.order_number}
              </h2>
              <p className="mt-0.5 text-[12px] text-[#888888]">
                {dateTime(order.created_at)}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={handlePrevious}
              disabled={!canGoPrevious}
              aria-label="Previous order"
              title="Previous order"
              className={`flex h-9 w-9 items-center justify-center rounded-lg border transition ${
                canGoPrevious
                  ? "border-[#E7E7E7] bg-white text-[#444444] hover:border-[#F75221] hover:bg-[#FFF0EB] hover:text-[#F75221]"
                  : "cursor-not-allowed border-[#EEEEEE] bg-[#FAFAFA] text-[#CCCCCC]"
              }`}
            >
              <ArrowLeft size={16} />
            </button>

            <button
              type="button"
              onClick={handleNext}
              disabled={!canGoNext}
              aria-label="Next order"
              title="Next order"
              className={`flex h-9 w-9 items-center justify-center rounded-lg border transition ${
                canGoNext
                  ? "border-[#E7E7E7] bg-white text-[#444444] hover:border-[#F75221] hover:bg-[#FFF0EB] hover:text-[#F75221]"
                  : "cursor-not-allowed border-[#EEEEEE] bg-[#FAFAFA] text-[#CCCCCC]"
              }`}
            >
              <ArrowRight size={16} />
            </button>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEEEEE] px-5 py-4">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex min-h-[26px] items-center rounded-md px-2.5 py-1 text-[12px] font-medium ${badgeTone(
                  order.status
                )}`}
              >
                {readable(order.status)}
              </span>

              <span
                className={`inline-flex min-h-[26px] items-center rounded-md px-2.5 py-1 text-[12px] font-medium ${
                  paymentStatus
                    ? "bg-[#E1FAED] text-[#218653]"
                    : "bg-[#FFF4E5] text-[#A15C00]"
                }`}
              >
                {paymentStatus ? "Paid" : "Unpaid"}
              </span>
            </div>

            <button
              type="button"
              onClick={() =>
                router.push(`/dashboard/orders/${order.id}/edit`)
              }
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#F75221] px-4 text-[12px] font-semibold text-white transition hover:bg-[#E84618]"
            >
              <Pencil size={13} />
              Edit order
            </button>
          </div>

          <Section title="Customer">
            <p className="text-[14px] font-semibold text-[#292929]">
              {order.customer_name || "Customer"}
            </p>

            <div className="mt-3 space-y-3">
              {order.customer_email && (
                <a
                  href={`mailto:${order.customer_email}`}
                  className="flex items-center gap-2.5 text-[12px] text-[#666666] hover:text-[#F75221]"
                >
                  <Mail size={14} />
                  {order.customer_email}
                </a>
              )}

              {order.customer_phone && (
                <a
                  href={`tel:${order.customer_phone}`}
                  className="flex items-center gap-2.5 text-[12px] text-[#666666] hover:text-[#F75221]"
                >
                  <Phone size={14} />
                  {order.customer_phone}
                </a>
              )}

              {!order.customer_email && !order.customer_phone && (
                <p className="text-[12px] text-[#999999]">
                  No contact details provided.
                </p>
              )}
            </div>
          </Section>

          <Section title={`Items (${items.length || order.item_count || 0})`}>
            {items.length > 0 ? (
              <div className="space-y-4">
                {items.map((item, index) => (
                  <div
                    key={item.id ?? `${item.product_name}-${index}`}
                    className="flex items-start gap-3"
                  >
                    <div className="flex h-[58px] w-[58px] shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#EEEEEE] bg-[#F8F8F8]">
                      {item.product_image ? (
                        <img
                          src={item.product_image}
                          alt={item.product_name || "Product"}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="text-[12px] text-[#AAAAAA]">
                          No image
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-[12px] font-medium text-[#333333]">
                        {item.product_name || "Product"}
                      </p>

                      {item.variant_name && (
                        <p className="mt-1 text-[12px] text-[#888888]">
                          {item.variant_name}
                        </p>
                      )}

                      {item.sku && (
                        <p className="mt-1 text-[12px] text-[#999999]">
                          SKU: {item.sku}
                        </p>
                      )}

                      <p className="mt-2 text-[12px] text-[#777777]">
                        {price(item.unit_price, currency)} × {item.quantity}
                      </p>
                    </div>

                    <p className="shrink-0 text-[12px] font-semibold tabular-nums text-[#292929]">
                      {price(item.line_total, currency)}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[12px] text-[#999999]">
                Item details are not available for this order.
              </p>
            )}
          </Section>

          <Section title="Payment summary">
            <DetailRow
              label="Subtotal"
              value={price(order.subtotal, currency)}
            />
            <DetailRow
              label="Delivery fee"
              value={price(order.delivery_fee, currency)}
            />
            <DetailRow
              label="Discount"
              value={price(order.discount_amount, currency)}
            />

            <div className="my-3 border-t border-dashed border-[#E5E5E5]" />

            <div className="flex items-center justify-between gap-4">
              <span className="text-[12px] font-semibold text-[#333333]">
                Total
              </span>
              <span className="text-[17px] font-semibold tabular-nums text-[#222222]">
                {price(order.total_amount, currency)}
              </span>
            </div>

            <div className="mt-3 rounded-lg bg-[#FAFAFA] p-3">
              <DetailRow
                label="Amount paid"
                value={price(order.amount_paid, currency)}
              />
              <DetailRow
                label="Payment status"
                value={readable(order.payment_status)}
              />
              <DetailRow
                label="Payment method"
                value={readable(order.payment_method)}
              />
            </div>
          </Section>

          <Section title="Delivery">
            <div className="space-y-3">
              <DetailRow
                label="Delivery method"
                value={readable(order.delivery_method)}
              />

              {deliveryAddress ? (
                <div className="flex items-start gap-2.5 pt-1">
                  <MapPin
                    size={15}
                    className="mt-0.5 shrink-0 text-[#999999]"
                  />
                  <p className="text-[12px] leading-5 text-[#555555]">
                    {deliveryAddress}
                  </p>
                </div>
              ) : (
                <p className="text-[12px] text-[#999999]">
                  No delivery address provided.
                </p>
              )}
            </div>
          </Section>

          <Section title="Additional information">
            <DetailRow label="Order source" value={readable(order.source)} />

            {order.customer_note && (
              <div className="mt-3">
                <p className="mb-1 text-[12px] text-[#999999]">
                  Customer note
                </p>
                <p className="rounded-lg bg-[#FAFAFA] p-3 text-[12px] leading-5 text-[#555555]">
                  {order.customer_note}
                </p>
              </div>
            )}

            {order.merchant_note && (
              <div className="mt-3">
                <p className="mb-1 text-[12px] text-[#999999]">
                  Merchant note
                </p>
                <p className="rounded-lg bg-[#FAFAFA] p-3 text-[12px] leading-5 text-[#555555]">
                  {order.merchant_note}
                </p>
              </div>
            )}

            {!order.customer_note && !order.merchant_note && (
              <p className="text-[12px] text-[#999999]">
                No additional notes.
              </p>
            )}
          </Section>
        </div>

        <footer className="flex shrink-0 items-center justify-between border-t border-[#EEEEEE] bg-white px-5 py-3">
          <p className="text-[12px] text-[#999999]">
            {currentIndex >= 0 && totalOrders > 0
              ? `Order ${currentIndex + 1} of ${totalOrders}`
              : "Order details"}
          </p>

          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-[#E7E7E7] px-4 text-[12px] font-medium text-[#555555] transition hover:bg-[#F7F7F7]"
          >
            Close
          </button>
        </footer>
      </aside>
    </div>
  );
}
