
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
} from "lucide-react";
import StoreSwitcher from "./store-switcher";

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
};

const navigation: NavigationItem[] = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "My Store", href: "/dashboard/stores", icon: Store },
  { name: "Products", href: "/dashboard/products", icon: Package },
  { name: "Orders", href: "/dashboard/orders", icon: ShoppingBag },
  { name: "Logistics", href: "/dashboard/logistics", icon: Truck },
  {
  name: "Analytics",
  href: "/dashboard/analytics",
  icon: ChartNoAxesCombined,
},

  { name: "My VendTag", icon: Tag },
  {
    name: "Settings",
    href: "/dashboard/settings/general",
    icon: Settings,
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

export default function DashboardSidebar({
  stores,
  selectedStoreId,
  children,
}: DashboardSidebarProps) {
  const pathname = usePathname();
  const isSettingsMode = pathname.startsWith("/dashboard/settings");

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
      <div className="fixed inset-y-0 left-0 z-40 hidden lg:flex">
        {/* Main navigation */}
        <aside
          className={`flex shrink-0 flex-col overflow-hidden border-r border-[#eeeeee] bg-white transition-[width] duration-300 ease-in-out ${
            isSettingsMode ? "w-[64px]" : "w-[223px]"
          }`}
        >
          <div
            className={`flex h-[56px] shrink-0 items-center border-b border-[#eeeeee] transition-all duration-300 ${
              isSettingsMode ? "justify-center px-0" : "px-6"
            }`}
          >
            <Link
              href="/dashboard"
              aria-label="Vendbaze dashboard"
              className="flex shrink-0 items-center justify-center"
            >
              {isSettingsMode ? (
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

          <nav className="flex-1 overflow-y-auto py-6">
            <div
              className={`space-y-1 ${
                isSettingsMode ? "px-2" : "px-4"
              }`}
            >
              {navigation.map((item) => {
                const Icon = item.icon;
                const active = item.href
                  ? item.name === "Settings"
                    ? isSettingsMode
                    : isActive(item.href)
                  : false;

                const iconOnly = isSettingsMode;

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
                      iconOnly
                        ? "pointer-events-none w-0 overflow-hidden opacity-0"
                        : "opacity-100"
                    }`}
                  >
                    {item.name}
                  </span>
                );

                const itemClass = `flex h-[36px] items-center rounded-lg text-[13px] font-medium transition-all duration-300 ${
                  iconOnly
                    ? "mx-auto w-10 justify-center px-0"
                    : "w-full justify-start gap-3 px-3"
                }`;

                if (item.href) {
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      title={iconOnly ? item.name : undefined}
                      aria-label={iconOnly ? item.name : undefined}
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
                      iconOnly
                        ? `${item.name} (Coming soon)`
                        : undefined
                    }
                    aria-disabled="true"
                    className={`${itemClass} cursor-not-allowed text-[#a0a0a0]`}
                  >
                    {iconElement}
                    {labelElement}

                    {!iconOnly && (
                      <span className="ml-auto text-[13px] font-medium text-[#b5b5b5]">
                        Soon
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </nav>

          {/* Store switcher */}
          <div className="shrink-0 border-t border-[#eeeeee]">
            {isSettingsMode ? (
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
              className="flex items-center gap-2 whitespace-nowrap text-[13px] font-semibold text-[#171717] transition hover:text-[#f75221]"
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
                    className={`flex h-[36px] items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium transition ${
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
          isSettingsMode ? "lg:pl-[284px]" : "lg:pl-[223px]"
        }`}
      >
        {children}
      </div>
    </>
  );
}
