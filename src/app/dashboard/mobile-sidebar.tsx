
"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  Store,
  Package,
  ShoppingBag,
  ChartNoAxesCombined,
  FileText,
  Tag,
  Settings,
  Menu,
  X,
  ArrowLeft,
  SlidersHorizontal,
  CreditCard,
  Users,
  Wallet,
  Truck,
  ShoppingCart,
  Globe,
  Mail,
  Headset,
} from "lucide-react";
import StoreSwitcher from "./store-switcher";
import DashboardSearch from "./dashboard-search";

type StoreOption = {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  maintenance_mode: boolean;
};

type MobileSidebarProps = {
  stores: StoreOption[];
  selectedStoreId: string | null;
};

type NavigationItem = {
  name: string;
  href?: string;
  icon: LucideIcon;
  soon?: boolean;
};

type NavigationGroup = {
  title: string;
  items: NavigationItem[];
};

const navigationGroups: NavigationGroup[] = [
  {
    title: "STORE MANAGEMENT",
    items: [
      { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      { name: "My Store", href: "/dashboard/stores", icon: Store },
      { name: "Products", href: "/dashboard/products", icon: Package },
      { name: "Orders", href: "/dashboard/orders", icon: ShoppingBag },
      { name: "Discounts", href: "/dashboard/discounts", icon: Tag },
      { name: "Logistics", href: "/dashboard/logistics", icon: Truck },
    ],
  },
  {
    title: "BUSINESS INSIGHTS",
    items: [
      {
        name: "Analytics",
        href: "/dashboard/analytics",
        icon: ChartNoAxesCombined,
      },
      {
        name: "Reports",
        href: "/dashboard/reports",
        icon: FileText,
      },
    ],
  },
  {
    title: "GROWTH",
    items: [
      {
        name: "My VendTag",
        icon: Tag,
        soon: true,
      },
      {
        name: "Email Campaigns",
        href: "/dashboard/email-campaigns",
        icon: Mail,
        soon: true,
      },
    ],
  },
  {
    title: "ACCOUNT",
    items: [
      {
        name: "Settings",
        href: "/dashboard/settings/general",
        icon: Settings,
      },
      {
        name: "Support",
        href: "/dashboard/support",
        icon: Headset,
      },
    ],
  },
];

const settingsNavigation: NavigationItem[] = [
  {
    name: "General",
    href: "/dashboard/settings/general",
    icon: SlidersHorizontal,
  },
  {
    name: "Subscriptions",
    href: "/dashboard/settings/subscriptions",
    icon: CreditCard,
  },
  {
    name: "Users",
    href: "/dashboard/settings/users",
    icon: Users,
  },
  {
    name: "Payments",
    href: "/dashboard/settings/payments",
    icon: Wallet,
  },
  {
    name: "Delivery",
    href: "/dashboard/settings/delivery",
    icon: Truck,
  },
  {
    name: "Checkout",
    href: "/dashboard/settings/checkout",
    icon: ShoppingCart,
  },
  {
    name: "Domains",
    href: "/dashboard/settings/domains",
    icon: Globe,
  },
];

export default function MobileSidebar({
  stores,
  selectedStoreId,
}: MobileSidebarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [menuView, setMenuView] = useState<"main" | "settings" | null>(null);

  const pathname = usePathname();
  const router = useRouter();

  const isSettingsRoute = pathname.startsWith("/dashboard/settings");

  const isSettingsView =
    menuView === "settings" ||
    (menuView === null && isSettingsRoute);

  function closeSidebar() {
    setIsOpen(false);
    setMenuView(null);
  }

  function openSettings() {
    setMenuView("settings");
    router.push("/dashboard/settings/general");
  }

  function isActive(href: string) {
    if (href === "/dashboard") {
      return pathname === href;
    }

    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <>
      {/* Mobile menu button */}
      <button
        type="button"
        aria-label="Open navigation menu"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(true)}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#333333] transition hover:bg-[#f5f5f5] lg:hidden"
      >
        <Menu size={22} strokeWidth={1.8} />
      </button>

      {/* Mobile sidebar drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          {/* Overlay */}
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={closeSidebar}
            className="absolute inset-0 bg-black/40"
          />

          <aside className="absolute inset-y-0 left-0 flex w-[280px] max-w-[85vw] flex-col border-r border-[#eeeeee] bg-white shadow-xl">
            {/* Sidebar header */}
            <div className="flex h-[64px] shrink-0 items-center justify-between border-b border-[#eeeeee] px-5">
              {isSettingsView ? (
                <button
                  type="button"
                  onClick={() => {
                    setMenuView("main");
                    if (isSettingsRoute) {
                      router.push("/dashboard");
                    }
                  }}
                  className="flex h-9 items-center gap-2 rounded-lg px-2 text-[12px] font-medium text-[#333333] transition hover:bg-[#f5f5f5]"
                >
                  <ArrowLeft size={17} />
                  Settings
                </button>
              ) : (
                <Link
                  href="/dashboard"
                  aria-label="Vendbaze dashboard"
                  onClick={closeSidebar}
                >
                  <Image
                    src="/vendbaze-logo.png"
                    alt="Vendbaze"
                    width={160}
                    height={44}
                    priority
                    className="h-auto w-[112px]"
                  />
                </Link>
              )}

              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={closeSidebar}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#666666] transition hover:bg-[#f5f5f5]"
              >
                <X size={20} />
              </button>
            </div>

            {/* Settings navigation */}
            {isSettingsView ? (
              <nav className="flex-1 overflow-y-auto px-3 py-3">
                <div className="space-y-1">
                  {settingsNavigation.map((item) => {
                    const Icon = item.icon;
                    const active = isActive(item.href!);

                    return (
                      <Link
                        key={item.name}
                        href={item.href!}
                        onClick={closeSidebar}
                        aria-current={active ? "page" : undefined}
                        className={`flex h-[36px] items-center gap-3 rounded-lg px-3 py-2 text-[12px] font-medium transition ${
                          active
                            ? "bg-[#fff1ec] text-[#f75221]"
                            : "text-[#555555] hover:bg-[#f7f7f7]"
                        }`}
                      >
                        <Icon
                          size={17}
                          strokeWidth={1.8}
                          className="shrink-0"
                        />
                        {item.name}
                      </Link>
                    );
                  })}
                </div>
              </nav>
            ) : (
              <>
                {/* Main navigation */}
                <nav className="flex-1 overflow-y-auto px-3 py-5">
                  <DashboardSearch compact onNavigate={closeSidebar} />
                  {navigationGroups.map((group) => (
                    <div
                      key={group.title}
                      className="mb-5 last:mb-0"
                    >
                      <p className="mb-2 whitespace-nowrap px-3 text-[10px] font-semibold tracking-[0.08em] text-[#999999]">
                        {group.title}
                      </p>

                      <div className="space-y-1">
                        {group.items.map((item) => {
                          const Icon = item.icon;

                          if (item.href && !item.soon) {
                            const active =
                              item.name === "Settings"
                                ? isSettingsRoute
                                : isActive(item.href);

                            return (
                              <Link
                                key={item.name}
                                href={item.href}
                                onClick={
                                  item.name === "Settings"
                                    ? (event) => {
                                        event.preventDefault();
                                        openSettings();
                                      }
                                    : closeSidebar
                                }
                                aria-current={active ? "page" : undefined}
                                className={`flex h-[36px] items-center gap-3 rounded-lg px-3 py-2 text-[12px] font-medium transition ${
                                  active
                                    ? "bg-[#fff1ec] text-[#f75221]"
                                    : "text-[#666666] hover:bg-[#f7f7f7]"
                                }`}
                              >
                                <Icon
                                  size={17}
                                  strokeWidth={1.8}
                                  className="shrink-0"
                                />
                                {item.name}
                              </Link>
                            );
                          }

                          return (
                            <div
                              key={item.name}
                              aria-disabled="true"
                              className="flex h-[36px] cursor-not-allowed items-center justify-between rounded-lg px-3 py-2 text-[12px] text-[#a0a0a0]"
                            >
                              <span className="flex items-center gap-3">
                                <Icon
                                  size={17}
                                  strokeWidth={1.8}
                                  className="shrink-0"
                                />
                                {item.name}
                              </span>

                              {item.soon && (
                                <span className="rounded-md bg-[#f5f5f5] px-1.5 py-0.5 text-[10px] font-medium text-[#999999]">
                                  Soon
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </nav>

                {/* Store switcher */}
                <StoreSwitcher
                  stores={stores}
                  selectedStoreId={selectedStoreId}
                />
              </>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
