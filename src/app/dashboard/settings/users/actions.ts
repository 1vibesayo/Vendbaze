"use server";

import { revalidatePath } from "next/cache";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "../../../../supabase/server";

export type StaffRole = "admin" | "manager" | "staff";

function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createSupabaseClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

async function getOwnerStore(storeId: string) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { supabase, user: null, error: "Your session has expired. Please sign in again." };
  const { data: store } = await supabase.from("stores").select("id").eq("id", storeId).eq("merchant_id", user.id).maybeSingle();
  if (!store) return { supabase, user, error: "Store not found or you do not have permission to manage its users." };
  return { supabase, user, error: null };
}

export async function inviteStoreUser(input: { storeId: string; email: string; role: StaffRole }) {
  const email = input.email.trim().toLowerCase();
  if (!input.storeId || !/^\S+@\S+\.\S+$/.test(email)) return { success: false, message: "Enter a valid email address." };
  if (!["admin", "manager", "staff"].includes(input.role)) return { success: false, message: "Select a valid access role." };
  const { supabase, user, error } = await getOwnerStore(input.storeId);
  if (error || !user) return { success: false, message: error ?? "Unable to verify your account." };
  if (email === user.email?.toLowerCase()) return { success: false, message: "You already own this store." };
  const admin = createAdminClient();
  if (!admin) return { success: false, message: "Staff invitations require SUPABASE_SERVICE_ROLE_KEY to be configured on the server." };
  const { data: existing } = await supabase.from("store_members").select("id,status").eq("store_id", input.storeId).eq("email", email).maybeSingle();
  if (existing) return { success: false, message: existing.status === "active" ? "This person already has access to the store." : "An invitation has already been sent to this email." };

  const redirectTo = "https://vendbaze.com/auth/callback?next=/dashboard";
  const { data: invited, error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, {
    redirectTo,
    data: { invited_store_id: input.storeId, invited_by: user.id, store_role: input.role },
  });
  if (inviteError || !invited.user) {
    console.error("Store staff invitation failed:", inviteError);
    return { success: false, message: inviteError?.message ?? "Unable to send the invitation." };
  }

  const { error: insertError } = await admin.from("store_members").insert({
    store_id: input.storeId,
    user_id: invited.user.id,
    email,
    role: input.role,
    status: "invited",
    invited_by: user.id,
    permissions: rolePermissions(input.role),
  });
  if (insertError) {
    console.error("Store member record creation failed:", insertError);
    return { success: false, message: "The invitation email was sent, but access could not be recorded. Contact support before sending another invitation." };
  }
  revalidatePath("/dashboard/settings/users");
  return { success: true, message: `Invitation sent to ${email}.` };
}

function rolePermissions(role: StaffRole) {
  if (role === "admin") return { manage_store: true, manage_products: true, manage_orders: true, view_analytics: true, manage_settings: true };
  if (role === "manager") return { manage_store: false, manage_products: true, manage_orders: true, view_analytics: true, manage_settings: false };
  return { manage_store: false, manage_products: false, manage_orders: true, view_analytics: false, manage_settings: false };
}

export async function updateStoreUserRole(input: { storeId: string; memberId: string; role: StaffRole }) {
  if (!["admin", "manager", "staff"].includes(input.role)) return { success: false, message: "Select a valid role." };
  const { supabase, user, error } = await getOwnerStore(input.storeId);
  if (error || !user) return { success: false, message: error ?? "Unable to verify your account." };
  const { error: updateError } = await supabase.from("store_members").update({ role: input.role, permissions: rolePermissions(input.role) }).eq("id", input.memberId).eq("store_id", input.storeId);
  if (updateError) return { success: false, message: "Unable to update this user's role." };
  revalidatePath("/dashboard/settings/users");
  return { success: true, message: "User access role updated." };
}

export async function removeStoreUser(input: { storeId: string; memberId: string }) {
  const { supabase, user, error } = await getOwnerStore(input.storeId);
  if (error || !user) return { success: false, message: error ?? "Unable to verify your account." };
  const { error: deleteError } = await supabase.from("store_members").delete().eq("id", input.memberId).eq("store_id", input.storeId);
  if (deleteError) return { success: false, message: "Unable to remove this user." };
  revalidatePath("/dashboard/settings/users");
  return { success: true, message: "User access has been removed." };
}
