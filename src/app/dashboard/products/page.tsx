
import { redirect } from "next/navigation";
import { createClient } from "../../../supabase/server";
import ProductsTable, { type ProductRow, type ProductCategory } from "./products-table";

export default async function ProductsPage() {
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
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#fff0eb] text-[#F75221]">
          <span className="text-[24px]">□</span>
        </div>
        <h2 className="text-[18px] font-semibold text-[#222222]">
          No store selected
        </h2>
        <p className="mt-2 max-w-[360px] text-[13px] leading-6 text-[#777777]">
          Select a store before managing its products.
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

  const [
    { data: products, error: productsError },
    { data: categories },
  ] = await Promise.all([
    supabase
      .from("products")
      .select(
        "id, name, product_type, price, sale_price, status, stock_quantity, track_inventory, image_urls, created_at, category_id, tags"
      )
      .eq("store_id", store.id)
      .eq("merchant_id", user.id)
      .order("created_at", { ascending: false }),

    supabase
      .from("product_categories")
      .select("id, name")
      .eq("store_id", store.id)
      .order("name", { ascending: true }),
  ]);

  if (productsError) {
    console.error("Products loading failed:", productsError.message);
  }

  const productList = (products ?? []) as ProductRow[];
  const categoryList = (categories ?? []) as ProductCategory[];

  return (
    <ProductsTable
      products={productList}
      categories={categoryList}
      currency={store.currency || "NGN"}
    />
  );
}
