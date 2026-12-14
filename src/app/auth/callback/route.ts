
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "../../../supabase/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);

  const code = searchParams.get("code");
  const requestedNext = searchParams.get("next");

  const safeNext =
    requestedNext &&
    requestedNext.startsWith("/") &&
    !requestedNext.startsWith("//")
      ? requestedNext
      : null;

  if (!code) {
    return NextResponse.redirect(
      new URL("/login?error=authentication", origin)
    );
  }

  const supabase = await createClient();

  const { error: exchangeError } =
    await supabase.auth.exchangeCodeForSession(code);

  if (exchangeError) {
    return NextResponse.redirect(
      new URL("/login?error=authentication", origin)
    );
  }

  const {
    data: { user: authenticatedUser },
  } = await supabase.auth.getUser();

  if (authenticatedUser) {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (supabaseUrl && serviceRoleKey) {
      const admin = createAdminClient(supabaseUrl, serviceRoleKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      await admin
        .from("store_members")
        .update({ status: "active", updated_at: new Date().toISOString() })
        .eq("user_id", authenticatedUser.id)
        .eq("status", "invited");
    }
  }

  // Preserve explicit destinations such as password recovery.
  if (safeNext && safeNext !== "/dashboard") {
    return NextResponse.redirect(new URL(safeNext, origin));
  }

  // Determine whether this user has completed onboarding.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(
      new URL("/login?error=authentication", origin)
    );
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("onboarding_completed_at")
    .eq("id", user.id)
    .maybeSingle();

  // Fail safely: users without a confirmed onboarding status must
  // complete plan selection before accessing the dashboard.
  if (profileError || !profile?.onboarding_completed_at) {
    return NextResponse.redirect(new URL("/subscriptions", origin));
  }

  return NextResponse.redirect(new URL("/dashboard", origin));
}
