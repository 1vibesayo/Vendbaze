
"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "../../../../supabase/server";

export type StoreSettingsInput = {
  storeId: string;
  storeName: string;
  tagline: string;
  description: string;
  email: string;
  phone: string;
  whatsappPhone: string;
  category: string;
  address: string;
  facebook: string;
  instagram: string;
  x: string;
  snapchat: string;
  tiktok: string;
  currency: string;
  timezone: string;
  unitSystem: "metric" | "imperial";
  weightUnit: "kg" | "g" | "lb" | "oz";
};

type ActionResult = {
  success: boolean;
  message: string;
  logoUrl?: string | null;
  iconUrl?: string | null;
};

const allowedCurrencies = [
  "NGN", "USD", "GBP", "EUR", "GHS", "KES", "ZAR", "CAD",
];

const allowedTimezones = [
  "Africa/Lagos",
  "Africa/Accra",
  "Africa/Nairobi",
  "Europe/London",
  "Europe/Paris",
  "America/New_York",
  "America/Los_Angeles",
  "Asia/Dubai",
];

const allowedCategories = [
  "Gadgets & Hardware",
  "Fashion",
  "Food & Beverages",
  "Beauty & Personal Care",
  "Home & Living",
  "Health & Wellness",
  "Sports & Outdoors",
  "Books & Stationery",
  "Digital Media",
  "Automotive",
  "Jewelry & Accessories",
  "Other",
];

const MAX_LOGO_SIZE = 5 * 1024 * 1024;

function clean(value: string, maxLength: number) {
  return value.trim().slice(0, maxLength);
}

function nullable(value: string, maxLength: number) {
  return clean(value, maxLength) || null;
}

function isValidUrl(value: string) {
  if (!value) return true;

  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

async function getAuthenticatedStore(storeId: string) {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      supabase,
      user: null,
      store: null,
      error: "Your session has expired. Please sign in again.",
    };
  }

  const { data: store, error } = await supabase
    .from("stores")
    .select("id, logo_url, store_icon_url")
    .eq("id", storeId)
    .eq("merchant_id", user.id)
    .maybeSingle();

  if (error || !store) {
    return {
      supabase,
      user,
      store: null,
      error: "Store not found or you do not have permission to manage it.",
    };
  }

  return {
    supabase,
    user,
    store,
    error: null,
  };
}

function getOwnedLogoPath(
  logoUrl: string | null,
  storeId: string
): string | null {
  if (!logoUrl) return null;

  try {
    const url = new URL(logoUrl);
    const marker = "/storage/v1/object/public/store-logos/";
    const markerIndex = url.pathname.indexOf(marker);

    if (markerIndex === -1) return null;

    const path = decodeURIComponent(
      url.pathname.slice(markerIndex + marker.length)
    );

    if (!path.startsWith(`${storeId}/`)) return null;

    return path;
  } catch {
    return null;
  }
}

function refreshSettingsPaths() {
  revalidatePath("/dashboard/settings/general");
  revalidatePath("/dashboard/settings/checkout");
  revalidatePath("/dashboard/stores");
  revalidatePath("/dashboard");
}

// =========================================================
// SAVE STORE SETTINGS
// =========================================================

export async function saveStoreSettings(
  input: StoreSettingsInput
): Promise<ActionResult> {
  try {
    if (!input.storeId) {
      return { success: false, message: "A store must be selected." };
    }

    const storeName = clean(input.storeName, 100);

    if (!storeName) {
      return { success: false, message: "Store name is required." };
    }

    if (input.category && !allowedCategories.includes(input.category)) {
      return {
        success: false,
        message: "Please select a valid store category.",
      };
    }

    if (!allowedCurrencies.includes(input.currency)) {
      return { success: false, message: "Please select a valid currency." };
    }

    if (!allowedTimezones.includes(input.timezone)) {
      return { success: false, message: "Please select a valid time zone." };
    }

    const validWeightUnits =
      input.unitSystem === "metric" ? ["kg", "g"] : ["lb", "oz"];

    if (
      !["metric", "imperial"].includes(input.unitSystem) ||
      !validWeightUnits.includes(input.weightUnit)
    ) {
      return {
        success: false,
        message: "Please select valid measurement preferences.",
      };
    }

    const socialLinks = [
      input.facebook,
      input.instagram,
      input.x,
      input.snapchat,
      input.tiktok,
    ];

    if (!socialLinks.every(isValidUrl)) {
      return {
        success: false,
        message: "Please enter valid social media URLs.",
      };
    }

    if (input.email && input.email.length > 254) {
      return { success: false, message: "Email address is too long." };
    }

    if (input.whatsappPhone && input.whatsappPhone.length > 40) {
      return { success: false, message: "WhatsApp number is too long." };
    }

    const { supabase, user, error } = await getAuthenticatedStore(
      input.storeId
    );

    if (error || !user) {
      return {
        success: false,
        message: error ?? "Unable to access this store.",
      };
    }

    const { error: updateError } = await supabase
      .from("stores")
      .update({
        name: storeName,
        tagline: nullable(input.tagline, 160),
        description: nullable(input.description, 2000),
        email: nullable(input.email, 254),
        phone: nullable(input.phone, 40),
        whatsapp_phone: nullable(input.whatsappPhone, 40),
        category: nullable(input.category, 100),
        address: nullable(input.address, 300),
        facebook_url: nullable(input.facebook, 500),
        instagram_url: nullable(input.instagram, 500),
        x_url: nullable(input.x, 500),
        snapchat_url: nullable(input.snapchat, 500),
        tiktok_url: nullable(input.tiktok, 500),
        currency: input.currency,
        timezone: input.timezone,
        unit_system: input.unitSystem,
        weight_unit: input.weightUnit,
        updated_at: new Date().toISOString(),
      })
      .eq("id", input.storeId)
      .eq("merchant_id", user.id);

    if (updateError) {
      console.error("Store settings update failed:", updateError);

      return {
        success: false,
        message: "Unable to save your store settings. Please try again.",
      };
    }

    refreshSettingsPaths();

    return {
      success: true,
      message: "Your store settings have been saved.",
    };
  } catch (error) {
    console.error("Save store settings error:", error);

    return {
      success: false,
      message: "Something went wrong while saving your settings.",
    };
  }
}

// =========================================================
// UPLOAD OR REPLACE STORE LOGO
// =========================================================

export async function uploadStoreLogo(
  storeId: string,
  formData: FormData
): Promise<ActionResult> {
  try {
    if (!storeId) {
      return { success: false, message: "A store must be selected." };
    }

    const file = formData.get("logo");

    if (!(file instanceof File) || file.size === 0) {
      return {
        success: false,
        message: "Please select an image to upload.",
      };
    }

    if (file.size > MAX_LOGO_SIZE) {
      return {
        success: false,
        message: "Your logo must be 5MB or smaller.",
      };
    }

    const allowedTypes: Record<string, string> = {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp",
    };

    const extension = allowedTypes[file.type];

    if (!extension) {
      return {
        success: false,
        message: "Please upload a JPG, PNG or WebP image.",
      };
    }

    const { supabase, store, error } = await getAuthenticatedStore(storeId);

    if (error || !store) {
      return {
        success: false,
        message: error ?? "Unable to access this store.",
      };
    }

    const filePath = `${storeId}/${crypto.randomUUID()}.${extension}`;

    const { error: uploadError } = await supabase.storage
      .from("store-logos")
      .upload(filePath, file, {
        contentType: file.type,
        cacheControl: "3600",
        upsert: false,
      });

    if (uploadError) {
      console.error("Store logo upload failed:", {
        message: uploadError.message,
        name: uploadError.name,
      });

      return {
        success: false,
        message: `Logo upload failed: ${uploadError.message}`,
      };
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from("store-logos").getPublicUrl(filePath);

    const { error: updateError } = await supabase
      .from("stores")
      .update({
        logo_url: publicUrl,
        updated_at: new Date().toISOString(),
      })
      .eq("id", storeId)
      .eq("merchant_id", (await supabase.auth.getUser()).data.user?.id ?? "");

    if (updateError) {
      console.error("Store logo update failed:", updateError);

      await supabase.storage.from("store-logos").remove([filePath]);

      return {
        success: false,
        message: `Logo uploaded, but could not be saved to your store: ${updateError.message}`,
      };
    }

    const oldLogoPath = getOwnedLogoPath(store.logo_url, storeId);

    if (oldLogoPath) {
      const { error: deleteError } = await supabase.storage
        .from("store-logos")
        .remove([oldLogoPath]);

      if (deleteError) {
        console.error("Previous logo cleanup failed:", deleteError);
      }
    }

    refreshSettingsPaths();

    return {
      success: true,
      message: "Your store logo has been updated.",
      logoUrl: publicUrl,
    };
  } catch (error) {
    console.error("Store logo upload error:", error);

    return {
      success: false,
      message:
        error instanceof Error
          ? `Logo upload failed: ${error.message}`
          : "Something went wrong while uploading your logo.",
    };
  }
}

// =========================================================
// UPLOAD OR REPLACE STORE ICON (FAVICON)
// =========================================================

export async function uploadStoreIcon(
  storeId: string,
  formData: FormData
): Promise<ActionResult> {
  try {
    if (!storeId) return { success: false, message: "A store must be selected." };
    const file = formData.get("icon");
    if (!(file instanceof File) || file.size === 0) {
      return { success: false, message: "Please select an image to upload." };
    }
    if (file.size > MAX_LOGO_SIZE) {
      return { success: false, message: "Your store icon must be 5MB or smaller." };
    }
    const allowedTypes: Record<string, string> = {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp",
      "image/x-icon": "ico",
      "image/vnd.microsoft.icon": "ico",
    };
    const extension = allowedTypes[file.type];
    if (!extension) {
      return { success: false, message: "Upload a JPG, PNG, WebP or ICO image." };
    }

    const { supabase, store, error } = await getAuthenticatedStore(storeId);
    if (error || !store) {
      return { success: false, message: error ?? "Unable to access this store." };
    }

    const filePath = `${storeId}/icon/${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await supabase.storage
      .from("store-logos")
      .upload(filePath, file, {
        contentType: file.type,
        cacheControl: "3600",
        upsert: false,
      });
    if (uploadError) {
      return { success: false, message: `Icon upload failed: ${uploadError.message}` };
    }

    const { data: publicData } = supabase.storage.from("store-logos").getPublicUrl(filePath);
    const { error: updateError } = await supabase
      .from("stores")
      .update({ store_icon_url: publicData.publicUrl, updated_at: new Date().toISOString() })
      .eq("id", storeId)
      .eq("merchant_id", (await supabase.auth.getUser()).data.user?.id ?? "");

    if (updateError) {
      await supabase.storage.from("store-logos").remove([filePath]);
      return { success: false, message: `Icon uploaded, but could not be saved: ${updateError.message}` };
    }

    const oldIconPath = getOwnedLogoPath(store.store_icon_url, storeId);
    if (oldIconPath) {
      const { error: cleanupError } = await supabase.storage.from("store-logos").remove([oldIconPath]);
      if (cleanupError) console.error("Previous store icon cleanup failed:", cleanupError);
    }

    refreshSettingsPaths();
    revalidatePath("/dashboard/stores");
    return { success: true, message: "Your store icon has been updated.", iconUrl: publicData.publicUrl };
  } catch (error) {
    console.error("Store icon upload error:", error);
    return { success: false, message: "Something went wrong while uploading your store icon." };
  }
}

export async function removeStoreIcon(storeId: string): Promise<ActionResult> {
  try {
    const { supabase, user, store, error } = await getAuthenticatedStore(storeId);
    if (error || !store || !user) {
      return { success: false, message: error ?? "Unable to access this store." };
    }
    const { error: updateError } = await supabase
      .from("stores")
      .update({ store_icon_url: null, updated_at: new Date().toISOString() })
      .eq("id", storeId)
      .eq("merchant_id", user.id);
    if (updateError) {
      return { success: false, message: `Unable to remove your store icon: ${updateError.message}` };
    }
    const iconPath = getOwnedLogoPath(store.store_icon_url, storeId);
    if (iconPath) {
      const { error: cleanupError } = await supabase.storage.from("store-logos").remove([iconPath]);
      if (cleanupError) console.error("Store icon cleanup failed:", cleanupError);
    }
    refreshSettingsPaths();
    revalidatePath("/dashboard/stores");
    return { success: true, message: "Your store icon has been removed." };
  } catch (error) {
    console.error("Remove store icon error:", error);
    return { success: false, message: "Something went wrong while removing your store icon." };
  }
}

// =========================================================
// REMOVE STORE LOGO
// =========================================================

export async function removeStoreLogo(
  storeId: string
): Promise<ActionResult> {
  try {
    const { supabase, user, store, error } =
      await getAuthenticatedStore(storeId);

    if (error || !store || !user) {
      return {
        success: false,
        message: error ?? "Unable to access this store.",
      };
    }

    const { error: updateError } = await supabase
      .from("stores")
      .update({
        logo_url: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", storeId)
      .eq("merchant_id", user.id);

    if (updateError) {
      console.error("Store logo removal failed:", updateError);

      return {
        success: false,
        message: `Unable to remove your store logo: ${updateError.message}`,
      };
    }

    const logoPath = getOwnedLogoPath(store.logo_url, storeId);

    if (logoPath) {
      const { error: deleteError } = await supabase.storage
        .from("store-logos")
        .remove([logoPath]);

      if (deleteError) {
        console.error("Logo storage cleanup failed:", deleteError);
      }
    }

    refreshSettingsPaths();

    return {
      success: true,
      message: "Your store logo has been removed.",
      logoUrl: null,
    };
  } catch (error) {
    console.error("Remove store logo error:", error);

    return {
      success: false,
      message: "Something went wrong while removing your logo.",
    };
  }
}
