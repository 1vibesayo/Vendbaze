
import { createClient } from "../../../../supabase/server";
import DomainsForm from "./domains-form";

export default async function DomainsSettingsPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("selected_store_id")
    .eq("id", user.id)
    .single();

  let store = null;

  if (profile?.selected_store_id) {
    const { data } = await supabase
      .from("stores")
      .select("id, name, slug")
      .eq("id", profile.selected_store_id)
      .eq("merchant_id", user.id)
      .single();

    store = data;
  }

  if (!store) {
    return (
      <div className="rounded-xl border border-[#EAEAEA] bg-white p-6">
        <h2 className="text-[16px] font-semibold text-[#222222]">
          No store selected
        </h2>
        <p className="mt-2 text-[14px] text-[#777777]">
          Select a store before managing its domain settings.
        </p>
      </div>
    );
  }

  const canUseCustomDomains = true;

  const initialDomain = null;

  return (
    <div className="mx-auto w-full max-w-[720px]">
      <div className="mb-7">
        <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-[#171717]">
          Domains
        </h1>

        <p className="mt-1.5 max-w-[640px] text-[13px] leading-6 text-[#777777]">
          Connect a custom domain to give your storefront a
          professional, recognizable web address.
        </p>
      </div>

      <DomainsForm
        store={store}
        initialDomain={initialDomain}
        canUseCustomDomains={canUseCustomDomains}
      />
    </div>
  );
}
