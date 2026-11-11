
"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "../../../supabase/server";
import { createNotification } from "../../../lib/notifications";

export type UpdateStoreState = {
  error?: string;
  success?: boolean;
};

export async function deleteStore(storeId: string) {
  if (!storeId) {
    return { error: "Invalid store." };
  }

  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      error: "Your session has expired. Please log in again.",
    };
  }

  const { data: store, error: deleteError } = await supabase
    .from("stores")
    .delete()
    .eq("id", storeId)
    .eq("merchant_id", user.id)
    .select("id")
    .maybeSingle();

  if (deleteError) {
    console.error("Store deletion error:", deleteError);

    return {
      error: "Unable to delete this store. Please try again.",
    };
  }

  if (!store) {
    return {
      error: "Store not found or you don't have permission to delete it.",
    };
  }

  revalidatePath("/dashboard/stores");

  return { success: true };
}

export async function updateStore(
  storeId: string,
  _previousState: UpdateStoreState,
  formData: FormData
): Promise<UpdateStoreState> {
  const name = String(formData.get("name") || "").trim();
  const slug = String(formData.get("slug") || "")
    .trim()
    .toLowerCase();
  const description = String(formData.get("description") || "").trim();

  if (!storeId) {
    return { error: "Invalid store." };
  }

  if (name.length < 2 || name.length > 80) {
    return {
      error: "Store name must be between 2 and 80 characters.",
    };
  }

  if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(slug)) {
    return {
      error: "Please enter a valid storefront URL.",
    };
  }

  if (description.length > 500) {
    return {
      error: "Your store description cannot exceed 500 characters.",
    };
  }

  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      error: "Your session has expired. Please log in again.",
    };
  }

  // Confirm that this store belongs to the current merchant.
  const { data: existingStore, error: fetchError } = await supabase
    .from("stores")
    .select("id, name, slug, description")
    .eq("id", storeId)
    .eq("merchant_id", user.id)
    .maybeSingle();

  if (fetchError || !existingStore) {
    return {
      error: "Store not found or you don't have permission to edit it.",
    };
  }

  // Only check URL availability when the slug has changed.
  if (slug !== existingStore.slug) {
    const { data: isAvailable, error: availabilityError } =
      await supabase.rpc("is_store_slug_available", {
        requested_slug: slug,
      });

    if (availabilityError) {
      return {
        error: "Unable to verify your storefront URL. Please try again.",
      };
    }

    if (!isAvailable) {
      return {
        error: "This storefront URL is unavailable. Try another one.",
      };
    }
  }

  const { error: updateError } = await supabase
    .from("stores")
    .update({
      name,
      slug,
      description: description || null,
    })
    .eq("id", storeId)
    .eq("merchant_id", user.id);

  if (updateError) {
    if (updateError.code === "23505") {
      return {
        error: "This storefront URL has already been taken.",
      };
    }

    console.error("Store update error:", updateError);

    return {
      error: "We couldn't save your changes. Please try again.",
    };
  }

  // Notification failures must not affect a successful store update.
  await createNotification({
    type: "store",
    title: "Store details updated",
    message: `${name} has been updated successfully.`,
    actionUrl: "/dashboard/stores",
    metadata: {
      store_id: storeId,
      store_slug: slug,
    },
  });

  revalidatePath("/dashboard/stores");
  revalidatePath(`/dashboard/stores/${storeId}/settings`);

  return { success: true };
}
