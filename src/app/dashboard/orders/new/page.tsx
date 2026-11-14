import { redirect } from "next/navigation";
import { createClient } from "../../../../supabase/server";
import CreateOrderForm from "./create-order-form";

export const dynamic = "force-dynamic";

export default async function NewOrderPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("selected_store_id")
    .eq("id", user.id)
    .single();

  if (profileError || !profile?.selected_store_id) {
    redirect("/dashboard/orders");
  }

  const { data: store, error: storeError } = await supabase
    .from("stores")
    .select("id, merchant_id, currency")
    .eq("id", profile.selected_store_id)
    .eq("merchant_id", user.id)
    .single();

  if (storeError || !store) {
    redirect("/dashboard/orders");
  }

  const { data: products, error: productsError } = await supabase
    .from("products")
    .select(`
      id,
      name,
      product_type,
      price,
      sale_price,
      sale_start_date,
      sale_end_date,
      sku,
      stock_quantity,
      track_inventory,
      allow_backorders,
      image_urls,
      status,
      minimum_order,
      maximum_order
    `)
    .eq("store_id", store.id)
    .order("name", { ascending: true });

  if (productsError) {
    console.error("Load order products:", productsError);
  }

  const productIds = (products || []).map((product) => product.id);

  let variants: {
    id: string;
    product_id: string;
    name: string;
    sku: string | null;
    price: number;
    sale_price: number | null;
    stock_quantity: number | null;
    track_inventory: boolean;
    options: Record<string, unknown>;
  }[] = [];

  if (productIds.length) {
    const { data: variantData, error: variantsError } = await supabase
      .from("product_variants")
      .select(`
        id,
        product_id,
        name,
        sku,
        price,
        sale_price,
        stock_quantity,
        track_inventory,
        options
      `)
      .eq("store_id", store.id)
      .in("product_id", productIds)
      .order("sort_order", { ascending: true });

    if (variantsError) {
      console.error("Load order variants:", variantsError);
    } else {
      variants = (variantData || []).map((variant) => ({
        ...variant,
        price: Number(variant.price),
        sale_price:
          variant.sale_price === null ? null : Number(variant.sale_price),
      }));
    }
  }

  const productsWithVariants = (products || []).map((product) => ({
    ...product,
    price: Number(product.price),
    sale_price:
      product.sale_price === null ? null : Number(product.sale_price),
    variants: variants.filter((variant) => variant.product_id === product.id),
  }));

  return (
    <CreateOrderForm
      products={productsWithVariants}
      currency={store.currency || "NGN"}
    />
  );
}