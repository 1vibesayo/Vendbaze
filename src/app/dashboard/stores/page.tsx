import { redirect } from "next/navigation";
import { createClient } from "../../../supabase/server";
import MyStoreWorkspace from "./store-builder-workspace";
import { normalizeStorefrontConfig } from "../../../lib/storefront/config";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "My Store | Vendbaze",
};

type StoreRow = {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  store_icon_url: string | null;
  status: string;
  description: string | null;
  tagline: string | null;
  currency: string | null;
};

export default async function MyStorePage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("selected_store_id")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    console.error("My Store profile lookup failed:", profileError);
    throw new Error("Unable to load your store.");
  }

  let store: StoreRow | null = null;

  if (profile?.selected_store_id) {
    const { data, error } = await supabase
      .from("stores")
      .select("id, name, slug, logo_url, store_icon_url, status, description, tagline, currency")
      .eq("id", profile.selected_store_id)
      .eq("merchant_id", user.id)
      .maybeSingle();

    if (error) {
      console.error("My Store lookup failed:", error);
      throw new Error("Unable to load your selected store.");
    }

    store = data;
  }

  if (!store) {
    const { data, error } = await supabase
      .from("stores")
      .select("id, name, slug, logo_url, store_icon_url, status, description, tagline, currency")
      .eq("merchant_id", user.id)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error("My Store fallback lookup failed:", error);
      throw new Error("Unable to load your store.");
    }

    store = data;
  }

  if (!store) {
    redirect("/dashboard/stores");
  }
  const selectedStore = store as StoreRow;

  const [{ data: design }, { data: socials }] = await Promise.all([
    supabase.from("storefront_designs").select("draft_config,draft_theme_id").eq("store_id", selectedStore.id).maybeSingle(),
    supabase.from("stores").select("facebook_url,instagram_url,x_url,snapchat_url,tiktok_url").eq("id", selectedStore.id).maybeSingle(),
  ]);
  const { data: draftTheme } = design?.draft_theme_id
    ? await supabase.from("themes").select("slug").eq("id", design.draft_theme_id).maybeSingle()
    : { data: null };
  return <MyStoreWorkspace
    store={{ id: selectedStore.id, name: selectedStore.name, slug: selectedStore.slug, logoUrl: selectedStore.logo_url, iconUrl: selectedStore.store_icon_url, status: selectedStore.status, description: selectedStore.description, tagline: selectedStore.tagline, currency: selectedStore.currency ?? "NGN" }}
    socials={{ facebook: socials?.facebook_url ?? null, instagram: socials?.instagram_url ?? null, x: socials?.x_url ?? null, snapchat: socials?.snapchat_url ?? null, tiktok: socials?.tiktok_url ?? null }}
    initialConfig={normalizeStorefrontConfig(design?.draft_config)}
    initialTheme={draftTheme?.slug === "editorial" ? "editorial" : "default"}
    designExists={Boolean(design)}
  />;
}