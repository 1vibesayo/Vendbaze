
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

type StoredHttpValidationRecord = {
  http_url?: string;
  http_body?: string;
};

type CustomDomainStoreRecord = {
  slug?: string;
  custom_domain_verification?: {
    ssl_validation_records?: StoredHttpValidationRecord[];
  } | null;
};

function normalizeHostname(value: string | null | undefined): string | null {
  if (!value) return null;

  try {
    // URL parsing safely removes ports and normalizes the hostname.
    const hostname = new URL(`http://${value.trim()}`).hostname
      .toLowerCase()
      .replace(/\.$/, "");

    return hostname || null;
  } catch {
    return null;
  }
}

function getHostname(request: NextRequest): string {
  const hostHeader = normalizeHostname(request.headers.get("host"));

  const forwardedHost = normalizeHostname(
    request.headers.get("x-forwarded-host")?.split(",")[0]
  );

  const urlHostname = normalizeHostname(request.nextUrl.hostname);

  const hostname = hostHeader || forwardedHost || urlHostname || "";

  console.log("[VENDBAZE DOMAIN] Incoming request:", {
    hostHeader,
    forwardedHost,
    urlHostname,
    resolvedHostname: hostname,
  });

  return hostname;
}

async function getCustomDomainStore(
  hostname: string,
  publishedOnly = false
): Promise<CustomDomainStoreRecord | null> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    console.error("[VENDBAZE DOMAIN] Missing Supabase environment variables:", {
      hasSupabaseUrl: Boolean(supabaseUrl),
      hasServiceRoleKey: Boolean(serviceRoleKey),
    });

    return null;
  }

  try {
    const query = new URL(`${supabaseUrl}/rest/v1/stores`);

    query.searchParams.set(
      "select",
      "slug,custom_domain_verification"
    );

    query.searchParams.set("custom_domain", `eq.${hostname}`);
    query.searchParams.set("limit", "1");

    if (publishedOnly) {
      query.searchParams.set("custom_domain_status", "eq.active");
      query.searchParams.set("status", "eq.published");
    }

    const response = await fetch(query.toString(), {
      method: "GET",
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
        Accept: "application/json",
      },
      cache: "no-store",
    });

    if (!response.ok) {
      const errorBody = await response.text();

      console.error("[VENDBAZE DOMAIN] Supabase lookup failed:", {
        hostname,
        publishedOnly,
        status: response.status,
        error: errorBody,
      });

      return null;
    }

    const rows = (await response.json()) as CustomDomainStoreRecord[];

    console.log("[VENDBAZE DOMAIN] Supabase lookup:", {
      hostname,
      publishedOnly,
      matched: rows.length > 0,
      slug: rows[0]?.slug ?? null,
    });

    return rows[0] ?? null;
  } catch (error) {
    console.error("[VENDBAZE DOMAIN] Supabase request error:", {
      hostname,
      error: error instanceof Error ? error.message : String(error),
    });

    return null;
  }
}

function getHttpDcvResponse(
  pathname: string,
  search: string,
  records: StoredHttpValidationRecord[]
): string | null {
  for (const record of records) {
    if (!record.http_url || typeof record.http_body !== "string") {
      continue;
    }

    try {
      const challengeUrl = new URL(
        record.http_url,
        "http://validation.invalid"
      );

      if (
        challengeUrl.pathname === pathname &&
        challengeUrl.search === search
      ) {
        return record.http_body;
      }
    } catch {
      // Ignore malformed validation records.
    }
  }

  return null;
}

function getStoreSlug(hostname: string): string | null {
  const suffix = `.${ROOT_DOMAIN}`;

  if (!hostname.endsWith(suffix)) {
    return null;
  }

  const subdomain = hostname.slice(0, -suffix.length);

  if (
    !subdomain ||
    subdomain.includes(".") ||
    RESERVED_SUBDOMAINS.has(subdomain)
  ) {
    return null;
  }

  return subdomain;
}

export async function proxy(request: NextRequest) {
  const hostname = getHostname(request);
  const pathname = request.nextUrl.pathname;

  // --------------------------------------------------
  // Cloudflare HTTP-01 certificate validation
  // --------------------------------------------------

  if (pathname.startsWith("/.well-known/acme-challenge/")) {
    const domainStore = await getCustomDomainStore(hostname);

    const responseBody = getHttpDcvResponse(
      pathname,
      request.nextUrl.search,
      domainStore?.custom_domain_verification?.ssl_validation_records ?? []
    );

    if (responseBody !== null) {
      return new NextResponse(responseBody, {
        status: 200,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "no-store, no-cache, must-revalidate",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }
  }

  // --------------------------------------------------
  // Main Vendbaze www redirect
  // --------------------------------------------------

  if (hostname === `www.${ROOT_DOMAIN}`) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.hostname = ROOT_DOMAIN;

    return NextResponse.redirect(redirectUrl, 308);
  }

  // --------------------------------------------------
  // Prevent direct access to internal storefront routes
  // --------------------------------------------------

  if (
    pathname === "/storefront-internal" ||
    pathname.startsWith("/storefront-internal/")
  ) {
    return new NextResponse(null, { status: 404 });
  }

  // --------------------------------------------------
  // Resolve storefront from hostname
  // --------------------------------------------------

  const isVendbazeHost =
    hostname === ROOT_DOMAIN ||
    hostname.endsWith(`.${ROOT_DOMAIN}`);

  let customDomainSlug: string | null = null;

  if (!isVendbazeHost && hostname !== "localhost") {
    const domainStore = await getCustomDomainStore(hostname, true);

    customDomainSlug = domainStore?.slug ?? null;

    console.log("[VENDBAZE DOMAIN] Custom domain routing:", {
      hostname,
      customDomainSlug,
    });
  }

  // Vendbaze subdomains take priority over custom domains.
  const storeSlug = getStoreSlug(hostname) ?? customDomainSlug;

  console.log("[VENDBAZE DOMAIN] Final routing decision:", {
    hostname,
    pathname,
    isVendbazeHost,
    storeSlug,
  });

  // --------------------------------------------------
  // Rewrite storefront requests
  // --------------------------------------------------

  if (storeSlug) {
    // Keep API requests on their normal application routes.
    if (pathname === "/api" || pathname.startsWith("/api/")) {
      return NextResponse.next();
    }

    const rewriteUrl = request.nextUrl.clone();

    rewriteUrl.pathname =
      `/storefront-internal/${storeSlug}${pathname === "/" ? "" : pathname}`;

    console.log("[VENDBAZE DOMAIN] Rewriting storefront request:", {
      hostname,
      destination: rewriteUrl.pathname,
    });

    return NextResponse.rewrite(rewriteUrl);
  }

  // --------------------------------------------------
  // Normal application requests
  // --------------------------------------------------

  return updateSession(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
