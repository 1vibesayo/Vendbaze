
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "../../supabase/server";
import { createClient as createSupabaseAdminClient } from "@supabase/supabase-js";
import DashboardBreadcrumb from "./dashboard-breadcrumb";
import UserMenu from "./user-menu";
import NotificationsDrawer from "./notifications-drawer";
import MobileSidebar from "./mobile-sidebar";
import DashboardSidebar from "./dashboard-sidebar";
import {
  DashboardDesktopHeader,
  DashboardMain,
} from "./dashboard-route-layout";

function DashboardLoading() {
  return (
    <div className="min-h-dvh bg-white">
      <div className="hidden h-dvh w-[223px] border-r border-[#eeeeee] bg-white lg:fixed lg:block" />

      <div className="lg:pl-[223px]">
        <div className="fixed inset-x-0 top-0 z-40 h-[64px] border-b border-[#eeeeee] bg-white lg:left-[223px] lg:h-[56px]" />

        <main className="mx-auto w-full max-w-[1440px] space-y-6 bg-white px-4 pb-8 pt-[88px] sm:px-6 lg:px-8 lg:pt-[80px]">
          <div className="h-8 w-64 animate-pulse rounded-lg bg-[#eaeaea]" />
          <div className="h-3 w-80 max-w-full animate-pulse rounded bg-[#eaeaea]" />
          <div className="h-56 animate-pulse rounded-2xl bg-[#eaeaea]" />

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="h-32 animate-pulse rounded-xl bg-[#eaeaea]" />
            <div className="h-32 animate-pulse rounded-xl bg-[#eaeaea]" />
            <div className="h-32 animate-pulse rounded-xl bg-[#eaeaea]" />
            <div className="h-32 animate-pulse rounded-xl bg-[#eaeaea]" />
          </div>
        </main>
      </div>
    </div>
  );
}

async function DashboardShell({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await connection();

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  if (user.email && !user.email_confirmed_at) {
    redirect(`/verify-email?email=${encodeURIComponent(user.email)}`);
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("onboarding_completed_at, avatar_url, selected_store_id")
    .eq("id", user.id)
    .maybeSingle();

  if (error) {
    throw new Error("Unable to verify your account access.");
  }

  const adminUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const adminKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const admin = adminUrl && adminKey
    ? createSupabaseAdminClient(adminUrl, adminKey, { auth: { persistSession: false, autoRefreshToken: false } })
    : null;

  // Staff invitations create a store membership, not a merchant subscription.
  // Let accepted staff enter the dashboard without completing merchant onboarding.
  let staffStoreIds: string[] = [];
  if (!profile?.onboarding_completed_at && admin) {
    const { data: memberships } = await admin
      .from("store_members")
      .select("store_id")
      .eq("user_id", user.id)
      .eq("status", "active");
    staffStoreIds = (memberships ?? []).map((item) => item.store_id);
  }

  if (!profile?.onboarding_completed_at && staffStoreIds.length === 0) {
    redirect("/subscriptions");
  }

  const { data: ownedStores, error: storesError } = await supabase
    .from("stores")
    .select("id, name, slug, logo_url, maintenance_mode")
    .eq("merchant_id", user.id)
    .order("created_at", { ascending: true });

  if (storesError) {
    console.error("Unable to load merchant stores:", storesError);
    throw new Error("Unable to load your stores.");
  }

  let storeList = ownedStores ?? [];
  if (storeList.length === 0 && staffStoreIds.length > 0 && admin) {
    const { data: staffStores, error: staffStoresError } = await admin
      .from("stores")
      .select("id, name, slug, logo_url, maintenance_mode")
      .in("id", staffStoreIds)
      .order("created_at", { ascending: true });
    if (staffStoresError) throw new Error("Unable to load your assigned store.");
    storeList = staffStores ?? [];
  }

  let selectedStoreId = profile?.selected_store_id ?? null;
  if (staffStoreIds.length > 0 && !storeList.some((store) => store.id === selectedStoreId)) {
    selectedStoreId = staffStoreIds[0];
    if (admin) {
      await admin.from("profiles").update({ selected_store_id: selectedStoreId }).eq("id", user.id);
    }
  }

  const selectedStoreExists = storeList.some(
    (store) => store.id === selectedStoreId
  );

  if (!selectedStoreExists) {
    selectedStoreId = storeList[0]?.id ?? null;

    if (selectedStoreId && !staffStoreIds.includes(selectedStoreId)) {
      const { error: selectionError } = await supabase.rpc(
        "select_merchant_store",
        { requested_store_id: selectedStoreId }
      );
      if (selectionError) {
        console.error("Unable to set default store:", selectionError);
        throw new Error("Unable to select your default store.");
      }
    } else if (selectedStoreId && admin) {
      await admin.from("profiles").update({ selected_store_id: selectedStoreId }).eq("id", user.id);
    }
  }

  const [
    { data: initialNotifications, error: notificationsError },
    { count: initialUnreadCount, error: unreadCountError },
  ] = await Promise.all([
    supabase
      .from("notifications")
      .select(
        "id, type, title, message, action_url, read_at, created_at"
      )
      .eq("merchant_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50),

    supabase
      .from("notifications")
      .select("*", { count: "exact", head: true })
      .eq("merchant_id", user.id)
      .is("read_at", null),
  ]);

  if (notificationsError || unreadCountError) {
    console.error("Unable to load dashboard notifications:", {
      notificationsError,
      unreadCountError,
    });
  }

  const fullName =
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    user.email?.split("@")[0] ||
    "Merchant";

  const initials = fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part: string) => part[0]?.toUpperCase())
    .join("");

  const avatarUrl =
    profile?.avatar_url ||
    user.user_metadata?.avatar_url ||
    user.user_metadata?.picture ||
    null;

  const notifications = initialNotifications ?? [];
  const unreadCount = initialUnreadCount ?? 0;

  return (
    <DashboardSidebar
      stores={storeList}
      selectedStoreId={selectedStoreId}
    >
      <div className="min-h-dvh bg-white text-[#171717]">
        {/* Mobile header */}
        <header className="fixed inset-x-0 top-0 z-40 border-b border-[#eeeeee] bg-white lg:hidden">
          <div className="flex h-[64px] items-center justify-between px-4">
            <div className="flex min-w-0 items-center gap-1">
              <MobileSidebar
                stores={storeList}
                selectedStoreId={selectedStoreId}
              />

              <Link href="/dashboard" aria-label="Vendbaze dashboard">
                <Image
                  src="/vendbaze-logo.png"
                  alt="Vendbaze"
                  width={160}
                  height={44}
                  priority
                  className="h-auto w-[112px]"
                />
              </Link>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              <NotificationsDrawer
                initialNotifications={notifications}
                initialUnreadCount={unreadCount}
              />

              <UserMenu initials={initials} avatarUrl={avatarUrl} />
            </div>
          </div>

          <div className="px-4">
            <DashboardBreadcrumb />
          </div>
        </header>

        {/* Desktop header */}
        <DashboardDesktopHeader>
          <DashboardBreadcrumb />

          <div className="flex items-center gap-5">
            <NotificationsDrawer
              initialNotifications={notifications}
              initialUnreadCount={unreadCount}
            />

            <UserMenu initials={initials} avatarUrl={avatarUrl} />
          </div>
        </DashboardDesktopHeader>

        {/* Dashboard page content */}
        <DashboardMain>{children}</DashboardMain>
      </div>
    </DashboardSidebar>
  );
}

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <DashboardShell>{children}</DashboardShell>
    </Suspense>
  );
}
