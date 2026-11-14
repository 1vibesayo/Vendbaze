import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  CreditCard,
  MapPin,
  Pencil,
  UserRound,
} from "lucide-react";
import { createClient } from "../../../../supabase/server";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ id: string }>;
};

function money(value: number | string | null | undefined, currency: string) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: currency || "NGN",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
}

function date(value: string | null | undefined) {
  if (!value) return "—";

  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-[#F0EEEC] py-3 last:border-0">
      <span className="text-[13px] text-[#77716D]">{label}</span>
      <span className="max-w-[65%] text-right text-[13px] font-medium text-[#292522]">
        {value || "—"}
      </span>
    </div>
  );
}

export default async function OrderDetailsPage({ params }: PageProps) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("selected_store_id")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile?.selected_store_id) redirect("/dashboard/orders");

  const { data: order, error: orderError } = await supabase
    .from("orders")
    .select("*")
    .eq("id", id)
    .eq("store_id", profile.selected_store_id)
    .eq("merchant_id", user.id)
    .maybeSingle();

  if (orderError || !order) notFound();

  const { data: items, error: itemsError } = await supabase
    .from("order_items")
    .select("*")
    .eq("order_id", id);

  if (itemsError) {
    console.error("Order items query error:", itemsError);
  }

  const currency = order.currency || "NGN";
  const orderItems = items || [];
  const paymentStatus = String(order.payment_status || "pending").toLowerCase();
  const orderStatus = String(order.status || "pending").toLowerCase();

  return (
    <div className="mx-auto w-full max-w-[1100px] space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
        
          <h1 className="text-[22px] font-semibold tracking-[-0.5px] text-[#25211F]">
            {order.order_number || "Order details"}
          </h1>

          <p className="mt-1 text-[13px] text-[#88817C]">
            Created {date(order.created_at)}
          </p>
        </div>

        <Link
          href={`/dashboard/orders/${id}/edit`}
          className="inline-flex h-9 items-center gap-2 rounded-[7px] bg-[#F75221] px-5 text-[13px] font-semibold text-white transition hover:bg-[#E84618]"
        >
          <Pencil size={14} />
          Edit order
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#ECE8E5] bg-white p-5">
          <p className="text-[12px] text-[#89827D]">Order amount</p>
          <p className="mt-2 text-[22px] font-semibold text-[#292522]">
            {money(order.total_amount, currency)}
          </p>
        </div>

        <div className="rounded-xl border border-[#ECE8E5] bg-white p-5">
          <p className="text-[12px] text-[#89827D]">Payment</p>
          <div className="mt-2 flex items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-1 text-[12px] font-medium capitalize ${
                paymentStatus === "paid"
                  ? "bg-[#E7F8EE] text-[#16834A]"
                  : "bg-[#FFF4E5] text-[#A65B0A]"
              }`}
            >
              {paymentStatus}
            </span>
          </div>
          <p className="mt-2 text-[12px] text-[#89827D]">
            {order.payment_method || "No payment method"}
          </p>
        </div>

        <div className="rounded-xl border border-[#ECE8E5] bg-white p-5">
          <p className="text-[12px] text-[#89827D]">Order status</p>
          <p className="mt-2 text-[16px] font-semibold capitalize text-[#292522]">
            {orderStatus.replaceAll("_", " ")}
          </p>
          <p className="mt-2 text-[12px] text-[#89827D]">
            Last updated {date(order.updated_at)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-5">
          <section className="overflow-hidden rounded-xl border border-[#ECE8E5] bg-white">
            <div className="border-b border-[#F0EEEC] px-5 py-4">
              <h2 className="text-[14px] font-semibold text-[#292522]">
                Order items ({orderItems.length})
              </h2>
            </div>

            {orderItems.length === 0 ? (
              <p className="p-5 text-[13px] text-[#88817C]">
                No items were found for this order.
              </p>
            ) : (
              <div className="divide-y divide-[#F0EEEC]">
                {orderItems.map((item: any) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-4 px-5 py-4"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      {item.product_image ? (
                        <img
                          src={item.product_image}
                          alt={item.product_name || "Product"}
                          className="h-12 w-12 shrink-0 rounded-lg border border-[#F0EEEC] object-cover"
                        />
                      ) : (
                        <div className="h-12 w-12 shrink-0 rounded-lg bg-[#F7F5F3]" />
                      )}

                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium text-[#292522]">
                          {item.product_name || "Product"}
                        </p>
                        {item.variant_name && (
                          <p className="mt-1 text-[12px] text-[#88817C]">
                            {item.variant_name}
                          </p>
                        )}
                        <p className="mt-1 text-[12px] text-[#88817C]">
                          Qty: {item.quantity}
                        </p>
                      </div>
                    </div>

                    <p className="shrink-0 text-[13px] font-semibold text-[#292522]">
                      {money(
                        item.line_total ??
                          Number(item.unit_price || 0) *
                            Number(item.quantity || 0),
                        currency
                      )}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="border-t border-[#F0EEEC] bg-[#FCFBFA] px-5 py-4">
              <div className="ml-auto max-w-[300px] space-y-3">
                <DetailRow
                  label="Subtotal"
                  value={money(order.subtotal, currency)}
                />
                <DetailRow
                  label="Delivery fee"
                  value={money(order.delivery_fee, currency)}
                />
                <DetailRow
                  label="Discount"
                  value={money(order.discount_amount, currency)}
                />
                <div className="flex items-center justify-between gap-4 pt-2">
                  <span className="text-[13px] font-semibold text-[#292522]">
                    Total
                  </span>
                  <span className="text-[17px] font-bold text-[#292522]">
                    {money(order.total_amount, currency)}
                  </span>
                </div>
                <DetailRow
                  label="Amount paid"
                  value={money(order.amount_paid, currency)}
                />
              </div>
            </div>
          </section>

          {(order.customer_note || order.merchant_note) && (
            <section className="rounded-xl border border-[#ECE8E5] bg-white p-5">
              <h2 className="mb-4 text-[14px] font-semibold text-[#292522]">
                Order notes
              </h2>

              {order.customer_note && (
                <div className="mb-4">
                  <p className="mb-1 text-[12px] font-medium text-[#77716D]">
                    Customer note
                  </p>
                  <p className="whitespace-pre-wrap text-[13px] text-[#292522]">
                    {order.customer_note}
                  </p>
                </div>
              )}

              {order.merchant_note && (
                <div>
                  <p className="mb-1 text-[12px] font-medium text-[#77716D]">
                    Merchant note
                  </p>
                  <p className="whitespace-pre-wrap text-[13px] text-[#292522]">
                    {order.merchant_note}
                  </p>
                </div>
              )}
            </section>
          )}
        </div>

        <div className="space-y-5">
          <section className="rounded-xl border border-[#ECE8E5] bg-white p-5">
            <div className="mb-4 flex items-center gap-2">
              <UserRound size={16} className="text-[#F75221]" />
              <h2 className="text-[14px] font-semibold text-[#292522]">
                Customer
              </h2>
            </div>

            <DetailRow label="Name" value={order.customer_name} />
            <DetailRow label="Email" value={order.customer_email} />
            <DetailRow label="Phone" value={order.customer_phone} />
          </section>

          <section className="rounded-xl border border-[#ECE8E5] bg-white p-5">
            <div className="mb-4 flex items-center gap-2">
              <MapPin size={16} className="text-[#F75221]" />
              <h2 className="text-[14px] font-semibold text-[#292522]">
                Delivery
              </h2>
            </div>

            <DetailRow
              label="Method"
              value={order.delivery_method}
            />
            <DetailRow
              label="Address"
              value={order.delivery_address}
            />
            <DetailRow label="City" value={order.delivery_city} />
            <DetailRow label="State" value={order.delivery_state} />
            <DetailRow
              label="Country"
              value={order.delivery_country}
            />
          </section>

          <section className="rounded-xl border border-[#ECE8E5] bg-white p-5">
            <div className="mb-4 flex items-center gap-2">
              <CreditCard size={16} className="text-[#F75221]" />
              <h2 className="text-[14px] font-semibold text-[#292522]">
                Payment information
              </h2>
            </div>

            <DetailRow
              label="Payment status"
              value={
                <span className="capitalize">
                  {paymentStatus}
                </span>
              }
            />
            <DetailRow
              label="Payment method"
              value={order.payment_method}
            />
            <DetailRow
              label="Amount paid"
              value={money(order.amount_paid, currency)}
            />
          </section>

          <section className="rounded-xl border border-[#ECE8E5] bg-white p-5">
            <div className="mb-4 flex items-center gap-2">
              <CalendarDays size={16} className="text-[#F75221]" />
              <h2 className="text-[14px] font-semibold text-[#292522]">
                Timeline
              </h2>
            </div>

            <DetailRow label="Created" value={date(order.created_at)} />
            <DetailRow label="Updated" value={date(order.updated_at)} />
          </section>
        </div>
      </div>
    </div>
  );
}