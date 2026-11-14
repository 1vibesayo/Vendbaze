
import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "../../../../supabase/server";

export const dynamic = "force-dynamic";

type DateRange =
  | "7days"
  | "30days"
  | "90days"
  | "thisMonth"
  | "lastMonth"
  | "custom";

type DateWindow = {
  start: string;
  end: string;
  previousStart: string;
  previousEnd: string;
};

function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) return null;

  return createSupabaseClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

function parseDate(value: string | null): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    return null;
  }

  return date;
}

function createDateWindow(
  start: Date,
  end: Date,
): DateWindow {
  const duration = end.getTime() - start.getTime() + 1;
  const previousEnd = new Date(start.getTime() - 1);
  const previousStart = new Date(
    previousEnd.getTime() - duration + 1,
  );

  return {
    start: start.toISOString(),
    end: end.toISOString(),
    previousStart: previousStart.toISOString(),
    previousEnd: previousEnd.toISOString(),
  };
}

function getDateWindow(
  range: DateRange,
  customStart?: Date,
  customEnd?: Date,
): DateWindow | null {
  if (range === "custom") {
    if (!customStart || !customEnd) return null;

    const start = new Date(customStart);
    const end = new Date(customEnd);

    start.setUTCHours(0, 0, 0, 0);
    end.setUTCHours(23, 59, 59, 999);

    if (start.getTime() > end.getTime()) return null;

    return createDateWindow(start, end);
  }

  const now = new Date();
  const start = new Date(now);
  const end = new Date(now);

  end.setUTCHours(23, 59, 59, 999);

  if (range === "thisMonth") {
    start.setUTCDate(1);
    start.setUTCHours(0, 0, 0, 0);
  } else if (range === "lastMonth") {
    start.setUTCMonth(start.getUTCMonth() - 1, 1);
    start.setUTCHours(0, 0, 0, 0);

    end.setUTCDate(0);
    end.setUTCHours(23, 59, 59, 999);
  } else {
    const days =
      range === "7days" ? 7 : range === "90days" ? 90 : 30;

    start.setUTCDate(start.getUTCDate() - (days - 1));
    start.setUTCHours(0, 0, 0, 0);
  }

  return createDateWindow(start, end);
}

function getDayKey(value: string) {
  return value.slice(0, 10);
}

function getPercentageChange(current: number, previous: number) {
  if (previous === 0) return current > 0 ? 100 : 0;

  return Math.round(((current - previous) / previous) * 100);
}

export async function GET(request: Request) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 },
      );
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("selected_store_id")
      .eq("id", user.id)
      .single();

    if (profileError || !profile?.selected_store_id) {
      return NextResponse.json(
        { error: "No selected store found." },
        { status: 404 },
      );
    }

    const { data: store, error: storeError } = await supabase
      .from("stores")
      .select("id")
      .eq("id", profile.selected_store_id)
      .eq("merchant_id", user.id)
      .single();

    if (storeError || !store) {
      return NextResponse.json(
        { error: "Store not found." },
        { status: 404 },
      );
    }

    const admin = createAdminClient();

    if (!admin) {
      return NextResponse.json(
        { error: "Analytics service is not configured." },
        { status: 500 },
      );
    }

    const { searchParams } = new URL(request.url);
    const requestedRange = searchParams.get("range");

    const validRanges: DateRange[] = [
      "7days",
      "30days",
      "90days",
      "thisMonth",
      "lastMonth",
      "custom",
    ];

    const range: DateRange = validRanges.includes(
      requestedRange as DateRange,
    )
      ? (requestedRange as DateRange)
      : "30days";

    const compare = searchParams.get("compare") !== "false";

    let customStart: Date | undefined;
    let customEnd: Date | undefined;

    if (range === "custom") {
      customStart = parseDate(searchParams.get("startDate")) ?? undefined;
      customEnd = parseDate(searchParams.get("endDate")) ?? undefined;

      if (!customStart || !customEnd) {
        return NextResponse.json(
          {
            error:
              "Please provide valid start and end dates for your custom range.",
          },
          { status: 400 },
        );
      }

      if (customStart.getTime() > customEnd.getTime()) {
        return NextResponse.json(
          { error: "The start date cannot be after the end date." },
          { status: 400 },
        );
      }
    }

    const dates = getDateWindow(range, customStart, customEnd);

    if (!dates) {
      return NextResponse.json(
        { error: "Unable to determine the selected date range." },
        { status: 400 },
      );
    }

    const [
      currentSessionsResult,
      currentEventsResult,
      currentVisitorsResult,
      previousSessionsResult,
      previousEventsResult,
      previousVisitorsResult,
      productsResult,
    ] = await Promise.all([
      admin
        .from("analytics_sessions")
        .select(
          "id, visitor_id, started_at, source, medium, campaign, referrer, referrer_host, country_code, country_name, region, city",
        )
        .eq("store_id", store.id)
        .gte("started_at", dates.start)
        .lte("started_at", dates.end)
        .limit(10000),

      admin
        .from("analytics_events")
        .select(
          "id, visitor_id, session_id, event_name, page_path, page_title, occurred_at",
        )
        .eq("store_id", store.id)
        .eq("event_name", "page_view")
        .gte("occurred_at", dates.start)
        .lte("occurred_at", dates.end)
        .limit(10000),

      admin
        .from("analytics_visitors")
        .select("id", { count: "exact", head: true })
        .eq("store_id", store.id)
        .gte("first_seen_at", dates.start)
        .lte("first_seen_at", dates.end),

      admin
        .from("analytics_sessions")
        .select("id, visitor_id")
        .eq("store_id", store.id)
        .gte("started_at", dates.previousStart)
        .lte("started_at", dates.previousEnd)
        .limit(10000),

      admin
        .from("analytics_events")
        .select("id, visitor_id, occurred_at")
        .eq("store_id", store.id)
        .eq("event_name", "page_view")
        .gte("occurred_at", dates.previousStart)
        .lte("occurred_at", dates.previousEnd)
        .limit(10000),

      admin
        .from("analytics_visitors")
        .select("id", { count: "exact", head: true })
        .eq("store_id", store.id)
        .gte("first_seen_at", dates.previousStart)
        .lte("first_seen_at", dates.previousEnd),

      admin
        .from("products")
        .select("id, name, slug")
        .eq("store_id", store.id),
    ]);

    const errors = [
      currentSessionsResult.error,
      currentEventsResult.error,
      currentVisitorsResult.error,
      previousSessionsResult.error,
      previousEventsResult.error,
      previousVisitorsResult.error,
      productsResult.error,
    ].filter(Boolean);

    if (errors.length > 0) {
      console.error("Analytics overview query failed:", errors);

      return NextResponse.json(
        { error: "Unable to load analytics data." },
        { status: 500 },
      );
    }

    const sessions = currentSessionsResult.data ?? [];
    const events = currentEventsResult.data ?? [];
    const previousSessions = previousSessionsResult.data ?? [];
    const previousEvents = previousEventsResult.data ?? [];
    const products = productsResult.data ?? [];

    const totalVisitors = currentVisitorsResult.count ?? 0;

    const uniqueVisitors = new Set(
      sessions.map((session) => session.visitor_id).filter(Boolean),
    ).size;

    const previousTotalVisitors = previousVisitorsResult.count ?? 0;

    const previousUniqueVisitors = new Set(
      previousSessions.map((session) => session.visitor_id).filter(Boolean),
    ).size;

    const pageViews = events.length;
    const previousPageViews = previousEvents.length;

    const totalSessions = sessions.length;
    const previousTotalSessions = previousSessions.length;

    // Daily visitor trends
    const dailyMap = new Map<
      string,
      { visitors: Set<string>; pageViews: number }
    >();

    for (const event of events) {
      const day = getDayKey(event.occurred_at);

      if (!dailyMap.has(day)) {
        dailyMap.set(day, {
          visitors: new Set(),
          pageViews: 0,
        });
      }

      const entry = dailyMap.get(day)!;
      entry.pageViews += 1;

      if (event.visitor_id) {
        entry.visitors.add(event.visitor_id);
      }
    }

    const previousDailyMap = new Map<
      string,
      { visitors: Set<string>; pageViews: number }
    >();

    const periodOffset =
      new Date(dates.start).getTime() -
      new Date(dates.previousStart).getTime();

    for (const event of previousEvents) {
      const shiftedDate = new Date(
        new Date(event.occurred_at).getTime() + periodOffset,
      );

      const day = getDayKey(shiftedDate.toISOString());

      if (!previousDailyMap.has(day)) {
        previousDailyMap.set(day, {
          visitors: new Set(),
          pageViews: 0,
        });
      }

      const entry = previousDailyMap.get(day)!;
      entry.pageViews += 1;

      if (event.visitor_id) {
        entry.visitors.add(event.visitor_id);
      }
    }

    const trend = Array.from(dailyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, data]) => ({
        date,
        visitors: data.visitors.size,
        pageViews: data.pageViews,
        previousVisitors:
          previousDailyMap.get(date)?.visitors.size ?? 0,
      }));

    // Geographic audience
    const countryMap = new Map<
      string,
      {
        countryCode: string | null;
        country: string;
        visitors: Set<string>;
        sessions: number;
      }
    >();

    const regionMap = new Map<
      string,
      {
        country: string;
        region: string;
        visitors: Set<string>;
        sessions: number;
      }
    >();

    for (const session of sessions) {
      const country = session.country_name || "Unknown";
      const countryKey = session.country_code || country;

      if (!countryMap.has(countryKey)) {
        countryMap.set(countryKey, {
          countryCode: session.country_code,
          country,
          visitors: new Set(),
          sessions: 0,
        });
      }

      const countryEntry = countryMap.get(countryKey)!;
      countryEntry.sessions += 1;

      if (session.visitor_id) {
        countryEntry.visitors.add(session.visitor_id);
      }

      if (session.region) {
        const regionKey = `${countryKey}:${session.region}`;

        if (!regionMap.has(regionKey)) {
          regionMap.set(regionKey, {
            country,
            region: session.region,
            visitors: new Set(),
            sessions: 0,
          });
        }

        const regionEntry = regionMap.get(regionKey)!;
        regionEntry.sessions += 1;

        if (session.visitor_id) {
          regionEntry.visitors.add(session.visitor_id);
        }
      }
    }

    const countries = Array.from(countryMap.values())
      .map((item) => ({
        countryCode: item.countryCode,
        country: item.country,
        visitors: item.visitors.size,
        sessions: item.sessions,
      }))
      .sort((a, b) => b.visitors - a.visitors);

    const regions = Array.from(regionMap.values())
      .map((item) => ({
        country: item.country,
        region: item.region,
        visitors: item.visitors.size,
        sessions: item.sessions,
      }))
      .sort((a, b) => b.visitors - a.visitors);

    // Traffic sources
    const sourceMap = new Map<
      string,
      {
        source: string;
        sessions: number;
        visitors: Set<string>;
      }
    >();

    for (const session of sessions) {
      const source =
        session.source ||
        session.referrer_host ||
        (session.referrer ? "Referral" : "Direct");

      if (!sourceMap.has(source)) {
        sourceMap.set(source, {
          source,
          sessions: 0,
          visitors: new Set(),
        });
      }

      const entry = sourceMap.get(source)!;
      entry.sessions += 1;

      if (session.visitor_id) {
        entry.visitors.add(session.visitor_id);
      }
    }

    const trafficSources = Array.from(sourceMap.values())
      .map((item) => ({
        source: item.source,
        sessions: item.sessions,
        visitors: item.visitors.size,
      }))
      .sort((a, b) => b.sessions - a.sessions);

    // Top pages
    const pageMap = new Map<
      string,
      {
        path: string;
        title: string;
        views: number;
        visitors: Set<string>;
      }
    >();

    for (const event of events) {
      const path = event.page_path || "/";
      const title = event.page_title || path;

      if (!pageMap.has(path)) {
        pageMap.set(path, {
          path,
          title,
          views: 0,
          visitors: new Set(),
        });
      }

      const entry = pageMap.get(path)!;
      entry.views += 1;

      if (event.visitor_id) {
        entry.visitors.add(event.visitor_id);
      }
    }

    const topPages = Array.from(pageMap.values())
      .map((item) => ({
        path: item.path,
        title: item.title,
        views: item.views,
        visitors: item.visitors.size,
      }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 10);

    // Top products
    const productByPath = new Map(
      products.map((product) => [
        `/products/${product.slug}`,
        {
          id: product.id,
          name: product.name,
          slug: product.slug,
        },
      ]),
    );

    const productMap = new Map<
      string,
      {
        id: string;
        name: string;
        slug: string;
        views: number;
        visitors: Set<string>;
      }
    >();

    for (const event of events) {
      const product = productByPath.get(event.page_path || "");

      if (!product) continue;

      if (!productMap.has(product.id)) {
        productMap.set(product.id, {
          ...product,
          views: 0,
          visitors: new Set(),
        });
      }

      const entry = productMap.get(product.id)!;
      entry.views += 1;

      if (event.visitor_id) {
        entry.visitors.add(event.visitor_id);
      }
    }

    const topProducts = Array.from(productMap.values())
      .map((item) => ({
        id: item.id,
        name: item.name,
        slug: item.slug,
        views: item.views,
        visitors: item.visitors.size,
      }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 10);

    return NextResponse.json({
      range,
      compare,
      period: {
        start: dates.start,
        end: dates.end,
      },
      overview: {
        totalVisitors,
        uniqueVisitors,
        pageViews,
        sessions: totalSessions,
        changes: {
          totalVisitors: getPercentageChange(
            totalVisitors,
            previousTotalVisitors,
          ),
          uniqueVisitors: getPercentageChange(
            uniqueVisitors,
            previousUniqueVisitors,
          ),
          pageViews: getPercentageChange(
            pageViews,
            previousPageViews,
          ),
          sessions: getPercentageChange(
            totalSessions,
            previousTotalSessions,
          ),
        },
      },
      trend,
      geography: {
        countries,
        regions,
      },
      trafficSources,
      topPages,
      topProducts,
    });
  } catch (error) {
    console.error("Analytics overview error:", error);

    return NextResponse.json(
      { error: "An unexpected error occurred while loading analytics." },
      { status: 500 },
    );
  }
}
