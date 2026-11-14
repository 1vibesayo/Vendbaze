
import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "./supabase/proxy";

const ROOT_DOMAIN = "vendbaze.com";

const RESERVED_SUBDOMAINS = new Set([
  "www",
  "api",
  "admin",
  "app",
  "dashboard",
  "mail",
  "support",
  "static",
  "cdn",
  "ftp",
  "smtp",
  "autodiscover",
]);

function getHostname(request: NextRequest) {
  return request.nextUrl.hostname.toLowerCase().replace(/\.$/, "");
}

function getStoreSlug(hostname: string): string | null {
  const suffix = `.${ROOT_DOMAIN}`;

  if (!hostname.endsWith(suffix)) {
    return null;
  }

  const subdomain = hostname.slice(0, -suffix.length);

  if (!subdomain || subdomain.includes(".")) {
    return null;
  }

  if (RESERVED_SUBDOMAINS.has(subdomain)) {
    return null;
  }

  return subdomain;
}

export async function proxy(request: NextRequest) {
  const hostname = getHostname(request);
  const pathname = request.nextUrl.pathname;

  if (hostname === `www.${ROOT_DOMAIN}`) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.hostname = ROOT_DOMAIN;

    return NextResponse.redirect(redirectUrl, 308);
  }

  // Prevent direct access to the internal storefront routes.
  if (
    pathname === "/storefront-internal" ||
    pathname.startsWith("/storefront-internal/")
  ) {
    return new NextResponse(null, { status: 404 });
  }

  const storeSlug = getStoreSlug(hostname);

  if (storeSlug) {
    if (pathname === "/api" || pathname.startsWith("/api/")) {
      return NextResponse.next();
    }

    const rewriteUrl = request.nextUrl.clone();

    rewriteUrl.pathname =
      `/storefront-internal/${storeSlug}${pathname === "/" ? "" : pathname}`;

    return NextResponse.rewrite(rewriteUrl);
  }

  return updateSession(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
