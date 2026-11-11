
import { Store } from "lucide-react";
import { notFound, redirect } from "next/navigation";
import { createClient } from "../../../../../supabase/server";
import StoreSettingsForm from "./settings-form";

type PageProps = {
  params: Promise<{
    storeId: string;
  }>;
};

export default async function Page({ params }: PageProps) {
  const { storeId } = await params;

  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const { data: store, error } = await supabase
    .from("stores")
    .select("id, name, slug, description, status")
    .eq("id", storeId)
    .eq("merchant_id", user.id)
    .maybeSingle();

  if (error) {
    console.error("Store settings fetch error:", error);
    throw new Error("Unable to load store settings.");
  }

  if (!store) {
    notFound();
  }

  return (
    <div className="mx-auto w-full max-w-[720px]">
      <div className="mt-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#fff3ef] text-[#F75221]">
            <Store size={20} strokeWidth={1.7} />
          </div>

          <div className="min-w-0">
            <h1 className="truncate text-[20px] font-bold tracking-tight text-[#171717]">
              {store.name}
            </h1>
          </div>
        </div>
      </div>

      <div className="mt-7 max-w-[680px] rounded-xl border border-[#eaeaea] bg-white p-5 sm:p-6">
        <div className="border-b border-[#eeeeee] pb-5">
          <h2 className="text-[14px] font-semibold text-[#222222]">
            General information
          </h2>

          <p className="mt-1 text-[12px] leading-5 text-[#888888]">
            Update your store name, storefront address and description.
          </p>
        </div>

        <StoreSettingsForm
          storeId={store.id}
          initialName={store.name}
          initialSlug={store.slug}
          initialDescription={store.description || ""}
        />
      </div>

      <div className="mt-5 max-w-[680px] rounded-xl border border-[#eaeaea] bg-white p-5 sm:p-6">
        <h2 className="text-[14px] font-semibold text-[#222222]">
          Your storefront address
        </h2>

        <p className="mt-2 text-[12px] leading-5 text-[#888888]">
          Your store will be accessible through its Vendbaze subdomain.
          Changing the URL may affect links you&apos;ve previously shared.
        </p>

        <div className="mt-4 flex items-center gap-2 rounded-lg bg-[#f8f8f8] px-4 py-3">
          <span className="text-[12px] text-[#777777]">
            https://
          </span>

          <span className="min-w-0 truncate text-[12px] font-medium text-[#333333]">
            {store.slug}.vendbaze.com
          </span>
        </div>
      </div>
    </div>
  );
}
