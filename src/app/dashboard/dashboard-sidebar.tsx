
"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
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
  SlidersHorizontal,
  CreditCard,
  Users,
  Wallet,
  Truck,
  ShoppingCart,
  Globe,
  ArrowLeft,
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

type DashboardSidebarProps = {
  stores: StoreOption[];
  selectedStoreId: string | null;
  children: React.ReactNode;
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

export default function DashboardSidebar({
  stores,
  selectedStoreId,
  children,
}: DashboardSidebarProps) {
  const pathname = usePathname();

  const isSettingsMode = pathname.startsWith("/dashboard/settings");
  const isMyStoreMode = pathname === "/dashboard/stores";

  const isCollapsed = isSettingsMode || isMyStoreMode;

  const selectedStore = stores.find(
    (store) => store.id === selectedStoreId
  );

  function isActive(href: string) {
    if (href === "/dashboard") {
      return pathname === href;
    }

    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <>
      {/* Main sidebar */}
      <div className="fixed inset-y-0 left-0 z-40 hidden lg:flex">
        <aside
          className={`flex shrink-0 flex-col overflow-hidden border-r border-[#eeeeee] bg-white transition-[width] duration-300 ease-in-out ${
            isCollapsed ? "w-[64px]" : "w-[223px]"
          }`}
        >
          {/* Logo */}
          <div
            className={`flex h-[56px] shrink-0 items-center border-b border-[#eeeeee] transition-all duration-300 ${
              isCollapsed ? "justify-center px-0" : "px-6"
            }`}
          >
            <Link
              href="/dashboard"
              aria-label="Vendbaze dashboard"
              className="flex shrink-0 items-center justify-center"
            >
              {isCollapsed ? (
                <Image
                  src="/vendbaze-favicon.png"
                  alt="Vendbaze"
                  width={36}
                  height={36}
                  priority
                  className="h-8 w-8 object-contain"
                />
              ) : (
                <Image
                  src="/vendbaze-logo.png"
                  alt="Vendbaze"
                  width={160}
                  height={44}
                  priority
                  className="h-auto w-[126px]"
                />
              )}
            </Link>
          </div>

          {/* Main navigation */}
          <nav className="flex-1 overflow-y-auto py-5">
            {!isCollapsed && <div className="px-3 pb-1"><DashboardSearch /></div>}
            <div className="px-2">
              {navigationGroups.map((group) => (
                <div
                  key={group.title}
                  className="mb-5 last:mb-0"
                >
                  {!isCollapsed && (
                    <p className="mb-2 whitespace-nowrap px-3 text-[10px] font-semibold tracking-[0.08em] text-[#999999]">
                      {group.title}
                    </p>
                  )}

                  <div className="space-y-1">
                    {group.items.map((item) => {
                      const Icon = item.icon;

                      const active = item.href
                        ? item.name === "Settings"
                          ? isSettingsMode
                          : isActive(item.href)
                        : false;

                      const iconElement = (
                        <Icon
                          size={17}
                          strokeWidth={1.8}
                          className="block h-[17px] w-[17px] shrink-0"
                        />
                      );

                      const labelElement = (
                        <span
                          className={`whitespace-nowrap transition-opacity duration-200 ${
                            isCollapsed
                              ? "pointer-events-none w-0 overflow-hidden opacity-0"
                              : "opacity-100"
                          }`}
                        >
                          {item.name}
                        </span>
                      );

                      const itemClass = `flex h-[36px] items-center rounded-lg text-[12px] font-medium transition-all duration-300 ${
                        isCollapsed
                          ? "mx-auto w-10 justify-center px-0"
                          : "w-full justify-start gap-3 px-3"
                      }`;

                      if (item.href && !item.soon) {
                        return (
                          <Link
                            key={item.name}
                            href={item.href}
                            title={isCollapsed ? item.name : undefined}
                            aria-label={isCollapsed ? item.name : undefined}
                            aria-current={active ? "page" : undefined}
                            className={`${itemClass} ${
                              active
                                ? "bg-[#fff1ec] text-[#f75221]"
                                : "text-[#000000] hover:bg-[#f7f7f7]"
                            }`}
                          >
                            {iconElement}
                            {labelElement}
                          </Link>
                        );
                      }

                      return (
                        <div
                          key={item.name}
                          title={
                            isCollapsed
                              ? `${item.name} (Coming soon)`
                              : undefined
                          }
                          aria-disabled="true"
                          className={`${itemClass} cursor-not-allowed text-[#a0a0a0]`}
                        >
                          {iconElement}
                          {labelElement}

                          {!isCollapsed && item.soon && (
                            <span className="ml-auto rounded-md bg-[#f5f5f5] px-1.5 py-0.5 text-[10px] font-medium text-[#999999]">
                              Soon
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </nav>

          {/* Store switcher */}
          <div className="shrink-0 border-t border-[#eeeeee]">
            {isCollapsed ? (
              <div className="flex h-[68px] items-center justify-center">
                <div
                  title={selectedStore?.name || "Selected store"}
                  className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-lg border border-[#eeeeee] bg-[#f8f8f8]"
                >
                  {selectedStore?.logo_url ? (
                    <Image
                      src={selectedStore.logo_url}
                      alt={selectedStore.name}
                      fill
                      sizes="36px"
                      className="object-cover"
                      unoptimized
                    />
                  ) : (
                    <Store
                      size={18}
                      strokeWidth={1.8}
                      className="text-[#777777]"
                    />
                  )}
                </div>
              </div>
            ) : (
              <StoreSwitcher
                stores={stores}
                selectedStoreId={selectedStoreId}
              />
            )}
          </div>
        </aside>

        {/* Settings navigation panel */}
        <aside
          aria-hidden={!isSettingsMode}
          className={`flex h-full shrink-0 flex-col overflow-hidden border-r border-[#eeeeee] bg-white transition-[width,opacity] duration-300 ease-in-out ${
            isSettingsMode
              ? "w-[220px] opacity-100"
              : "pointer-events-none w-0 opacity-0"
          }`}
        >
          <div className="flex h-[56px] shrink-0 items-center border-b border-[#eeeeee] px-5">
            <Link
              href="/dashboard"
              tabIndex={isSettingsMode ? 0 : -1}
              className="flex items-center gap-2 whitespace-nowrap text-[12px] font-semibold text-[#171717] transition hover:text-[#f75221]"
            >
              <ArrowLeft size={17} strokeWidth={1.8} />
              Settings
            </Link>
          </div>

          <nav className="flex-1 overflow-y-auto px-2 py-6">
            <div className="space-y-1">
              {settingsNavigation.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href!);

                return (
                  <Link
                    key={item.name}
                    href={item.href!}
                    tabIndex={isSettingsMode ? 0 : -1}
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
                      className="block h-[17px] w-[17px] shrink-0"
                    />
                    {item.name}
                  </Link>
                );
              })}
            </div>
          </nav>
        </aside>
      </div>

      {/* Dashboard content */}
      <div
        className={`min-h-dvh transition-[padding-left] duration-300 ease-in-out ${
          isSettingsMode
            ? "lg:pl-[284px]"
            : isMyStoreMode
              ? "lg:pl-[64px]"
              : "lg:pl-[223px]"
        }`}
      >
        {children}
      </div>
    </>
  );
}
