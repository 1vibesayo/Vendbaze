import { redirect } from "next/navigation";
import { createClient } from "../../../../supabase/server";
import DomainsForm, { type DomainVerification } from "./domains-form";

export const dynamic = "force-dynamic";

export default async function DomainsSettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("selected_store_id").eq("id", user.id).maybeSingle();
  if (!profile?.selected_store_id) redirect("/dashboard/stores");
  const { data: store, error } = await supabase.from("stores").select("id,name,slug,custom_domain,custom_domain_status,custom_domain_verification").eq("id", profile.selected_store_id).eq("merchant_id", user.id).maybeSingle();
  if (error || !store) redirect("/dashboard/stores");
  const { data: subscription } = await supabase.from("merchant_subscriptions").select("plan_id").eq("merchant_id", user.id).maybeSingle();
  let canUseCustomDomains = false;
  if (subscription?.plan_id) {
    const { data: plan } = await supabase.from("subscription_plans").select("custom_domains").eq("id", subscription.plan_id).maybeSingle();
    canUseCustomDomains = Boolean(plan?.custom_domains);
  }
  return <DomainsForm store={{ id: store.id, name: store.name, slug: store.slug }} initialDomain={store.custom_domain ? { hostname: store.custom_domain, status: store.custom_domain_status ?? "pending" } : null} initialVerification={(store.custom_domain_verification ?? null) as DomainVerification | null} canUseCustomDomains={canUseCustomDomains} />;
}
