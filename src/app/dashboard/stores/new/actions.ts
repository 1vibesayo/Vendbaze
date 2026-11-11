
"use server";

import { createClient } from "../../../../supabase/server";
import { createNotification } from "../../../../lib/notifications";

export type CreateStoreState = {
  error?: string;
  store?: {
    id: string;
    name: string;
    slug: string;
  };
};

export async function createStore(
  _previousState: CreateStoreState,
  formData: FormData
): Promise<CreateStoreState> {
  const name = String(formData.get("name") || "").trim();
  const slug = String(formData.get("slug") || "").trim().toLowerCase();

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

  const { data: store, error: insertError } = await supabase
    .from("stores")
    .insert({
      merchant_id: user.id,
      name,
      slug,
      status: "draft",
    })
    .select("id, name, slug")
    .single();

  if (insertError) {
    if (insertError.code === "23505") {
      return {
        error: "This storefront URL has already been taken.",
      };
    }

    if (insertError.code === "P0001") {
      return {
        error: insertError.message.includes("maximum")
          ? insertError.message
          : "An active subscription is required to create a store.",
      };
    }

    console.error("Store creation error:", insertError);

    return {
      error: "We couldn't create your store. Please try again.",
    };
  }

  // Notifications must never prevent successful store creation.
  await createNotification({
    type: "store",
    title: "Store created successfully",
    message: `${store.name} has been created. You can now set up your storefront.`,
    actionUrl: "/dashboard/stores",
    metadata: {
      store_id: store.id,
      store_slug: store.slug,
    },
  });

  return {
    store: {
      id: store.id,
      name: store.name,
      slug: store.slug,
    },
  };
}
