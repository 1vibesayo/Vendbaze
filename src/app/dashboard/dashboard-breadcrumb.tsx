
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, ChevronRight } from "lucide-react";

const routeLabels: Record<string, string> = {
  stores: "Shop",
  products: "Products",
  orders: "Orders",
  analytics: "Analytics",
  vendtag: "My VendTag",
  settings: "Settings",
  new: "New",
  edit: "Edit",
};

function formatLabel(segment: string) {
  return (
    routeLabels[segment] ??
    segment
      .replace(/-/g, " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase())
  );
}

export default function DashboardBreadcrumb() {
  const pathname = usePathname();

  const segments = pathname.split("/").filter(Boolean);
  const isDashboard = segments.length === 1;
  const isMenuPage = segments.length === 2;

  const parentSegment = segments[1];
  const parentLabel = parentSegment
    ? formatLabel(parentSegment)
    : "Dashboard";

  const parentHref = parentSegment
    ? `/dashboard/${parentSegment}`
    : "/dashboard";

  const currentLabel =
    segments.length > 2
      ? formatLabel(segments[segments.length - 1])
      : parentLabel;

  return (
    <>
      {/* Mobile breadcrumb: nested pages only */}
      {!isDashboard && !isMenuPage && (
        <nav
          aria-label="Breadcrumb"
          className="flex h-[42px] items-center border-y border-[#eeeeee] lg:hidden"
        >
          <Link
            href={parentHref}
            className="flex items-center gap-1.5 text-[12px] font-medium text-[#555555] transition hover:text-[#f75221]"
          >
            <ArrowLeft size={16} strokeWidth={1.8} />
            {parentLabel}
          </Link>
        </nav>
      )}

      {/* Desktop breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="hidden items-center gap-2 lg:flex"
      >
        {isDashboard ? (
          <span className="text-[12px] font-bold text-[#333333]">
            Dashboard
          </span>
        ) : (
          <>
            <Link
              href="/dashboard"
              className="text-[12px] font-medium text-[#999999] transition hover:text-[#f75221]"
            >
              Dashboard
            </Link>

            <ChevronRight size={15} className="text-[#b5b5b5]" />

            {segments.length > 2 ? (
              <>
                <Link
                  href={parentHref}
                  className="text-[12px] font-bold text-[#333333] transition hover:text-[#f75221]"
                >
                  {parentLabel}
                </Link>

                <ChevronRight size={15} className="text-[#b5b5b5]" />

                <span className="text-[12px] font-medium text-[#999999]">
                  {currentLabel}
                </span>
              </>
            ) : (
              <span className="text-[12px] font-bold text-[#333333]">
                {parentLabel}
              </span>
            )}
          </>
        )}
      </nav>
    </>
  );
}
