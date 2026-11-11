
import { Suspense } from "react";
import { connection } from "next/server";
import {
  Store,
  Package,
  ShoppingBag,
  Palette,
  Circle,
  Sparkles,
} from "lucide-react";
import { createClient } from "../../supabase/server";

const setupSteps = [
  {
    title: "Create your storefront",
    description: "Set up your online store and give your business a home.",
    icon: Store,
  },
  {
    title: "Add your first products",
    description: "Upload products, add prices and organise your catalogue.",
    icon: Package,
  },
  {
    title: "Customise your storefront",
    description: "Choose a theme and make your store feel like your brand.",
    icon: Palette,
  },
  {
    title: "Get ready for orders",
    description: "Set up your WhatsApp checkout experience.",
    icon: ShoppingBag,
  },
];

function DashboardLoading() {
  return (
    <div className="space-y-8 animate-pulse">
      <div className="space-y-3">
        <div className="h-3 w-40 rounded bg-[#eee]" />
        <div className="h-8 w-64 rounded bg-[#eee]" />
        <div className="h-3 w-72 rounded bg-[#eee]" />
      </div>

      <div className="h-64 rounded-2xl bg-[#eee]" />

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="h-32 rounded-xl bg-[#eee]" />
        <div className="h-32 rounded-xl bg-[#eee]" />
        <div className="h-32 rounded-xl bg-[#eee]" />
        <div className="h-32 rounded-xl bg-[#eee]" />
      </div>
    </div>
  );
}

async function DashboardContent() {
  await connection();

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const fullName =
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email?.split("@")[0] ||
    "there";

  return (
    <div className="space-y-8">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-[11px] font-medium text-[#999]">
            YOUR BUSINESS WORKSPACE
          </p>

          <h1 className="mt-2 text-[25px] font-bold tracking-[-0.05em] text-[#171717] sm:text-[30px]">
            Welcome back, {fullName.split(" ")[0]}!
          </h1>

          <p className="mt-2 text-[13px] text-[#888]">
            Here&apos;s where your business journey with Vendbaze begins.
          </p>
        </div>

        <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[#e8e8e8] bg-white px-3 py-2">
          <span className="h-2 w-2 rounded-full bg-[#24a36b]" />
          <span className="text-[10px] font-medium text-[#666]">
            Account active
          </span>
        </div>
      </section>

      <section className="relative overflow-hidden rounded-2xl bg-[#171717] p-6 text-white sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-[#f75221]/20 blur-3xl" />

        <div className="relative max-w-[560px]">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5">
            <Sparkles size={13} className="text-[#ff956f]" />
            <span className="text-[10px] font-medium text-white/80">
              LET&apos;S GET YOU STARTED
            </span>
          </div>

          <h2 className="mt-5 text-[23px] font-bold tracking-[-0.04em] sm:text-[28px]">
            Your business deserves a great storefront.
          </h2>

          <p className="mt-3 max-w-[460px] text-[13px] leading-6 text-white/60">
            You&apos;re all set with your Vendbaze account. The next step is to
            create your storefront and start adding the products you want to
            sell.
          </p>

          <div className="mt-6 inline-flex items-center gap-2 rounded-lg bg-white/10 px-4 py-3 text-[11px] font-semibold text-white/80">
            <Store size={15} />
            Store creation is coming next
          </div>
        </div>
      </section>

      <section>
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-[16px] font-bold tracking-tight text-[#222]">
              Getting started
            </h2>
            <p className="mt-1 text-[11px] text-[#999]">
              A few steps to get your online business up and running.
            </p>
          </div>

          <span className="text-[10px] font-medium text-[#999]">
            0 of 4 completed
          </span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {setupSteps.map((step, index) => {
            const Icon = step.icon;

            return (
              <div
                key={step.title}
                className="flex items-start gap-4 rounded-xl border border-[#eaeaea] bg-white p-5"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#fff3ee] text-[#f75221]">
                  <Icon size={18} strokeWidth={1.8} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-[13px] font-semibold text-[#333]">
                      {step.title}
                    </p>

                    {index === 0 && (
                      <span className="rounded-full bg-[#fff1ec] px-2 py-0.5 text-[8px] font-semibold text-[#f75221]">
                        NEXT
                      </span>
                    )}
                  </div>

                  <p className="mt-1.5 text-[10px] leading-5 text-[#999]">
                    {step.description}
                  </p>

                  <div className="mt-3 flex items-center gap-1.5 text-[9px] text-[#aaa]">
                    <Circle size={11} />
                    Not started
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <div>
          <h2 className="text-[16px] font-bold tracking-tight text-[#222]">
            Your workspace
          </h2>
          <p className="mt-1 text-[11px] text-[#999]">
            Your business management tools will be available here.
          </p>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {[
            {
              title: "Storefront",
              description: "Build and manage your online store.",
              icon: Store,
            },
            {
              title: "Products",
              description: "Manage your products and inventory.",
              icon: Package,
            },
            {
              title: "Orders",
              description: "Keep track of customer orders.",
              icon: ShoppingBag,
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.title}
                className="rounded-xl border border-[#eaeaea] bg-white p-5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#f7f7f7] text-[#777]">
                    <Icon size={17} />
                  </div>

                  <span className="rounded-full bg-[#f6f6f6] px-2 py-1 text-[8px] font-medium text-[#999]">
                    Coming soon
                  </span>
                </div>

                <h3 className="mt-4 text-[13px] font-semibold text-[#333]">
                  {item.title}
                </h3>

                <p className="mt-1 text-[10px] leading-5 text-[#999]">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <DashboardContent />
    </Suspense>
  );
}
