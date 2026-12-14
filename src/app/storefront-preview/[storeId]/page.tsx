import { redirect, notFound } from "next/navigation";
import { createClient } from "../../../supabase/server";
import { normalizeStorefrontConfig } from "../../../lib/storefront/config";
import type { StorefrontProduct, StorefrontVariant, StorefrontCategory } from "../../../lib/storefront/types";
import PreviewCanvas from "./preview-canvas";

export const dynamic = "force-dynamic";

export default async function StorePreviewPage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  if (!storeId) notFound();
  const { data: store } = await supabase.from("stores").select("id,name,slug,description,tagline,logo_url,store_icon_url,currency,facebook_url,instagram_url,x_url,snapchat_url,tiktok_url,whatsapp_phone,whatsapp_checkout_message,whatsapp_checkout_button_label,checkout_collect_name,checkout_collect_email,checkout_collect_address").eq("id", storeId).eq("merchant_id", user.id).maybeSingle();
  if (!store) notFound();
  const [{ data: products }, { data: categories }, { data: design }] = await Promise.all([
    supabase.from("products").select("id,store_id,name,slug,description,product_type,category_id,tags,price,sale_price,sale_start_date,sale_end_date,sku,stock_quantity,track_inventory,allow_backorders,minimum_order,maximum_order,weight,weight_unit,published_at,image_urls,created_at").eq("store_id", store.id).eq("status", "active").order("created_at", { ascending: false }),
    supabase.from("product_categories").select("id,name").eq("store_id", store.id).order("name"),
    supabase.from("storefront_designs").select("draft_config,draft_theme_id").eq("store_id", store.id).maybeSingle(),
  ]);
  const rows = (products ?? []) as StorefrontProduct[];
  const variantsResult = rows.length ? await supabase.from("product_variants").select("id,product_id,name,sku,price,sale_price,stock_quantity,track_inventory,options,sort_order").eq("store_id", store.id).in("product_id", rows.map(row => row.id)).order("sort_order") : { data: [], error: null };
  if (variantsResult.error) throw new Error("Unable to load preview product variants.");
  const variants = (variantsResult.data ?? []) as StorefrontVariant[];
  const variantsByProduct = new Map<string, StorefrontVariant[]>();
  for (const variant of variants) variantsByProduct.set(variant.product_id, [...(variantsByProduct.get(variant.product_id) ?? []), variant]);
  const { data: draftTheme } = design?.draft_theme_id ? await supabase.from("themes").select("slug").eq("id", design.draft_theme_id).maybeSingle() : { data: null };
  const data = {
    store: { id: store.id, name: store.name, slug: store.slug, description: store.description, tagline: store.tagline, logo_url: store.logo_url, store_icon_url: store.store_icon_url, currency: store.currency ?? "NGN", themeId: draftTheme?.slug === "editorial" ? "editorial" : "default", socials: { facebook: store.facebook_url, instagram: store.instagram_url, x: store.x_url, snapchat: store.snapchat_url, tiktok: store.tiktok_url }, whatsapp_phone: store.whatsapp_phone ?? null, whatsapp_checkout_message: store.whatsapp_checkout_message ?? "Hello! I would like to place an order.", whatsapp_checkout_button_label: store.whatsapp_checkout_button_label ?? "Order via WhatsApp", checkout_collect_name: store.checkout_collect_name ?? true, checkout_collect_email: store.checkout_collect_email ?? false, checkout_collect_address: store.checkout_collect_address ?? true },
    products: rows.map(row => ({ ...row, variants: variantsByProduct.get(row.id) ?? [] })),
    categories: (categories ?? []) as StorefrontCategory[],
  };
  return <PreviewCanvas data={data} initialConfig={normalizeStorefrontConfig(design?.draft_config)} initialTheme={draftTheme?.slug === "editorial" ? "editorial" : "default"} />;
}
