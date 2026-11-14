
import { createClient } from "@supabase/supabase-js";

const VISITOR_COOKIE = "vb_analytics_visitor";
const SESSION_COOKIE = "vb_analytics_session";

const VISITOR_MAX_AGE = 60 * 60 * 24 * 365;
const SESSION_MAX_AGE = 60 * 30;
const SESSION_TIMEOUT_MINUTES = 30;
const MAX_REQUEST_SIZE = 16_384;

type CloudflareRequest = Request & {
  cf?: {
    country?: string;
    region?: string;
    city?: string;
  };
};

type TrackingBody = {
  storeSlug?: unknown;
  pageUrl?: unknown;
  pageTitle?: unknown;
};

function getCookie(request: Request, name: string) {
  const cookies = request.headers.get("cookie") ?? "";

  const cookie = cookies
    .split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${name}=`));

  return cookie ? cookie.substring(name.length + 1) : null;
}

function isUuid(value: string | null): value is string {
  return (
    !!value &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value
    )
  );
}

function getDevice(userAgent: string) {
  const ua = userAgent.toLowerCase();

  const device_type =
    /ipad|tablet/.test(ua)
      ? "tablet"
      : /mobile|android|iphone/.test(ua)
        ? "mobile"
        : "desktop";

  const browser =
    /edg\//.test(ua)
      ? "Edge"
      : /opr\//.test(ua)
        ? "Opera"
        : /chrome\//.test(ua)
          ? "Chrome"
          : /firefox\//.test(ua)
            ? "Firefox"
            : /safari\//.test(ua)
              ? "Safari"
              : "Other";

  const os =
    /windows/.test(ua)
      ? "Windows"
      : /iphone|ipad|ios/.test(ua)
        ? "iOS"
        : /android/.test(ua)
          ? "Android"
          : /mac os|macintosh/.test(ua)
            ? "macOS"
            : /linux/.test(ua)
              ? "Linux"
              : "Other";

  return { device_type, browser, os };
}

function getTrafficSource(
  utmSource: string | null,
  utmMedium: string | null,
  referrerHost: string | null
) {
  if (utmSource) {
    return {
      source: utmSource,
      medium: utmMedium || "unknown",
    };
  }

  if (!referrerHost) {
    return { source: "direct", medium: "none" };
  }

  const host = referrerHost.toLowerCase();

  if (/google\.|bing\.|yahoo\.|duckduckgo\.|baidu\./.test(host)) {
    return { source: host, medium: "organic" };
  }

  if (
    /facebook\.|instagram\.|twitter\.|x\.com|tiktok\.|linkedin\.|pinterest\.|youtube\./.test(
      host
    )
  ) {
    return { source: host, medium: "social" };
  }

  return { source: host, medium: "referral" };
}

function getCountryName(code: string | null) {
  if (!code || !/^[A-Z]{2}$/.test(code)) return null;

  try {
    return (
      new Intl.DisplayNames(["en"], {
        type: "region",
      }).of(code) ?? null
    );
  } catch {
    return null;
  }
}

function getSafeQueryParam(
  params: URLSearchParams,
  name: string,
  maxLength = 500
) {
  const value = params.get(name)?.trim();

  return value ? value.slice(0, maxLength) : null;
}

function cookieHeader(
  name: string,
  value: string,
  maxAge: number,
  secure: boolean
) {
  return [
    `${name}=${value}`,
    "Path=/",
    `Max-Age=${maxAge}`,
    "HttpOnly",
    "SameSite=Lax",
    ...(secure ? ["Secure"] : []),
  ].join("; ");
}

function errorResponse(message: string, status: number) {
  return Response.json(
    { error: message },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}

export async function POST(request: Request) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseSecret = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseSecret) {
      console.error(
        "Analytics: Missing Supabase server environment variables."
      );

      return errorResponse(
        "Analytics service is not configured.",
        500
      );
    }

    const contentLength = Number(
      request.headers.get("content-length") ?? 0
    );

    if (contentLength > MAX_REQUEST_SIZE) {
      return errorResponse("Request is too large.", 413);
    }

    const rawBody = await request.text();

    if (rawBody.length > MAX_REQUEST_SIZE) {
      return errorResponse("Request is too large.", 413);
    }

    let body: TrackingBody;

    try {
      const parsed = JSON.parse(rawBody);

      if (
        !parsed ||
        typeof parsed !== "object" ||
        Array.isArray(parsed)
      ) {
        return errorResponse("Invalid request body.", 400);
      }

      body = parsed as TrackingBody;
    } catch {
      return errorResponse("Invalid request body.", 400);
    }

    const storeSlug =
      typeof body.storeSlug === "string"
        ? body.storeSlug.trim().toLowerCase()
        : "";

    if (!/^[a-z0-9][a-z0-9-]{0,62}$/.test(storeSlug)) {
      return errorResponse("Invalid store slug.", 400);
    }

    if (
      typeof body.pageUrl !== "string" ||
      !body.pageUrl.trim() ||
      body.pageUrl.length > 4096
    ) {
      return errorResponse("Invalid page URL.", 400);
    }

    let pageUrl: URL;

    try {
      pageUrl = new URL(body.pageUrl);
    } catch {
      return errorResponse("Invalid page URL.", 400);
    }

    if (!["http:", "https:"].includes(pageUrl.protocol)) {
      return errorResponse("Invalid page URL.", 400);
    }

    // Ensure the tracked page belongs to the host making the request.
    // This supports merchant subdomains and custom domains.
    const requestHost = new URL(request.url).hostname;

    if (pageUrl.hostname !== requestHost) {
      return errorResponse("Page URL does not match storefront.", 400);
    }

    const pagePath = pageUrl.pathname || "/";

    const pageTitle =
      typeof body.pageTitle === "string"
        ? body.pageTitle.slice(0, 300)
        : null;

    const supabase = createClient(
      supabaseUrl,
      supabaseSecret,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    // Resolve the store and ensure it is publicly available.
    const { data: store, error: storeError } = await supabase
      .from("stores")
      .select("id, status, maintenance_mode")
      .eq("slug", storeSlug)
      .maybeSingle();

    if (storeError) {
      console.error("Analytics store lookup:", storeError);

      return errorResponse("Unable to identify store.", 500);
    }

    if (
      !store ||
      store.status !== "published" ||
      store.maintenance_mode
    ) {
      return errorResponse(
        "Store is not available for tracking.",
        404
      );
    }

    // Cloudflare request metadata.
    const cf = (request as CloudflareRequest).cf;

    const countryCode =
      cf?.country && /^[A-Za-z]{2}$/.test(cf.country)
        ? cf.country.toUpperCase()
        : null;

    const countryName = getCountryName(countryCode);
    const region = cf?.region?.slice(0, 150) ?? null;
    const city = cf?.city?.slice(0, 150) ?? null;

    const now = new Date();
    const nowIso = now.toISOString();

    // Identify the visitor.
    let visitorKey = getCookie(request, VISITOR_COOKIE);

    if (!isUuid(visitorKey)) {
      visitorKey = crypto.randomUUID();
    }

    let { data: visitor, error: visitorLookupError } = await supabase
      .from("analytics_visitors")
      .select("id")
      .eq("store_id", store.id)
      .eq("visitor_key", visitorKey)
      .maybeSingle();

    if (visitorLookupError) {
      console.error(
        "Analytics visitor lookup:",
        visitorLookupError
      );

      return errorResponse("Unable to record visitor.", 500);
    }

    // Create a visitor record when this is their first visit.
    if (!visitor) {
      const { data: newVisitor, error: insertVisitorError } =
        await supabase
          .from("analytics_visitors")
          .insert({
            store_id: store.id,
            visitor_key: visitorKey,
            first_seen_at: nowIso,
            last_seen_at: nowIso,
            first_country_code: countryCode,
            first_country_name: countryName,
            first_region: region,
            first_city: city,
            last_country_code: countryCode,
            last_country_name: countryName,
            last_region: region,
            last_city: city,
          })
          .select("id")
          .single();

      if (insertVisitorError) {
        // Handle a possible simultaneous first visit.
        if (insertVisitorError.code === "23505") {
          const retry = await supabase
            .from("analytics_visitors")
            .select("id")
            .eq("store_id", store.id)
            .eq("visitor_key", visitorKey)
            .single();

          visitor = retry.data;
          visitorLookupError = retry.error;
        } else {
          console.error(
            "Analytics visitor insert:",
            insertVisitorError
          );

          return errorResponse("Unable to record visitor.", 500);
        }
      } else {
        visitor = newVisitor;
      }

      if (!visitor || visitorLookupError) {
        console.error(
          "Analytics visitor retry:",
          visitorLookupError
        );

        return errorResponse(
          "Unable to identify visitor.",
          500
        );
      }
    }

    // Update the visitor's latest known activity and location.
    const { error: visitorUpdateError } = await supabase
      .from("analytics_visitors")
      .update({
        last_seen_at: nowIso,
        last_country_code: countryCode,
        last_country_name: countryName,
        last_region: region,
        last_city: city,
        updated_at: nowIso,
      })
      .eq("id", visitor.id)
      .eq("store_id", store.id);

    if (visitorUpdateError) {
      console.error(
        "Analytics visitor update:",
        visitorUpdateError
      );

      return errorResponse("Unable to update visitor.", 500);
    }

    // Reuse an active session if it has not been idle for 30 minutes.
    const sessionCookie = getCookie(request, SESSION_COOKIE);

    let sessionId: string | null = null;

    if (isUuid(sessionCookie)) {
      const sessionCutoff = new Date(
        now.getTime() -
          SESSION_TIMEOUT_MINUTES * 60 * 1000
      ).toISOString();

      const { data: existingSession, error: sessionLookupError } =
        await supabase
          .from("analytics_sessions")
          .select("id")
          .eq("id", sessionCookie)
          .eq("store_id", store.id)
          .eq("visitor_id", visitor.id)
          .gte("last_seen_at", sessionCutoff)
          .maybeSingle();

      if (sessionLookupError) {
        console.error(
          "Analytics session lookup:",
          sessionLookupError
        );

        return errorResponse("Unable to identify session.", 500);
      }

      sessionId = existingSession?.id ?? null;
    }

    if (!sessionId) {
      const referrer = request.headers.get("referer");

      let referrerHost: string | null = null;

      if (referrer) {
        try {
          referrerHost = new URL(referrer).hostname;
        } catch {
          referrerHost = null;
        }
      }

      // Ignore internal navigation as an external referral.
      if (referrerHost === pageUrl.hostname) {
        referrerHost = null;
      }

      const utmSource = getSafeQueryParam(
        pageUrl.searchParams,
        "utm_source"
      );

      const utmMedium = getSafeQueryParam(
        pageUrl.searchParams,
        "utm_medium"
      );

      const traffic = getTrafficSource(
        utmSource,
        utmMedium,
        referrerHost
      );

      const { device_type, browser, os } = getDevice(
        request.headers.get("user-agent") ?? ""
      );

      const { data: newSession, error: sessionError } =
        await supabase
          .from("analytics_sessions")
          .insert({
            store_id: store.id,
            visitor_id: visitor.id,
            started_at: nowIso,
            last_seen_at: nowIso,
            landing_page: pagePath,
            exit_page: pagePath,
            referrer: referrerHost ? referrer : null,
            referrer_host: referrerHost,
            source: traffic.source,
            medium: traffic.medium,
            campaign: getSafeQueryParam(
              pageUrl.searchParams,
              "utm_campaign"
            ),
            term: getSafeQueryParam(
              pageUrl.searchParams,
              "utm_term"
            ),
            content: getSafeQueryParam(
              pageUrl.searchParams,
              "utm_content"
            ),
            country_code: countryCode,
            country_name: countryName,
            region,
            city,
            device_type,
            browser,
            operating_system: os,
          })
          .select("id")
          .single();

      if (sessionError) {
        console.error(
          "Analytics session insert:",
          sessionError
        );

        return errorResponse("Unable to record session.", 500);
      }

      sessionId = newSession.id;
    } else {
      const { error: sessionUpdateError } = await supabase
        .from("analytics_sessions")
        .update({
          last_seen_at: nowIso,
          exit_page: pagePath,
        })
        .eq("id", sessionId)
        .eq("store_id", store.id);

      if (sessionUpdateError) {
        console.error(
          "Analytics session update:",
          sessionUpdateError
        );

        return errorResponse("Unable to update session.", 500);
      }
    }

    if (!sessionId) {
      return errorResponse(
        "Unable to establish analytics session.",
        500
      );
    }

    // Record the page view.
    const { error: eventError } = await supabase
      .from("analytics_events")
      .insert({
        store_id: store.id,
        visitor_id: visitor.id,
        session_id: sessionId,
        event_name: "page_view",
        page_path: pagePath,
        page_title: pageTitle,
        event_data: {},
        occurred_at: nowIso,
      });

    if (eventError) {
      console.error(
        "Analytics event insert:",
        eventError
      );

      return errorResponse("Unable to record page view.", 500);
    }

    const secure = new URL(request.url).protocol === "https:";

    const response = Response.json(
      { success: true },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );

    response.headers.append(
      "Set-Cookie",
      cookieHeader(
        VISITOR_COOKIE,
        visitorKey,
        VISITOR_MAX_AGE,
        secure
      )
    );

    response.headers.append(
      "Set-Cookie",
      cookieHeader(
        SESSION_COOKIE,
        sessionId,
        SESSION_MAX_AGE,
        secure
      )
    );

    return response;
  } catch (error) {
    console.error("Analytics tracking error:", error);

    return errorResponse(
      "Analytics tracking failed.",
      500
    );
  }
}
