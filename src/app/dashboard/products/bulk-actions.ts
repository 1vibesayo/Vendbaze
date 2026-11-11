
"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "../../../supabase/server";

type ProductStatus = "draft" | "active" | "archived";

type BulkProductUpdates = {
  category_id?: string | null;
  tags?: string[];
  status?: ProductStatus;
  price?: number;
};

type ActionResult = {
  success: boolean;
  error?: string;
};

async function getMerchantAndStore() {
  const supabase = await createClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return { error: "Please sign in again." } as const;
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("selected_store_id")
    .eq("id", user.id)
    .single();

  if (profileError || !profile?.selected_store_id) {
    return { error: "No store is currently selected." } as const;
  }

  const { data: store, error: storeError } = await supabase
    .from("stores")
    .select("id")
    .eq("id", profile.selected_store_id)
    .eq("merchant_id", user.id)
    .single();

  if (storeError || !store) {
    return { error: "The selected store could not be found." } as const;
  }

  return { supabase, user, store } as const;
}

function cleanProductIds(productIds: string[]) {
  return [...new Set(
    productIds.filter(
      (id) => typeof id === "string" && id.trim().length > 0
    )
  )].slice(0, 100);
}

export async function bulkUpdateProducts(
  productIds: string[],
  updates: BulkProductUpdates
): Promise<ActionResult> {
  const context = await getMerchantAndStore();

  if ("error" in context) {
    return { success: false, error: context.error };
  }

  const { supabase, user, store } = context;
  const ids = cleanProductIds(productIds);

  if (!ids.length) {
    return { success: false, error: "Select at least one product." };
  }

  const hasUpdates =
    Object.prototype.hasOwnProperty.call(updates, "category_id") ||
    Object.prototype.hasOwnProperty.call(updates, "tags") ||
    Object.prototype.hasOwnProperty.call(updates, "status") ||
    Object.prototype.hasOwnProperty.call(updates, "price");

  if (!hasUpdates) {
    return { success: false, error: "Choose at least one field to update." };
  }

  const updateValues: Record<string, unknown> = {};

  if (Object.prototype.hasOwnProperty.call(updates, "category_id")) {
    updateValues.category_id = updates.category_id;
  }

  if (Object.prototype.hasOwnProperty.call(updates, "tags")) {
    updateValues.tags = (updates.tags ?? [])
      .map((tag) => tag.trim())
      .filter(Boolean)
      .slice(0, 30);
  }

  if (Object.prototype.hasOwnProperty.call(updates, "status")) {
    if (!["draft", "active", "archived"].includes(updates.status ?? "")) {
      return { success: false, error: "Invalid product status." };
    }

    updateValues.status = updates.status;
    updateValues.published_at =
      updates.status === "active" ? new Date().toISOString() : null;
  }

  if (Object.prototype.hasOwnProperty.call(updates, "price")) {
    const price = Number(updates.price);

    if (!Number.isFinite(price) || price < 0) {
      return { success: false, error: "Enter a valid product price." };
    }

    const { data: existingProducts, error: fetchError } = await supabase
      .from("products")
      .select("id, sale_price")
      .in("id", ids)
      .eq("store_id", store.id)
      .eq("merchant_id", user.id);

    if (fetchError || !existingProducts || existingProducts.length !== ids.length) {
      return { success: false, error: "Some selected products could not be found." };
    }

    const invalidSalePrice = existingProducts.some(
      (product) =>
        product.sale_price !== null &&
        Number(product.sale_price) >= price
    );

    if (invalidSalePrice) {
      return {
        success: false,
        error:
          "The new price must be higher than the existing sale price of every selected product. Update those sale prices first.",
      };
    }

    updateValues.price = price;
  }

  const { data: updatedProducts, error: updateError } = await supabase
    .from("products")
    .update(updateValues)
    .in("id", ids)
    .eq("store_id", store.id)
    .eq("merchant_id", user.id)
    .select("id");

  if (updateError) {
    console.error("Bulk product update failed:", updateError.message);
    return { success: false, error: "Unable to update the selected products." };
  }

  if (!updatedProducts || updatedProducts.length !== ids.length) {
    return {
      success: false,
      error: "Not all selected products could be updated.",
    };
  }

  revalidatePath("/dashboard/products");

  return { success: true };
}

function getProductImageStoragePath(publicUrl: string) {
  try {
    const url = new URL(publicUrl);
    const marker = "/product-images/";
    const markerIndex = url.pathname.indexOf(marker);

    if (markerIndex === -1) return null;

    return decodeURIComponent(
      url.pathname.slice(markerIndex + marker.length)
    );
  } catch {
    return null;
  }
}

export async function bulkDeleteProducts(
  productIds: string[]
): Promise<ActionResult> {
  const context = await getMerchantAndStore();

  if ("error" in context) {
    return { success: false, error: context.error };
  }

  const { supabase, user, store } = context;
  const ids = cleanProductIds(productIds);

  if (!ids.length) {
    return { success: false, error: "Select at least one product." };
  }

  const { data: products, error: productsError } = await supabase
    .from("products")
    .select("id, image_urls")
    .in("id", ids)
    .eq("store_id", store.id)
    .eq("merchant_id", user.id);

  if (productsError || !products || products.length !== ids.length) {
    return {
      success: false,
      error: "Some selected products could not be found.",
    };
  }

  const { data: digitalFiles, error: filesError } = await supabase
    .from("product_digital_files")
    .select("storage_path")
    .in("product_id", ids)
    .eq("store_id", store.id);

  if (filesError) {
    console.error("Bulk digital file lookup failed:", filesError.message);
    return { success: false, error: "Unable to prepare product deletion." };
  }

  const digitalPaths = (digitalFiles ?? []).map(
    (file) => file.storage_path
  );

  const imagePaths = products
    .flatMap((product) => product.image_urls ?? [])
    .map(getProductImageStoragePath)
    .filter((path): path is string => Boolean(path));

  if (digitalPaths.length) {
    const { error } = await supabase.storage
      .from("digital-product-files")
      .remove(digitalPaths);

    if (error) {
      console.error("Bulk digital file deletion failed:", error.message);
      return {
        success: false,
        error: "Unable to remove the selected products' digital files.",
      };
    }
  }

  if (imagePaths.length) {
    const { error } = await supabase.storage
      .from("product-images")
      .remove(imagePaths);

    if (error) {
      console.error("Bulk product image deletion failed:", error.message);
      return {
        success: false,
        error: "Unable to remove the selected products' images.",
      };
    }
  }

  const { error: deleteError } = await supabase
    .from("products")
    .delete()
    .in("id", ids)
    .eq("store_id", store.id)
    .eq("merchant_id", user.id);

  if (deleteError) {
    console.error("Bulk product deletion failed:", deleteError.message);
    return { success: false, error: "Unable to delete the selected products." };
  }

  revalidatePath("/dashboard/products");

  return { success: true };
}
