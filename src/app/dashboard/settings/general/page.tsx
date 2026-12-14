import { redirect } from "next/navigation";
import GeneralSettingsForm, {
  type GeneralSettingsValues,
} from "./general-settings-form";

import { createClient } from "../../../../supabase/server";

export default async function GeneralSettingsPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("selected_store_id")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    throw new Error("Unable to load your selected store.");
  }

  if (!profile?.selected_store_id) {
    redirect("/dashboard/stores");
  }

  const { data: store, error: storeError } = await supabase
    .from("stores")
    .select(`
      id,
      name,
      description,
      logo_url,
      tagline,
      email,
      phone,
      whatsapp_phone,
      category,
      address,
      facebook_url,
      instagram_url,
      x_url,
      snapchat_url,
      tiktok_url,
      currency,
      timezone,
      unit_system,
      weight_unit
    `)
    .eq("id", profile.selected_store_id)
    .eq("merchant_id", user.id)
    .maybeSingle();

  if (storeError) {
    throw new Error("Unable to load your store settings.");
  }

  if (!store) {
    redirect("/dashboard/stores");
  }

  const initialSettings: GeneralSettingsValues = {
    storeId: store.id,
    storeName: store.name ?? "",
    tagline: store.tagline ?? "",
    description: store.description ?? "",
    email: store.email ?? "",
    phone: store.phone ?? "",
    whatsappPhone: store.whatsapp_phone ?? "",
    category: store.category ?? "",
    address: store.address ?? "",

    facebook: store.facebook_url ?? "",
    instagram: store.instagram_url ?? "",
    x: store.x_url ?? "",
    snapchat: store.snapchat_url ?? "",
    tiktok: store.tiktok_url ?? "",

    currency: store.currency ?? "NGN",
    timezone: store.timezone ?? "Africa/Lagos",
    unitSystem:
      store.unit_system === "imperial" ? "imperial" : "metric",
    weightUnit:
      store.weight_unit === "g" ||
      store.weight_unit === "lb" ||
      store.weight_unit === "oz"
        ? store.weight_unit
        : "kg",

    logoUrl: store.logo_url ?? null,
  };

  return <GeneralSettingsForm initialSettings={initialSettings} />;
}
