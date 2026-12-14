import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarDays, CreditCard, ExternalLink, ReceiptText } from "lucide-react";
import { createClient } from "../../../../supabase/server";
import { SettingsCard, SettingsHeader } from "../_components/settings-ui";

export const dynamic = "force-dynamic";

type PlanRow = { id: string; name: string; slug: string; description: string | null; monthly_price: number | string; currency: string; max_stores: number; max_products_per_store: number | null; custom_domains: boolean; analytics_level: string; vendtag: boolean; email_marketing: boolean };
type PriceRow = { id: string; plan_id: string; billing_interval: string; amount: number | string; discount_percent: number | string };
type PaymentRow = { id: string; payment_type: string; provider_reference: string; amount: number | string; currency: string; status: string; paid_at: string | null; created_at: string };
type HistoryRow = { id: string; event_type: string; notes: string | null; created_at: string; new_plan_snapshot: Record<string, unknown> | null };
const money = (amount: number | string, currency = "NGN") => new Intl.NumberFormat("en-NG", { style: "currency", currency, maximumFractionDigits: 0 }).format(Number(amount));
const intervalLabel: Record<string, string> = { monthly: "Monthly", quarterly: "Quarterly", biannually: "Every 6 months", annually: "Annually" };

export default async function SubscriptionsSettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: subscription, error: subscriptionError } = await supabase.from("merchant_subscriptions").select("id,status,billing_interval,current_period_start,current_period_end,cancel_at_period_end,payment_grace_period_ends_at,plan_id").eq("merchant_id", user.id).maybeSingle();
  if (subscriptionError) console.error("Subscription settings query failed:", subscriptionError.message);
  const [plansResult, pricesResult, paymentsResult, historyResult] = await Promise.all([
    supabase.from("subscription_plans").select("id,name,slug,description,monthly_price,currency,max_stores,max_products_per_store,custom_domains,analytics_level,vendtag,email_marketing").eq("is_active", true).order("sort_order"),
    supabase.from("subscription_prices").select("id,plan_id,billing_interval,amount,discount_percent").eq("is_active", true).order("interval_months"),
    subscription ? supabase.from("subscription_payments").select("id,payment_type,provider_reference,amount,currency,status,paid_at,created_at").eq("merchant_id", user.id).order("created_at", { ascending: false }).limit(20) : Promise.resolve({ data: [], error: null }),
    subscription ? supabase.from("subscription_history").select("id,event_type,notes,created_at,new_plan_snapshot").eq("merchant_subscription_id", subscription.id).order("created_at", { ascending: false }).limit(20) : Promise.resolve({ data: [], error: null }),
  ]);
  const plans = (plansResult.data ?? []) as PlanRow[];
  const prices = (pricesResult.data ?? []) as PriceRow[];
  const payments = (paymentsResult.data ?? []) as PaymentRow[];
  const history = (historyResult.data ?? []) as HistoryRow[];
  const currentPlan = plans.find((plan) => plan.id === subscription?.plan_id);
  const currentPrice = prices.find((price) => price.plan_id === subscription?.plan_id && price.billing_interval === (subscription?.billing_interval ?? "monthly"));
  const status = subscription?.status ?? "unknown";
  const statusStyle = status === "active" ? "bg-[#eaf8ef] text-[#28764b]" : status === "suspended" ? "bg-[#fff0f0] text-[#b33b3b]" : "bg-[#fff6e8] text-[#96621b]";
  return (
    <div className="mx-auto w-full max-w-[900px]">
      <SettingsHeader title="Subscriptions" description="View your current plan, billing period, subscription status and payment history." />
      <div className="space-y-5">
        <SettingsCard title="Current subscription" description="Your subscription applies across all stores under your merchant account." action={<span className={`rounded-full px-3 py-1 text-[12px] font-medium capitalize ${statusStyle}`}>{status.replaceAll("_", " ")}</span>}>
          {currentPlan ? <>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div><p className="text-[12px] text-[#888888]">Current plan</p><h2 className="mt-1 text-[24px] font-semibold tracking-[-0.03em] text-[#222222]">{currentPlan.name}</h2><p className="mt-1 text-[12px] text-[#777777]">{currentPlan.description || "Your Vendbaze subscription plan."}</p></div>
              <div className="text-left sm:text-right"><p className="text-[22px] font-semibold text-[#222222]">{currentPrice ? money(currentPrice.amount) : money(currentPlan.monthly_price)}<span className="text-[12px] font-normal text-[#888888]"> / {intervalLabel[subscription?.billing_interval ?? "monthly"]?.toLowerCase() ?? "month"}</span></p><p className="mt-1 text-[12px] text-[#888888]">{currentPrice && Number(currentPrice.discount_percent) > 0 ? `${currentPrice.discount_percent}% billing discount` : "Standard billing"}</p></div>
            </div>
            <div className="mt-5 grid gap-3 rounded-lg bg-[#fafafa] p-4 sm:grid-cols-2">
              <div className="flex items-center gap-2 text-[12px] text-[#666666]"><CalendarDays size={15} className="text-[#888888]" />{subscription?.current_period_end ? `Renews ${new Date(subscription.current_period_end).toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" })}` : "Billing period not yet scheduled"}</div>
              <div className="flex items-center gap-2 text-[12px] text-[#666666]"><CreditCard size={15} className="text-[#888888]" />{subscription?.cancel_at_period_end ? "Cancellation scheduled" : "Automatic renewal status managed by billing"}</div>
            </div>
            {subscription?.payment_grace_period_ends_at && <p className="mt-3 rounded-lg border border-[#f1d8ae] bg-[#fff9ee] px-3 py-2.5 text-[12px] leading-5 text-[#805b22]">Your payment grace period ends {new Date(subscription.payment_grace_period_ends_at).toLocaleString("en-NG")}.</p>}
          </> : <div className="py-5 text-center"><p className="text-[12px] text-[#777777]">We couldn't find an active subscription record for this account.</p></div>}
        </SettingsCard>
        <SettingsCard title="Available plans" description="Compare available plans and their included features.">
          <div className="grid gap-3 md:grid-cols-3">{plans.map((plan) => <article key={plan.id} className={`rounded-xl border p-4 ${plan.id === currentPlan?.id ? "border-[#f75221] bg-[#fffaf8]" : "border-[#eeeeee]"}`}><div className="flex items-center justify-between gap-2"><h3 className="text-[14px] font-semibold text-[#222222]">{plan.name}</h3>{plan.id === currentPlan?.id && <span className="rounded-full bg-[#fff1ec] px-2 py-1 text-[12px] font-medium text-[#f75221]">Current</span>}</div><p className="mt-2 text-[20px] font-semibold text-[#222222]">{money(plan.monthly_price, plan.currency)}<span className="text-[12px] font-normal text-[#888888]"> / month</span></p><p className="mt-2 min-h-10 text-[12px] leading-5 text-[#777777]">{plan.description || "Tools to grow your online store."}</p><ul className="mt-3 space-y-2 text-[12px] text-[#666666]"><li>{plan.max_stores} store{plan.max_stores === 1 ? "" : "s"}</li><li>{plan.max_products_per_store === null ? "Unlimited" : plan.max_products_per_store} products per store</li><li>{plan.custom_domains ? "Custom domains included" : "Vendbaze subdomain"}</li><li>{plan.analytics_level === "advanced" ? "Advanced analytics" : plan.analytics_level === "basic" ? "Basic analytics" : "Store analytics"}</li><li>{plan.vendtag ? "VendTag included" : "No VendTag"}</li><li>{plan.email_marketing ? "Email marketing included" : "No email marketing"}</li></ul><p className="mt-4 border-t border-[#eeeeee] pt-3 text-[12px] font-medium text-[#777777]">{plan.id === currentPlan?.id ? "Your current plan" : "To change plans, contact support."}</p></article>)}</div>
          <Link href="/dashboard/support" className="mt-4 inline-flex h-[36px] items-center gap-2 rounded-lg bg-[#f75221] px-4 text-[12px] font-semibold text-white transition hover:bg-[#e84618]">Request a plan change <ExternalLink size={14} /></Link>
        </SettingsCard>
        <SettingsCard title="Subscription activity" description="Recent plan changes and subscription events.">
          {history.length ? <div className="space-y-3">{history.map((entry) => <div key={entry.id} className="flex items-start justify-between gap-3 border-b border-[#f0f0f0] pb-3 last:border-0 last:pb-0"><div><p className="text-[12px] font-medium capitalize text-[#333333]">{entry.event_type.replaceAll("_", " ")}</p><p className="mt-1 text-[12px] leading-5 text-[#888888]">{entry.notes || (entry.new_plan_snapshot && typeof entry.new_plan_snapshot === "object" && "name" in entry.new_plan_snapshot ? String(entry.new_plan_snapshot.name) : "Subscription update")}</p></div><time className="shrink-0 text-[12px] text-[#999999]">{new Date(entry.created_at).toLocaleDateString("en-NG")}</time></div>)}</div> : <p className="py-3 text-[12px] text-[#888888]">No subscription activity recorded yet.</p>}
        </SettingsCard>
        <SettingsCard title="Billing history" description="Recent subscription payments and their payment references.">
          {payments.length ? <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left"><thead><tr className="border-b border-[#eeeeee] text-[12px] text-[#888888]"><th className="pb-3 pr-4 font-medium">Date</th><th className="pb-3 pr-4 font-medium">Description</th><th className="pb-3 pr-4 font-medium">Reference</th><th className="pb-3 pr-4 font-medium">Amount</th><th className="pb-3 font-medium">Status</th></tr></thead><tbody>{payments.map((payment) => <tr key={payment.id} className="border-b border-[#f0f0f0] last:border-0"><td className="py-3 pr-4 text-[12px] text-[#555555]">{new Date(payment.created_at).toLocaleDateString("en-NG")}</td><td className="py-3 pr-4 text-[12px] capitalize text-[#555555]">{payment.payment_type.replaceAll("_", " ")}</td><td className="max-w-[180px] truncate py-3 pr-4 text-[12px] text-[#777777]">{payment.provider_reference}</td><td className="py-3 pr-4 text-[12px] font-medium text-[#333333]">{money(payment.amount, payment.currency)}</td><td className="py-3"><span className={`rounded-full px-2.5 py-1 text-[12px] font-medium capitalize ${payment.status === "successful" ? "bg-[#eaf8ef] text-[#28764b]" : payment.status === "failed" ? "bg-[#fff0f0] text-[#b33b3b]" : "bg-[#f4f4f4] text-[#777777]"}`}>{payment.status}</span></td></tr>)}</tbody></table></div> : <div className="flex flex-col items-center py-8 text-center"><ReceiptText size={22} className="text-[#aaaaaa]" /><p className="mt-2 text-[12px] font-medium text-[#444444]">No billing history yet</p><p className="mt-1 text-[12px] text-[#888888]">Your subscription payments will appear here.</p></div>}
        </SettingsCard>
      </div>
    </div>
  );
}
