
import { NextResponse } from "next/server";
import { createClient } from "../../../../supabase/server";

export const dynamic = "force-dynamic";

type ManualOption = {
  id: string;
  name: string;
  state: string;
  amount: number;
  enabled: boolean;
};

type LogisticsSettings = {
  selected_method: "manual" | "automatic";
  pickup: {
    enabled: boolean;
    location_name: string;
    address: string;
    state: string;
    city: string;
    instructions: string;
  };
  manual: {
    enabled: boolean;
    options: ManualOption[];
  };
  automatic: {
    enabled: boolean;
    selected_couriers: string[];
  };
};

const defaultSettings: LogisticsSettings = {
  selected_method: "manual",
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

async function getMerchantStore() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: "Unauthorized", status: 401 as const };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("selected_store_id")
    .eq("id", user.id)
    .single();

  if (profileError || !profile?.selected_store_id) {
    return {
      error: "No selected store found.",
      status: 400 as const,
    };
  }

  const { data: store, error: storeError } = await supabase
    .from("stores")
    .select("id")
    .eq("id", profile.selected_store_id)
    .eq("merchant_id", user.id)
    .single();

  if (storeError || !store) {
    return { error: "Store not found.", status: 404 as const };
  }

  return { supabase, user, store };
}

export async function GET() {
  const context = await getMerchantStore();

  if ("error" in context) {
    return NextResponse.json(
      { error: context.error },
      { status: context.status }
    );
  }

  const { supabase, user, store } = context;

  const { data, error } = await supabase
    .from("store_logistics_settings")
    .select("settings")
    .eq("store_id", store.id)
    .eq("merchant_id", user.id)
    .maybeSingle();

  if (error) {
    console.error("Logistics settings fetch error:", error);

    return NextResponse.json(
      { error: "Unable to load Logistics settings." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    settings: data?.settings ?? defaultSettings,
  });
}

export async function PUT(request: Request) {
  const context = await getMerchantStore();

  if ("error" in context) {
    return NextResponse.json(
      { error: context.error },
      { status: context.status }
    );
  }

  const { supabase, user, store } = context;

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 }
    );
  }

  if (
    typeof body !== "object" ||
    body === null ||
    !("settings" in body)
  ) {
    return NextResponse.json(
      { error: "Missing Logistics settings." },
      { status: 400 }
    );
  }

  const raw = (body as { settings: unknown }).settings;

  if (typeof raw !== "object" || raw === null) {
    return NextResponse.json(
      { error: "Invalid Logistics settings." },
      { status: 400 }
    );
  }

  const input = raw as Partial<LogisticsSettings>;

  if (
    input.selected_method !== "manual" &&
    input.selected_method !== "automatic"
  ) {
    return NextResponse.json(
      { error: "Invalid delivery method." },
      { status: 400 }
    );
  }

  if (
    !input.pickup ||
    typeof input.pickup.enabled !== "boolean" ||
    !input.manual ||
    typeof input.manual.enabled !== "boolean" ||
    !Array.isArray(input.manual.options) ||
    !input.automatic ||
    typeof input.automatic.enabled !== "boolean" ||
    !Array.isArray(input.automatic.selected_couriers)
  ) {
    return NextResponse.json(
      { error: "Invalid Logistics configuration." },
      { status: 400 }
    );
  }

  const cleanOptions: ManualOption[] = [];

  for (const item of input.manual.options) {
    if (
      typeof item !== "object" ||
      item === null ||
      !("id" in item) ||
      !("name" in item) ||
      !("state" in item) ||
      !("amount" in item)
    ) {
      continue;
    }

    const option = item as ManualOption;

    if (
      typeof option.id !== "string" ||
      typeof option.name !== "string" ||
      typeof option.state !== "string" ||
      !Number.isFinite(Number(option.amount)) ||
      Number(option.amount) <= 0
    ) {
      continue;
    }

    cleanOptions.push({
      id: option.id,
      name: option.name.trim(),
      state: option.state.trim(),
      amount: Number(option.amount),
      enabled: option.enabled !== false,
    });
  }

  const selectedCouriers = input.automatic.selected_couriers.filter(
    (code): code is string =>
      typeof code === "string" && code.trim().length > 0
  );

  const cleanSettings: LogisticsSettings = {
    selected_method: input.selected_method,
    pickup: {
      enabled: input.pickup.enabled,
      location_name: String(input.pickup.location_name || "").trim(),
      address: String(input.pickup.address || "").trim(),
      state: String(input.pickup.state || "").trim(),
      city: String(input.pickup.city || "").trim(),
      instructions: String(input.pickup.instructions || "").trim(),
    },
    manual: {
      enabled: input.manual.enabled,
      options: cleanOptions,
    },
    automatic: {
      enabled: input.automatic.enabled,
      selected_couriers: [...new Set(selectedCouriers)],
    },
  };

  if (
    cleanSettings.pickup.enabled &&
    (
      !cleanSettings.pickup.address ||
      !cleanSettings.pickup.state ||
      !cleanSettings.pickup.city
    )
  ) {
    return NextResponse.json(
      { error: "Complete the required pickup address fields." },
      { status: 400 }
    );
  }

  if (
    cleanSettings.selected_method === "manual" &&
    cleanSettings.manual.enabled &&
    !cleanSettings.manual.options.some((option) => option.enabled)
  ) {
    return NextResponse.json(
      { error: "Add at least one enabled manual delivery option." },
      { status: 400 }
    );
  }

  if (
    cleanSettings.selected_method === "automatic" &&
    cleanSettings.automatic.enabled &&
    cleanSettings.automatic.selected_couriers.length === 0
  ) {
    return NextResponse.json(
      { error: "Select at least one courier." },
      { status: 400 }
    );
  }

  const { error } = await supabase
    .from("store_logistics_settings")
    .upsert(
      {
        store_id: store.id,
        merchant_id: user.id,
        settings: cleanSettings,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "store_id" }
    );

  if (error) {
    console.error("Logistics settings save error:", error);

    return NextResponse.json(
      { error: "Unable to save Logistics settings." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    success: true,
    settings: cleanSettings,
  });
}
