import { redirect } from "next/navigation";
import { createClient } from "../../../../supabase/server";
import UsersSettingsClient, { type StoreMember } from "./users-settings-client";

export const dynamic = "force-dynamic";

export default async function UsersSettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("selected_store_id").eq("id", user.id).maybeSingle();
  if (!profile?.selected_store_id) redirect("/dashboard/stores");
  const { data: store } = await supabase.from("stores").select("id,name").eq("id", profile.selected_store_id).eq("merchant_id", user.id).maybeSingle();
  if (!store) redirect("/dashboard/stores");
  const { data: members, error } = await supabase.from("store_members").select("id,email,role,status,created_at").eq("store_id", store.id).order("created_at", { ascending: false });
  if (error) console.error("Store members could not be loaded:", error.message);
  return <UsersSettingsClient storeId={store.id} storeName={store.name} members={(members ?? []) as StoreMember[]} />;
}
