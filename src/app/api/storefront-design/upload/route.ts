import { NextResponse } from "next/server";
import { createClient } from "../../../../supabase/server";

export const runtime = "nodejs";
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const form = await request.formData();
  const file = form.get("file");
  const storeId = String(form.get("storeId") ?? "");
  const target = String(form.get("target") ?? "");
  if (!(file instanceof File) || !storeId || !["logo", "hero"].includes(target)) return NextResponse.json({ error: "Invalid upload." }, { status: 400 });
  if (!file.type.startsWith("image/") || file.size > 8 * 1024 * 1024) return NextResponse.json({ error: "Upload an image up to 8 MB." }, { status: 400 });
  const { data: store } = await supabase.from("stores").select("id").eq("id", storeId).eq("merchant_id", user.id).maybeSingle();
  if (!store) return NextResponse.json({ error: "Store not found." }, { status: 404 });
  const extension = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const path = `${storeId}/${target}/${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage.from("storefront-assets").upload(path, file, { contentType: file.type, upsert: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const { data } = supabase.storage.from("storefront-assets").getPublicUrl(path);
  return NextResponse.json({ url: data.publicUrl });
}
