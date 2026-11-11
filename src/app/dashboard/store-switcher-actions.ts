
"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "../../supabase/server";

export async function selectStore(storeId: string) {
  if (!storeId) {
    return { error: "Please select a valid store." };
  }

  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: "Your session has expired. Please log in again." };
  }

  const { error } = await supabase.rpc("select_merchant_store", {
    requested_store_id: storeId,
  });

  if (error) {
    console.error("Store selection error:", error);
    return { error: "Unable to switch stores. Please try again." };
  }

  revalidatePath("/dashboard", "layout");

  return { success: true };
}

export async function setStoreMaintenanceMode(
  storeId: string,
  enabled: boolean
) {
  if (!storeId || typeof enabled !== "boolean") {
    return { error: "Invalid maintenance mode request." };
  }

  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: "Your session has expired. Please log in again." };
  }

  const { data, error } = await supabase
    .from("stores")
    .update({ maintenance_mode: enabled })
    .eq("id", storeId)
    .eq("merchant_id", user.id)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    console.error("Maintenance mode update error:", error);
    return { error: "Unable to update maintenance mode." };
  }

  revalidatePath("/dashboard", "layout");

  return { success: true };
}
