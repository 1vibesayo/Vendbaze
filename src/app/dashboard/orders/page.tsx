
import { redirect } from "next/navigation";
import { createClient } from "../../../supabase/server";
import OrdersTable, { type OrderRow } from "./orders-table";

type OrderItemRow = {
  id: string;
  order_id: string;
  product_id: string | null;
  variant_id: string | null;
  product_name: string;
  product_image: string | null;
  variant_name: string | null;
  sku: string | null;
  unit_price: number | string;
  quantity: number;
  line_total: number | string | null;
};

export default async function OrdersPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("selected_store_id")
    .eq("id", user.id)
    .single();

  const storeId = profile?.selected_store_id;

  if (!storeId) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#FFF0EB] text-[#F75221]">
          <span className="text-[24px]">□</span>
        </div>

        <h2 className="text-[18px] font-semibold text-[#222222]">
          No store selected
        </h2>

        <p className="mt-2 max-w-[360px] text-[13px] leading-6 text-[#777777]">
          Select a store before managing its orders.
        </p>
      </div>
    );
  }

  const { data: store, error: storeError } = await supabase
    .from("stores")
    .select("id, currency")
    .eq("id", storeId)
    .eq("merchant_id", user.id)
    .single();

  if (storeError || !store) redirect("/dashboard");

  const { data: orders, error: ordersError } = await supabase
    .from("orders")
    .select(`
      id,
      store_id,
      merchant_id,
      order_number,
      customer_name,
      customer_email,
      customer_phone,
      customer_note,
      merchant_note,
      source,
      status,
      payment_status,
      payment_method,
      amount_paid,
      currency,
      delivery_method,
      delivery_address,
      delivery_city,
      delivery_state,
      delivery_country,
      delivery_fee,
      subtotal,
      discount_amount,
      total_amount,
      created_at,
      updated_at
    `)
    .eq("store_id", store.id)
    .eq("merchant_id", user.id)
    .order("created_at", { ascending: false });

  if (ordersError) {
    console.error("Orders loading failed:", ordersError.message);
  }

  const orderList = (orders ?? []) as OrderRow[];
  const orderIds = orderList.map((order) => order.id);

  let orderItems: OrderItemRow[] = [];

  if (orderIds.length > 0) {
    const { data: items, error: itemsError } = await supabase
      .from("order_items")
      .select(`
        id,
        order_id,
        product_id,
        variant_id,
        product_name,
        product_image,
        variant_name,
        sku,
        unit_price,
        quantity,
        line_total
      `)
      .eq("store_id", store.id)
      .in("order_id", orderIds)
      .order("created_at", { ascending: true });

    if (itemsError) {
      console.error("Order items loading failed:", itemsError.message);
    } else {
      orderItems = (items ?? []) as OrderItemRow[];
    }
  }

  const itemsByOrder: Record<string, OrderItemRow[]> = {};

  for (const item of orderItems) {
    if (!itemsByOrder[item.order_id]) {
      itemsByOrder[item.order_id] = [];
    }

    itemsByOrder[item.order_id].push(item);
  }

  const ordersWithItems = orderList.map((order) => {
    const items = itemsByOrder[order.id] ?? [];

    return {
      ...order,
      customer_note: order.customer_note ?? null,
      merchant_note: order.merchant_note ?? null,
      items,
      item_count: items.reduce(
        (total, item) => total + Math.max(0, Number(item.quantity || 0)),
        0
      ),
    };
  });

  return (
    <OrdersTable
      orders={ordersWithItems}
      currency={store.currency || "NGN"}
    />
  );
}
