import { redirect } from "next/navigation";
import { createClient } from "../../../supabase/server";
import AnalyticsClient from "./analytics-client";

export const dynamic = "force-dynamic";

export default async function AnalyticsPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("selected_store_id")
    .eq("id", user.id)
    .single();

  if (!profile?.selected_store_id) {
    return (
      <div className="flex min-h-[420px] items-center justify-center">
        <div className="max-w-sm text-center">
          <h1 className="text-lg font-semibold text-[#171717]">
            Select a store
          </h1>
          <p className="mt-2 text-[13px] leading-6 text-[#737373]">
            Select a store from your dashboard to view its analytics.
          </p>
        </div>
      </div>
    );
  }

  const { data: store } = await supabase
    .from("stores")
    .select("id, name, slug")
    .eq("id", profile.selected_store_id)
    .eq("merchant_id", user.id)
    .single();

  if (!store) redirect("/dashboard");

  return (
    <AnalyticsClient
      storeId={store.id}
      storeName={store.name}
      storeSlug={store.slug}
    />
  );
}