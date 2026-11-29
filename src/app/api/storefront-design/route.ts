import { NextResponse } from "next/server";
import { createClient } from "../../../supabase/server";
import { normalizeStorefrontConfig } from "../../../lib/storefront/config";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const storeId = new URL(request.url).searchParams.get("storeId");
  if (!storeId) return NextResponse.json({ error: "Missing storeId" }, { status: 400 });
  const { data: store } = await supabase.from("stores").select("id").eq("id", storeId).eq("merchant_id", user.id).maybeSingle();
  if (!store) return NextResponse.json({ error: "Store not found" }, { status: 404 });
  const { data, error } = await supabase.from("storefront_designs").select("id,draft_config,published_config,draft_version,published_version,draft_theme_id,published_theme_id").eq("store_id", storeId).maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ design: data });
}

export async function PUT(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json() as { storeId?: string; config?: unknown; publish?: boolean; themeSlug?: string };
  if (!body.storeId) return NextResponse.json({ error: "Missing storeId" }, { status: 400 });
  const { data: store } = await supabase.from("stores").select("id").eq("id", body.storeId).eq("merchant_id", user.id).maybeSingle();
  if (!store) return NextResponse.json({ error: "Store not found" }, { status: 404 });
  const config = normalizeStorefrontConfig(body.config);
  const { data: existing, error: readError } = await supabase.from("storefront_designs").select("id,draft_theme_id,draft_version").eq("store_id", body.storeId).maybeSingle();
  if (readError) return NextResponse.json({ error: readError.message }, { status: 500 });
  if (!existing) return NextResponse.json({ error: "Storefront design record is missing. Apply the storefront design migration first." }, { status: 409 });
  const themeSlug = body.themeSlug === "editorial" ? "editorial" : "default";
  const { data: theme, error: themeError } = await supabase.from("themes").select("id").eq("slug", themeSlug).eq("is_active", true).maybeSingle();
  if (themeError || !theme) return NextResponse.json({ error: "The selected storefront theme is unavailable." }, { status: 400 });
  const update: Record<string, unknown> = { draft_config: config, draft_theme_id: theme.id, draft_version: (existing.draft_version ?? 0) + 1 };
  if (body.publish) {
    update.published_config = config;
    update.published_theme_id = theme.id;
    update.published_version = (existing.draft_version ?? 0) + 1;
    update.published_at = new Date().toISOString();
  }
  const { error } = await supabase.from("storefront_designs").update(update).eq("id", existing.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
