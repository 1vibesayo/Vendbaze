import { normalizeStorefrontConfig } from "./config";

import { createClient } from "@supabase/supabase-js";
import type {
  StorefrontCategory,
  StorefrontData,
  StorefrontProduct,
  StorefrontStore,
  StorefrontVariant,
} from "./types";

function createAdminClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    console.error("Storefront Supabase configuration is missing.");
    return null;
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export async function getStorefrontData(
  slug: string
): Promise<StorefrontData | null> {
  const supabase = createAdminClient();

  if (!supabase) return null;

  // 1. Retrieve the published store.
  const { data: storeRow, error: storeError } = await supabase
    .from("stores")
    .select(
      "id, name, slug, description, tagline, logo_url, store_icon_url, currency, status, maintenance_mode, facebook_url, instagram_url, x_url, snapchat_url, tiktok_url, whatsapp_phone, whatsapp_checkout_message, whatsapp_checkout_button_label, checkout_collect_name, checkout_collect_email, checkout_collect_address"
    )
    .eq("slug", slug)
    .eq("status", "published")
    .eq("maintenance_mode", false)
    .maybeSingle();

  if (storeError) {
    console.error("Storefront store lookup failed:", storeError.message);
    return null;
  }

  if (!storeRow) return null;

  const { data: designRow } = await supabase
    .from("storefront_designs")
    .select("published_config,published_theme_id")
    .eq("store_id", storeRow.id)
    .maybeSingle();

  const publishedConfig = normalizeStorefrontConfig(designRow?.published_config);
  const { data: publishedTheme } = designRow?.published_theme_id
    ? await supabase.from("themes").select("slug").eq("id", designRow.published_theme_id).maybeSingle()
    : { data: null };
  const store: StorefrontStore = {
    id: storeRow.id,
    name: storeRow.name,
    slug: storeRow.slug,
    description: storeRow.description,
    tagline: storeRow.tagline,
    logo_url: storeRow.logo_url,
    store_icon_url: storeRow.store_icon_url,
    currency: storeRow.currency || "NGN",
    themeId: publishedTheme?.slug === "editorial" ? "editorial" : "default",
    socials: { facebook: storeRow.facebook_url ?? null, instagram: storeRow.instagram_url ?? null, x: storeRow.x_url ?? null, snapchat: storeRow.snapchat_url ?? null, tiktok: storeRow.tiktok_url ?? null },
    whatsapp_phone: storeRow.whatsapp_phone ?? null,
    whatsapp_checkout_message: storeRow.whatsapp_checkout_message ?? "Hello! I would like to place an order.",
    whatsapp_checkout_button_label: storeRow.whatsapp_checkout_button_label ?? "Order via WhatsApp",
    checkout_collect_name: storeRow.checkout_collect_name ?? true,
    checkout_collect_email: storeRow.checkout_collect_email ?? false,
    checkout_collect_address: storeRow.checkout_collect_address ?? true,
  };

  // 2. Retrieve active products and store categories.
  const [productsResult, categoriesResult] = await Promise.all([
    supabase
      .from("products")
      .select(
        `
          id,
          store_id,
          name,
          slug,
          description,
          product_type,
          category_id,
          tags,
          price,
          sale_price,
          sale_start_date,
          sale_end_date,
          sku,
          stock_quantity,
          track_inventory,
          allow_backorders,
          minimum_order,
          maximum_order,
          weight,
          weight_unit,
          published_at,
          image_urls,
          created_at
        `
      )
      .eq("store_id", store.id)
      .eq("status", "active")
      .order("created_at", { ascending: false }),

    supabase
      .from("product_categories")
      .select("id, name")
      .eq("store_id", store.id)
      .order("name", { ascending: true }),
  ]);

  if (productsResult.error) {
    console.error(
      "Storefront products lookup failed:",
      productsResult.error.message
    );
    return null;
  }

  const categories: StorefrontCategory[] = categoriesResult.error
    ? []
    : (categoriesResult.data ?? []);

  if (categoriesResult.error) {
    console.error(
      "Storefront categories lookup failed:",
      categoriesResult.error.message
    );
  }

  const productRows = productsResult.data ?? [];

  // 3. Retrieve variants belonging to the active products.
  let variants: StorefrontVariant[] = [];

  if (productRows.length > 0) {
    const productIds = productRows.map((product) => product.id);

    const { data: variantRows, error: variantsError } = await supabase
      .from("product_variants")
      .select(
        `
          id,
          product_id,
          name,
          sku,
          price,
          sale_price,
          stock_quantity,
          track_inventory,
          options,
          sort_order
        `
      )
      .eq("store_id", store.id)
      .in("product_id", productIds)
      .order("sort_order", { ascending: true });

    if (variantsError) {
      console.error(
        "Storefront variants lookup failed:",
        variantsError.message
      );
      return null;
    }

    variants = (variantRows ?? []) as StorefrontVariant[];
  }

  // 4. Group variants by product.
  const variantsByProduct = new Map<string, StorefrontVariant[]>();

  for (const variant of variants) {
    const existing = variantsByProduct.get(variant.product_id) ?? [];

    existing.push(variant);
    variantsByProduct.set(variant.product_id, existing);
  }

  // 5. Attach variants to their corresponding products.
  const products: StorefrontProduct[] = productRows.map((product) => ({
    ...product,
    variants: variantsByProduct.get(product.id) ?? [],
  })) as StorefrontProduct[];

  return {
    config: publishedConfig,
    store,
    products,
    categories,
  };
}
