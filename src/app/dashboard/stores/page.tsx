
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowUpRight,
  Globe,
  Store,
  Plus,
} from "lucide-react";
import { createClient } from "../../../supabase/server";

export default async function StoresPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  // Get the merchant's currently selected store.
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("selected_store_id")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    console.error("Unable to fetch selected store:", profileError);
    throw new Error("Unable to load your store.");
  }

  let selectedStore = null;

  if (profile?.selected_store_id) {
    const { data: store, error: storeError } = await supabase
      .from("stores")
      .select(
        "id, name, slug, description, logo_url, status, maintenance_mode, created_at"
      )
      .eq("id", profile.selected_store_id)
      .eq("merchant_id", user.id)
      .maybeSingle();

    if (storeError) {
      console.error("Unable to fetch store:", storeError);
      throw new Error("Unable to load your store.");
    }

    selectedStore = store;
  }

  // Handle merchants who have not created a store yet.
  if (!selectedStore) {
    const { data: stores, error: storesError } = await supabase
      .from("stores")
      .select(
        "id, name, slug, description, logo_url, status, maintenance_mode, created_at"
      )
      .eq("merchant_id", user.id)
      .order("created_at", { ascending: true })
      .limit(1);

    if (storesError) {
      console.error("Unable to fetch merchant stores:", storesError);
      throw new Error("Unable to load your stores.");
    }

    selectedStore = stores?.[0] ?? null;

    // Persist the first available store as the selected store.
    if (selectedStore) {
      const { error: selectionError } = await supabase.rpc(
        "select_merchant_store",
        {
          requested_store_id: selectedStore.id,
        }
      );

      if (selectionError) {
        console.error("Unable to select default store:", selectionError);
      }
    }
  }

  if (!selectedStore) {
    return (
      <div className="mx-auto w-full max-w-[1100px]">
        <div>
          <h1 className="text-[20px] font-bold tracking-tight text-[#171717]">
            My Store
          </h1>

          <p className="mt-1 text-[12px] text-[#888888]">
            Manage your storefront and store information.
          </p>
        </div>

        <div className="mt-7 flex min-h-[320px] flex-col items-center justify-center rounded-xl border border-dashed border-[#dddddd] bg-white px-5 py-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#fff3ef] text-[#F75221]">
            <Store size={25} strokeWidth={1.7} />
          </div>

          <h2 className="mt-5 text-[15px] font-semibold text-[#222222]">
            You haven&apos;t created a store yet
          </h2>

          <p className="mt-2 max-w-[300px] text-[12px] leading-5 text-[#888888]">
            Create your first store to start setting up your online storefront.
          </p>

          <Link
            href="/dashboard/stores/new"
            className="mt-5 flex h-[41px] w-fit items-center gap-2 rounded-lg bg-[#F75221] px-5 text-[12px] font-semibold text-white transition hover:bg-[#e84619]"
          >
            <Plus size={16} />
            Create store
          </Link>
        </div>
      </div>
    );
  }

  const statusStyles: Record<string, string> = {
    published: "bg-[#eaf8ef] text-[#21834a]",
    draft: "bg-[#fff5e8] text-[#b7791f]",
    suspended: "bg-[#fff0ef] text-[#d94841]",
  };

  const statusLabel =
    selectedStore.status.charAt(0).toUpperCase() +
    selectedStore.status.slice(1);

  return (
    <div className="mx-auto w-full max-w-[1100px]">
      {/* Page heading */}
      <div>
        <h1 className="text-[20px] font-bold tracking-tight text-[#171717]">
          My Store
        </h1>

        <p className="mt-1 text-[12px] text-[#888888]">
          Manage your storefront and store information.
        </p>
      </div>

      {/* Selected store profile */}
      <div className="mt-7 rounded-xl border border-[#eaeaea] bg-white p-5 sm:p-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            {/* Store logo */}
            {selectedStore.logo_url ? (
              <Image
                src={selectedStore.logo_url}
                alt={`${selectedStore.name} logo`}
                width={76}
                height={76}
                unoptimized
                className="h-[76px] w-[76px] shrink-0 rounded-xl border border-[#eeeeee] object-cover"
              />
            ) : (
              <div className="flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-xl border border-[#eeeeee] bg-[#fff3ef] text-[#F75221]">
                <Store size={30} strokeWidth={1.6} />
              </div>
            )}

            {/* Store information */}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate text-[17px] font-bold text-[#222222]">
                  {selectedStore.name}
                </h2>

                <span
                  className={`rounded-full px-2.5 py-1 text-[12px] font-medium ${
                    statusStyles[selectedStore.status] ??
                    "bg-[#f3f3f3] text-[#777777]"
                  }`}
                >
                  {statusLabel}
                </span>
              </div>

              <a
                href={`https://${selectedStore.slug}.vendbaze.com`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 flex w-fit items-center gap-1.5 text-[12px] text-[#888888] transition hover:text-[#F75221]"
              >
                <Globe size={14} />
                <span className="truncate">
                  {selectedStore.slug}.vendbaze.com
                </span>
                <ArrowUpRight size={13} />
              </a>
            </div>
          </div>

          {/* Manage store */}
          <Link
            href={`/dashboard/stores/${selectedStore.id}/settings`}
            className="flex h-[41px] w-fit shrink-0 items-center justify-center rounded-lg bg-[#F75221] px-5 text-[12px] font-semibold text-white transition hover:bg-[#e84619]"
          >
            Manage Store
          </Link>
        </div>

        {selectedStore.description && (
          <div className="mt-6 border-t border-[#eeeeee] pt-5">
            <p className="text-[12px] font-semibold text-[#555555]">
              Store description
            </p>

            <p className="mt-2 text-[12px] leading-6 text-[#888888]">
              {selectedStore.description}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
