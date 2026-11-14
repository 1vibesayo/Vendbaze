
import { redirect } from "next/navigation";
import { createClient } from "../../../supabase/server";
import LogisticsClient from "./logistics-client";

export const dynamic = "force-dynamic";

const defaultSettings = {
  selected_method: "manual" as const,
  pickup: {
    enabled: false,
    location_name: "",
    address: "",
    state: "",
    city: "",
    instructions: "",
  },
  manual: {
    enabled: false,
    options: [],
  },
  automatic: {
    enabled: false,
    selected_couriers: [],
  },
};

export default async function LogisticsPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("selected_store_id")
    .eq("id", user.id)
    .single();

  if (!profile?.selected_store_id) {
    return (
      <div className="p-6">
        <h1 className="text-xl font-semibold text-[#171717]">
          Logistics
        </h1>
        <p className="mt-2 text-sm text-[#777777]">
          Select a store to manage its delivery settings.
        </p>
      </div>
    );
  }

  const { data: store } = await supabase
    .from("stores")
    .select("id")
    .eq("id", profile.selected_store_id)
    .eq("merchant_id", user.id)
    .single();

  if (!store) {
    redirect("/dashboard");
  }

  const { data } = await supabase
    .from("store_logistics_settings")
    .select("settings")
    .eq("store_id", store.id)
    .eq("merchant_id", user.id)
    .maybeSingle();

  return (
    <LogisticsClient
      initialSettings={data?.settings ?? defaultSettings}
    />
  );
}
