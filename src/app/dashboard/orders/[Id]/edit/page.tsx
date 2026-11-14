
import { redirect, notFound } from "next/navigation";
import { createClient } from "../../../../../supabase/server";
import CreateOrderForm from "../../new/create-order-form";

type EditOrderPageProps = {
  params: Promise<{
    Id: string;
  }>;
};

export default async function EditOrderPage({
  params,
}: EditOrderPageProps) {
  const { Id } = await params;
  const supabase = await createClient();

  // Authenticate merchant
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Get merchant's selected store
  const { data: profile } = await supabase
    .from("profiles")
    .select("selected_store_id")
    .eq("id", user.id)
    .single();

  if (!profile?.selected_store_id) {
    redirect("/dashboard");
  }

  const storeId = profile.selected_store_id;

  // Verify store ownership
  const { data: store } = await supabase
    .from("stores")
    .select("id, currency")
    .eq("id", storeId)
    .eq("merchant_id", user.id)
    .single();

  if (!store) {
    notFound();
  }

  // Fetch order
  const { data: order, error: orderError } = await supabase
    .from("orders")
    .select("*")
    .eq("id", Id)
    .eq("store_id", storeId)
    .eq("merchant_id", user.id)
    .single();

  if (orderError || !order) {
    notFound();
  }

  // Fetch order items
  const { data: orderItems, error: itemsError } = await supabase
    .from("order_items")
    .select("product_id, variant_id, quantity")
    .eq("order_id", order.id);

  if (itemsError) {
    throw new Error("Unable to load order items.");
  }

  // Fetch store products
  const { data: products, error: productsError } = await supabase
    .from("products")
    .select("*")
    .eq("store_id", storeId)
    .order("created_at", { ascending: false });

  if (productsError) {
    throw new Error("Unable to load products.");
  }

  const productIds = (products || []).map((product) => product.id);

  // Fetch variants for store products
  let variants: any[] = [];

  if (productIds.length > 0) {
    const { data: variantData, error: variantsError } = await supabase
      .from("product_variants")
      .select("*")
      .in("product_id", productIds);

    if (variantsError) {
      throw new Error("Unable to load product variants.");
    }

    variants = variantData || [];
  }

  // Attach variants to products
  const productsWithVariants = (products || []).map((product) => ({
    ...product,
    image_urls: product.image_urls || [],
    variants: variants.filter(
      (variant) => variant.product_id === product.id
    ),
  }));

  // Prepare existing order for the form
  const initialOrder = {
    id: order.id,
    order_number: order.order_number,
    customer_name: order.customer_name,
    customer_email: order.customer_email,
    customer_phone: order.customer_phone,
    delivery_method: order.delivery_method,
    delivery_address: order.delivery_address,
    delivery_city: order.delivery_city,
    delivery_state: order.delivery_state,
    delivery_postal_code: order.delivery_postal_code,
    delivery_country: order.delivery_country,
    delivery_fee: order.delivery_fee,
    discount_amount: order.discount_amount,
    payment_status: order.payment_status,
    payment_method: order.payment_method,
    customer_note: order.customer_note,
    merchant_note: order.merchant_note,
    items: (orderItems || []).map((item) => ({
      product_id: item.product_id,
      variant_id: item.variant_id,
      quantity: item.quantity,
    })),
  };

  return (
    <CreateOrderForm
      products={productsWithVariants as any}
      currency={store.currency || "NGN"}
      initialOrder={initialOrder as any}
    />
  );
}
