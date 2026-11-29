
"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

type DashboardRouteLayoutProps = {
  children: ReactNode;
};

export function DashboardDesktopHeader({
  children,
}: DashboardRouteLayoutProps) {
  const pathname = usePathname();
  const isMyStorePage = pathname === "/dashboard/stores";

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 hidden h-[56px] items-center justify-between border-b border-[#eeeeee] bg-white px-8 lg:flex ${
        isMyStorePage ? "lg:left-[64px]" : "lg:left-[223px]"
      }`}
    >
      {children}
    </header>
  );
}

export function DashboardMain({
  children,
}: DashboardRouteLayoutProps) {
  const pathname = usePathname();
  const isMyStorePage = pathname === "/dashboard/stores";

  if (isMyStorePage) {
    return (
      <main className="box-border h-dvh w-full overflow-hidden bg-white px-0 pb-0 pt-[88px] lg:pt-[56px]">
        {children}
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-[1440px] bg-white px-4 pb-7 pt-[88px] sm:px-6 lg:px-8 lg:pb-9 lg:pt-[80px]">
      {children}
    </main>
  );
}
