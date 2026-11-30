
"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, LoaderCircle, LockKeyhole } from "lucide-react";
import { createClient } from "../../supabase/client";

type BillingInterval = "monthly" | "quarterly" | "annually";

type Plan = {
  id: string;
  name: string;
  slug: string;
  monthly_price: number;
  currency: string;
  max_stores: number | null;
  max_products_per_store: number | null;
  max_theme_choices: number | null;
  whatsapp_checkout: boolean;
  custom_domains: boolean;
  facebook_pixel: boolean;
  analytics_level: string;
  product_video_uploads: boolean;
  vendtag: boolean;
  email_marketing: boolean;
  is_active: boolean;
};

type SubscriptionPrice = {
  id: string;
  plan_id: string;
  billing_interval: BillingInterval;
  interval_months: number;
  amount: number;
  discount_percent: number;
  currency: string;
  is_active: boolean;
};

const billingOptions: {
  value: BillingInterval;
  label: string;
}[] = [
  { value: "monthly", label: "Monthly" },
  { value: "quarterly", label: "Quarterly" },
  { value: "annually", label: "Annually" },
];

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(amount);

const intervalLabels: Record<BillingInterval, string> = {
  monthly: "month",
  quarterly: "3 months",
  annually: "year",
};

function getFeatures(plan: Plan) {
  const stores =
    plan.max_stores === null
      ? "Unlimited stores"
      : `${plan.max_stores} ${plan.max_stores === 1 ? "store" : "stores"}`;

  const products =
    plan.max_products_per_store === null
      ? "Unlimited products per store"
      : `${plan.max_products_per_store} products per store`;

  const themes =
    plan.max_theme_choices === null
      ? "All customizable themes"
      : plan.max_theme_choices === 1
        ? "1 theme"
        : `${plan.max_theme_choices} customizable themes`;

  const analytics =
    plan.analytics_level === "advanced"
      ? "Advanced analytics"
      : plan.analytics_level === "basic"
        ? "Basic analytics"
        : "No analytics";

  return [
    { label: stores, included: true },
    { label: products, included: true },
    { label: themes, included: true },
    { label: "WhatsApp checkout", included: plan.whatsapp_checkout },
    { label: "Custom domains", included: plan.custom_domains },
    { label: "Facebook Pixel", included: plan.facebook_pixel },
    { label: analytics, included: plan.analytics_level !== "none" },
    {
      label: "Product video uploads",
      included: plan.product_video_uploads,
    },
    { label: "VendTag NFC", included: plan.vendtag },
    { label: "Email marketing", included: plan.email_marketing },
  ];
}

export default function SubscriptionsPage() {
  const router = useRouter();

  const [plans, setPlans] = useState<Plan[]>([]);
  const [prices, setPrices] = useState<SubscriptionPrice[]>([]);
  const [billingInterval, setBillingInterval] =
    useState<BillingInterval>("monthly");

  const [loading, setLoading] = useState(true);
  const [submittingPlan, setSubmittingPlan] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let isActive = true;

    async function loadPlans() {
      const supabase = createClient();

      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          router.replace("/login");
          return;
        }

        if (user.email && !user.email_confirmed_at) {
          router.replace(
            `/verify-email?email=${encodeURIComponent(user.email)}`
          );
          return;
        }

        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("onboarding_completed_at")
          .eq("id", user.id)
          .single();

        if (profileError) {
          throw new Error("We couldn't verify your account status.");
        }

        if (profile?.onboarding_completed_at) {
          router.replace("/dashboard");
          return;
        }

        const [plansResult, pricesResult] = await Promise.all([
          supabase
            .from("subscription_plans")
            .select("*")
            .eq("is_active", true)
            .order("monthly_price", { ascending: true }),

          supabase
            .from("subscription_prices")
            .select("*")
            .eq("is_active", true)
            .in("billing_interval", [
              "monthly",
              "quarterly",
              "annually",
            ])
            .order("interval_months", { ascending: true }),
        ]);

        if (plansResult.error) throw plansResult.error;
        if (pricesResult.error) throw pricesResult.error;

        if (!isActive) return;

        setPlans((plansResult.data ?? []) as Plan[]);
        setPrices((pricesResult.data ?? []) as SubscriptionPrice[]);
      } catch (err) {
        console.error("Subscription loading error:", err);

        if (isActive) {
          setError(
            err instanceof Error
              ? err.message
              : "Something went wrong loading subscription plans."
          );
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    }

    void loadPlans();

    return () => {
      isActive = false;
    };
  }, [router]);

  const getPrice = (planId: string) =>
    prices.find(
      (price) =>
        price.plan_id === planId &&
        price.billing_interval === billingInterval
    );

  const handlePlanSelection = async (plan: Plan) => {
    if (submittingPlan) return;

    setError("");
    setSubmittingPlan(plan.id);

    try {
      if (plan.slug === "free") {
        const supabase = createClient();

        const { error: selectionError } = await supabase.rpc(
          "select_free_plan"
        );

        if (selectionError) {
          throw new Error(selectionError.message);
        }

        router.replace("/dashboard");
        return;
      }

      const price = getPrice(plan.id);

      if (!price) {
        throw new Error(
          "This billing option is currently unavailable. Please select another billing period."
        );
      }

      router.push(
        `/subscriptions/checkout?priceId=${encodeURIComponent(price.id)}`
      );
    } catch (err) {
      console.error("Plan selection error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "We couldn't process your plan selection."
      );

      setSubmittingPlan(null);
    }
  };

  const sortedPlans = useMemo(
    () =>
      [...plans].sort((a, b) => {
        const order = ["free", "starter", "growth"];
        return order.indexOf(a.slug) - order.indexOf(b.slug);
      }),
    [plans]
  );

  return (
    <main className="min-h-dvh bg-[#f8f8f8] px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
      <div className="mx-auto max-w-[1120px]">
        <header className="flex items-center justify-between">
          <Link href="/" aria-label="Vendbaze home">
            <Image
              src="/vendbaze-logo.png"
              alt="Vendbaze"
              width={160}
              height={44}
              priority
              className="h-auto w-[126px]"
            />
          </Link>

          <div className="flex items-center gap-2 text-xs text-[#777]">
            <LockKeyhole size={14} />
            <span>Secure account setup</span>
          </div>
        </header>

        <section className="mx-auto mt-10 max-w-[720px] text-center sm:mt-14">
          <h1 className="mt-4 text-[26px] font-bold tracking-[-0.05em] text-[#171717] sm:text-[34px]">
            Choose the right plan for your business
          </h1>

          <p className="mx-auto mt-3 max-w-[540px] text-sm leading-relaxed text-[#777]">
            Start selling online with the tools you need. Choose a plan that
            works for your business and upgrade whenever you&apos;re ready.
          </p>
        </section>

        <section className="mt-9 flex flex-col items-center">
          <div className="inline-flex flex-wrap justify-center gap-1 rounded-xl border border-[#e8e8e8] bg-white p-1.5">
            {billingOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setBillingInterval(option.value)}
                className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
                  billingInterval === option.value
                    ? "bg-[#171717] text-white"
                    : "text-[#777] hover:bg-[#f5f5f5]"
                }`}
              >
                {option.label}

                {option.value === "annually" && (
                  <span className="ml-1.5 text-[10px] text-[#24a36b]">
                    -20%
                  </span>
                )}

                {option.value === "quarterly" && (
                  <span className="ml-1.5 text-[10px] text-[#24a36b]">
                    -8%
                  </span>
                )}
              </button>
            ))}
          </div>
        </section>

        {error && (
          <div
            role="alert"
            className="mx-auto mt-6 max-w-[720px] rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex min-h-[320px] items-center justify-center">
            <LoaderCircle className="animate-spin text-[#f75221]" size={28} />
          </div>
        ) : (
          <section className="mt-9 grid grid-cols-1 items-stretch gap-5 md:grid-cols-3">
            {sortedPlans.map((plan) => {
              const isFree = plan.slug === "free";
              const price = isFree ? null : getPrice(plan.id);
              const features = getFeatures(plan);
              const isSubmitting = submittingPlan === plan.id;

              return (
                <article
                  key={plan.id}
                  className={`relative flex flex-col rounded-2xl border bg-white p-5 sm:p-6 ${
                    plan.slug === "starter"
                      ? "border-[#f75221] shadow-[0_8px_32px_rgba(247,82,33,0.08)]"
                      : "border-[#e7e7e7]"
                  }`}
                >
                  {plan.slug === "starter" && (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#f75221] px-3 py-1 text-[10px] font-semibold text-white">
                      GREAT FOR GROWING BUSINESSES
                    </span>
                  )}

                  <div>
                    <h2 className="text-lg font-bold text-[#171717]">
                      {plan.name}
                    </h2>

                    <p className="mt-1 min-h-[38px] text-xs leading-relaxed text-[#858585]">
                      {plan.slug === "free"
                        ? "Everything you need to get started."
                        : plan.slug === "starter"
                          ? "More tools to grow your online business."
                          : "The complete toolkit for scaling your business."}
                    </p>
                  </div>

                  <div className="mt-6 min-h-[75px]">
                    {isFree ? (
                      <>
                        <p className="text-[32px] font-bold tracking-[-0.05em] text-[#171717]">
                          ₦0
                        </p>

                        <p className="mt-1 text-[12px] text-[#858585]">
                          Free forever
                        </p>
                      </>
                    ) : price ? (
                      <>
                        <p className="text-[32px] font-bold tracking-[-0.05em] text-[#171717]">
                          {formatCurrency(Number(price.amount))}
                        </p>

                        <p className="mt-1 text-[12px] text-[#858585]">
                          Billed every {intervalLabels[billingInterval]}
                        </p>
                      </>
                    ) : (
                      <p className="text-sm text-[#999]">
                        Price unavailable
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={!!submittingPlan || (!isFree && !price)}
                    onClick={() => handlePlanSelection(plan)}
                    className={`mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-lg text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                      plan.slug === "starter"
                        ? "bg-[#f75221] text-white hover:bg-[#e84618]"
                        : "border border-[#dedede] bg-white text-[#171717] hover:border-[#f75221] hover:text-[#f75221]"
                    }`}
                  >
                    {isSubmitting ? (
                      <>
                        <LoaderCircle size={15} className="animate-spin" />
                        Processing...
                      </>
                    ) : (
                      `Choose ${plan.name}`
                    )}
                  </button>

                  <div className="my-6 border-t border-[#eeeeee]" />

                  <p className="mb-4 text-[12px] font-semibold text-[#555]">
                    WHAT&apos;S INCLUDED
                  </p>

                  <ul className="space-y-3">
                    {features.map((feature) => (
                      <li
                        key={feature.label}
                        className="flex items-start gap-2.5 text-xs"
                      >
                        {feature.included ? (
                          <Check
                            size={15}
                            className="mt-0.5 shrink-0 text-[#24a36b]"
                          />
                        ) : (
                          <span className="mt-0.5 flex h-[15px] w-[15px] shrink-0 items-center justify-center text-[#c7c7c7]">
                            ×
                          </span>
                        )}

                        <span
                          className={
                            feature.included
                              ? "text-[#555]"
                              : "text-[#aaa]"
                          }
                        >
                          {feature.label}
                        </span>
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </section>
        )}

        <footer className="mt-10 pb-5 text-center">
          <p className="text-[12px] text-[#999]">
            You can upgrade or change your plan as your business grows.
          </p>

          <p className="mt-2 text-[12px] text-[#aaa]">
            © 2026 Vendbaze. All rights reserved.
          </p>
        </footer>
      </div>
    </main>
  );
}