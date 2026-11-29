import { redirect } from "next/navigation";
import { createClient } from "../../../supabase/server";
import DiscountsClient, { type DiscountRecord, type PriceAdjustmentRecord, type DiscountProduct, type PriceAdjustmentItem } from "./discounts-client";

export default async function DiscountsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("selected_store_id").eq("id", user.id).maybeSingle();
  if (!profile?.selected_store_id) {
    return <div className="flex min-h-[420px] flex-col items-center justify-center text-center"><h2 className="text-[18px] font-semibold text-[#222]">No store selected</h2><p className="mt-2 text-[13px] text-[#777]">Select a store before managing discounts.</p></div>;
  }
  const { data: store } = await supabase.from("stores").select("id,currency").eq("id", profile.selected_store_id).eq("merchant_id", user.id).maybeSingle();
  if (!store) redirect("/dashboard");
  const [codesResult, adjustmentsResult, productsResult] = await Promise.all([
    supabase.from("discount_codes").select("id,name,code,discount_type,discount_value,applies_to,product_ids,usage_limit,usage_count,starts_at,ends_at,status,created_at").eq("store_id", store.id).eq("merchant_id", user.id).order("created_at", { ascending: false }),
    supabase.from("price_adjustments").select("id,name,adjustment_direction,adjustment_type,adjustment_value,status,affected_count,applied_at,reverted_at,created_at").eq("store_id", store.id).eq("merchant_id", user.id).order("created_at", { ascending: false }),
    supabase.from("products").select("id,name,price,sale_price,status").eq("store_id", store.id).eq("merchant_id", user.id).order("name"),
  ]);
  if (codesResult.error) console.error("Discount codes loading failed:", codesResult.error.message);
  if (adjustmentsResult.error) console.error("Price adjustments loading failed:", adjustmentsResult.error.message);
  if (productsResult.error) console.error("Discount products loading failed:", productsResult.error.message);
  const productRows = (productsResult.data ?? []) as DiscountProduct[];
  let variants: { id: string; product_id: string; name: string; price: number | string | null; sale_price: number | string | null }[] = [];
  if (productRows.length) {
    const result = await supabase.from("product_variants").select("id,product_id,name,price,sale_price").eq("store_id", store.id).in("product_id", productRows.map((p) => p.id));
    if (result.error) console.error("Discount variants loading failed:", result.error.message);
    variants = (result.data ?? []) as typeof variants;
  }
  const adjustmentRows = (adjustmentsResult.data ?? []) as PriceAdjustmentRecord[];
  let adjustmentItems: PriceAdjustmentItem[] = [];
  if (adjustmentRows.length) {
    const itemsResult = await supabase.from("price_adjustment_items").select("id,adjustment_id,entity_type,entity_id,price_field,old_price,new_price,restored_at").in("adjustment_id", adjustmentRows.map((row) => row.id));
    if (itemsResult.error) console.error("Price adjustment history loading failed:", itemsResult.error.message);
    adjustmentItems = (itemsResult.data ?? []) as PriceAdjustmentItem[];
  }
  const productNames = new Map(productRows.map((product) => [product.id, product.name]));
  const variantNames = new Map(variants.map((variant) => [variant.id, variant.name]));
  const itemsWithLabels = adjustmentItems.map((item) => ({
    ...item,
    label: item.entity_type === "product" ? productNames.get(item.entity_id) ?? "Deleted product" : variantNames.get(item.entity_id) ?? "Deleted variant",
  }));
  return <DiscountsClient currency={store.currency || "NGN"} codes={(codesResult.data ?? []) as DiscountRecord[]} adjustments={adjustmentRows} adjustmentItems={itemsWithLabels} products={productRows} variants={variants} />;
}
