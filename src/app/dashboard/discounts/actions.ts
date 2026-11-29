"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "../../../supabase/server";

export type DiscountInput = {
  name: string;
  code: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
  appliesTo: "all" | "selected";
  productIds: string[];
  usageLimit: number | null;
  startsAt: string | null;
  endsAt: string | null;
};

async function getStoreContext() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "You must be logged in.", supabase: null, userId: null, storeId: null };
  const { data: profile } = await supabase.from("profiles").select("selected_store_id").eq("id", user.id).maybeSingle();
  if (!profile?.selected_store_id) return { error: "No active store was found.", supabase: null, userId: user.id, storeId: null };
  const { data: store } = await supabase.from("stores").select("id").eq("id", profile.selected_store_id).eq("merchant_id", user.id).maybeSingle();
  if (!store) return { error: "Store not found or access denied.", supabase: null, userId: user.id, storeId: null };
  return { error: null, supabase, userId: user.id, storeId: store.id };
}

export async function createDiscountCode(input: DiscountInput) {
  const context = await getStoreContext();
  if (context.error || !context.supabase || !context.userId || !context.storeId) return { success: false, error: context.error || "Unable to identify your store." };
  const name = input.name.trim();
  const code = input.code.trim().toUpperCase().replace(/\s+/g, "");
  const value = Number(input.discountValue);
  if (!name || !/^[A-Z0-9_-]{3,32}$/.test(code)) return { success: false, error: "Enter a name and a valid code (3–32 letters, numbers, hyphens or underscores)." };
  if (!Number.isFinite(value) || value <= 0 || (input.discountType === "percentage" && value > 100)) return { success: false, error: "Enter a valid discount amount." };
  if (input.appliesTo === "selected" && input.productIds.length === 0) return { success: false, error: "Select at least one product." };
  if (input.usageLimit !== null && (!Number.isInteger(input.usageLimit) || input.usageLimit < 1)) return { success: false, error: "Usage limit must be at least 1." };
  if (input.appliesTo === "selected") {
    const uniqueIds = [...new Set(input.productIds)];
    const { data: ownedProducts, error: productsError } = await context.supabase.from("products").select("id").eq("store_id", context.storeId).eq("merchant_id", context.userId).in("id", uniqueIds);
    if (productsError || (ownedProducts ?? []).length !== uniqueIds.length) return { success: false, error: "One or more selected products could not be found in this store." };
    input.productIds = uniqueIds;
  }
  const now = new Date();
  const start = input.startsAt ? new Date(input.startsAt) : null;
  const end = input.endsAt ? new Date(input.endsAt) : null;
  if ((start && Number.isNaN(start.getTime())) || (end && Number.isNaN(end.getTime()))) return { success: false, error: "Enter valid start and end dates." };
  if (start && end && end <= start) return { success: false, error: "End date must be after the start date." };
  const status = start && start > now ? "scheduled" : "active";
  const { error } = await context.supabase.from("discount_codes").insert({
    store_id: context.storeId, merchant_id: context.userId, name, code,
    discount_type: input.discountType, discount_value: value,
    applies_to: input.appliesTo, product_ids: input.appliesTo === "selected" ? input.productIds : [],
    usage_limit: input.usageLimit, starts_at: input.startsAt, ends_at: input.endsAt, status,
  });
  if (error) return { success: false, error: error.code === "23505" ? "This discount code already exists." : error.message };
  revalidatePath("/dashboard/discounts");
  return { success: true };
}

export async function updateDiscountCode(id: string, input: DiscountInput) {
  const context = await getStoreContext();
  if (context.error || !context.supabase || !context.userId || !context.storeId) return { success: false, error: context.error || "Unable to identify your store." };
  const name = input.name.trim();
  const code = input.code.trim().toUpperCase().replace(/\s+/g, "");
  const value = Number(input.discountValue);
  if (!name || !/^[A-Z0-9_-]{3,32}$/.test(code)) return { success: false, error: "Enter a name and a valid code (3–32 letters, numbers, hyphens or underscores)." };
  if (!Number.isFinite(value) || value <= 0 || (input.discountType === "percentage" && value > 100)) return { success: false, error: "Enter a valid discount amount." };
  if (input.appliesTo === "selected" && input.productIds.length === 0) return { success: false, error: "Select at least one product." };
  if (input.usageLimit !== null && (!Number.isInteger(input.usageLimit) || input.usageLimit < 1)) return { success: false, error: "Usage limit must be at least 1." };
  if (input.appliesTo === "selected") {
    const uniqueIds = [...new Set(input.productIds)];
    const { data: ownedProducts, error: productsError } = await context.supabase.from("products").select("id").eq("store_id", context.storeId).eq("merchant_id", context.userId).in("id", uniqueIds);
    if (productsError || (ownedProducts ?? []).length !== uniqueIds.length) return { success: false, error: "One or more selected products could not be found in this store." };
    input.productIds = uniqueIds;
  }
  const start = input.startsAt ? new Date(input.startsAt) : null;
  const end = input.endsAt ? new Date(input.endsAt) : null;
  if ((start && Number.isNaN(start.getTime())) || (end && Number.isNaN(end.getTime()))) return { success: false, error: "Enter valid start and end dates." };
  if (start && end && end <= start) return { success: false, error: "End date must be after the start date." };
  const { data: existingCode, error: existingError } = await context.supabase.from("discount_codes").select("status").eq("id", id).eq("store_id", context.storeId).eq("merchant_id", context.userId).maybeSingle();
  if (existingError || !existingCode) return { success: false, error: "Discount code not found or access denied." };
  const status = existingCode.status === "inactive" ? "inactive" : start && start > new Date() ? "scheduled" : "active";
  const { error } = await context.supabase.from("discount_codes").update({ name, code, discount_type: input.discountType, discount_value: value, applies_to: input.appliesTo, product_ids: input.appliesTo === "selected" ? input.productIds : [], usage_limit: input.usageLimit, starts_at: input.startsAt, ends_at: input.endsAt, status }).eq("id", id).eq("store_id", context.storeId).eq("merchant_id", context.userId);
  if (error) return { success: false, error: error.code === "23505" ? "This discount code already exists." : error.message };
  revalidatePath("/dashboard/discounts");
  return { success: true };
}

export async function setDiscountCodeStatus(id: string, status: "active" | "inactive") {
  const context = await getStoreContext();
  if (context.error || !context.supabase || !context.userId || !context.storeId) return { success: false, error: context.error || "Unable to identify your store." };
  const { error } = await context.supabase.from("discount_codes").update({ status }).eq("id", id).eq("store_id", context.storeId).eq("merchant_id", context.userId);
  if (error) return { success: false, error: error.message };
  revalidatePath("/dashboard/discounts");
  return { success: true };
}

export async function applyPriceAdjustment(input: { name: string; direction: "drop" | "increase"; type: "percentage" | "fixed"; value: number }) {
  const context = await getStoreContext();
  if (context.error || !context.supabase || !context.storeId) return { success: false, error: context.error || "Unable to identify your store." };
  const name = input.name.trim();
  const value = Number(input.value);
  if (!name || !Number.isFinite(value) || value <= 0 || (input.type === "percentage" && value > 100 && input.direction === "drop")) return { success: false, error: "Enter a valid adjustment name and amount. A percentage drop cannot exceed 100%." };
  const { data, error } = await context.supabase.rpc("apply_store_price_adjustment", {
    p_store_id: context.storeId, p_name: name, p_direction: input.direction, p_type: input.type, p_value: value,
  });
  if (error) return { success: false, error: error.message };
  revalidatePath("/dashboard/discounts");
  revalidatePath("/dashboard/products");
  revalidatePath("/my-store");
  return { success: true, id: data as string };
}

export async function revertPriceAdjustment(id: string) {
  const context = await getStoreContext();
  if (context.error || !context.supabase) return { success: false, error: context.error || "Unable to identify your store." };
  const { error } = await context.supabase.rpc("revert_store_price_adjustment", { p_adjustment_id: id });
  if (error) return { success: false, error: error.message };
  revalidatePath("/dashboard/discounts");
  revalidatePath("/dashboard/products");
  revalidatePath("/my-store");
  return { success: true };
}
