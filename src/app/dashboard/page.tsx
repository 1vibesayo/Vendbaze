
import { redirect } from "next/navigation";
import { createClient } from "../../supabase/server";
import { createClient as createSupabaseAdminClient } from "@supabase/supabase-js";
import DashboardClient from "./dashboard-client";

export default async function DashboardPage() {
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
    return <DashboardClient />;
  }

  let dataClient: any = supabase;
  let { data: store, error: storeError } = await supabase
    .from("stores")
    .select("id, name, slug, currency")
    .eq("id", storeId)
    .eq("merchant_id", user.id)
    .maybeSingle();

  if (storeError || !store) {
    const adminUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const adminKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!adminUrl || !adminKey) redirect("/dashboard");
    const admin = createSupabaseAdminClient(adminUrl, adminKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: membership } = await admin
      .from("store_members")
      .select("store_id,role,status")
      .eq("user_id", user.id)
      .eq("status", "active")
      .eq("store_id", storeId)
      .maybeSingle();
    if (!membership) redirect("/dashboard");
    const staffStoreResult = await admin
      .from("stores")
      .select("id, name, slug, currency")
      .eq("id", membership.store_id)
      .maybeSingle();
    if (staffStoreResult.error || !staffStoreResult.data) redirect("/dashboard");
    store = staffStoreResult.data;
    dataClient = admin;
  }

  if (!store) redirect("/dashboard");

  const [
    { data: orders, error: ordersError },
    { count: productCount, error: productCountError },
    { data: products, error: productsError },
  ] = await Promise.all([
    dataClient
      .from("orders")
      .select(
        `
          id,
          order_number,
          customer_name,
          customer_email,
          customer_phone,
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
          source,
          customer_note,
          merchant_note,
          created_at
        `
      )
      .eq("store_id", store.id)
      .order("created_at", { ascending: false })
      .limit(1000),

    dataClient
      .from("products")
      .select("id", { count: "exact", head: true })
      .eq("store_id", store.id),

    dataClient
      .from("products")
      .select("id, name, image_urls")
      .eq("store_id", store.id),
  ]);

  if (ordersError) {
    console.error("Dashboard orders loading failed:", ordersError.message);
  }

  if (productCountError) {
    console.error(
      "Dashboard product count loading failed:",
      productCountError.message
    );
  }

  if (productsError) {
    console.error("Dashboard products loading failed:", productsError.message);
  }

  const orderList = orders ?? [];
  const orderIds = orderList.map((order) => order.id);

  let orderItems: {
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
  }[] = [];

  if (orderIds.length > 0) {
    const { data: items, error: itemsError } = await supabase
      .from("order_items")
      .select(
        `
          id,
          order_id,
          product_id,
          product_name,
          product_image,
          variant_name,
          sku,
          unit_price,
          quantity,
          line_total
        `
      )
      .eq("store_id", store.id)
      .in("order_id", orderIds);

    if (itemsError) {
      console.error(
        "Dashboard order items loading failed:",
        itemsError.message
      );
    } else {
      orderItems = (items ?? []) as typeof orderItems;
    }
  }

  const itemsByOrder = new Map<string, typeof orderItems>();

  orderItems.forEach((item) => {
    const existing = itemsByOrder.get(item.order_id) ?? [];
    existing.push(item);
    itemsByOrder.set(item.order_id, existing);
  });

  const merchantName =
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    user.email?.split("@")[0] ||
    "there";

  const data = {
    merchantName,
    storeUrl: `${store.slug}.vendbaze.com`,
    currency: store.currency || "NGN",
    products: productCount ?? 0,

    orders: orderList.map((order) => {
      const items = itemsByOrder.get(order.id) ?? [];

      return {
        id: order.id,
        orderNumber: order.order_number,
        customer: order.customer_name || "Guest",
        status: order.status || "Pending",
        paymentStatus: order.payment_status || "unpaid",
        amountPaid: Number(order.amount_paid ?? 0),
        totalAmount: Number(order.total_amount ?? 0),
        date: order.created_at,

        detail: {
          id: order.id,
          order_number: String(order.order_number || order.id.slice(0, 8)),
          customer_name: order.customer_name,
          customer_email: order.customer_email,
          customer_phone: order.customer_phone,
          status: order.status,
          payment_status: order.payment_status,
          payment_method: order.payment_method,
          amount_paid: order.amount_paid,
          currency: order.currency || store.currency || "NGN",
          delivery_method: order.delivery_method,
          delivery_address: order.delivery_address,
          delivery_city: order.delivery_city,
          delivery_state: order.delivery_state,
          delivery_country: order.delivery_country,
          delivery_fee: order.delivery_fee,
          subtotal: order.subtotal,
          discount_amount: order.discount_amount,
          total_amount: order.total_amount,
          source: order.source,
          created_at: order.created_at,
          customer_note: order.customer_note,
          merchant_note: order.merchant_note,
          items,
          item_count: items.length,
        },
      };
    }),

    orderItems,

    productsList: (products ?? []).map((product) => ({
      id: product.id,
      name: product.name,
      image: product.image_urls?.[0] ?? null,
    })),
  };

  return <DashboardClient data={data} />;
}
