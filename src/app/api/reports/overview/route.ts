import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/supabase/server";

export const dynamic = "force-dynamic";

type OrderRow = {
  id: string;
  order_number: string;
  customer_name: string;
  status: string;
  payment_status: string;
  payment_method: string | null;
  source: string;
  amount_paid: number | string;
  total_amount: number | string | null;
  currency: string;
  created_at: string;
};

type OrderItemRow = {
  order_id: string;
  product_name: string;
  product_image: string | null;
  unit_price: number | string;
  quantity: number;
  line_total: number | string | null;
};

type Period = {
  start: Date;
  endExclusive: Date;
  startDate: string;
  endDate: string;
};

const PAGE_SIZE = 1000;
const ITEM_BATCH_SIZE = 150;

function dateString(date: Date) {
  return date.toISOString().slice(0, 10);
}

function parseDate(value: string | null): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;

  const date = new Date(`${value}T00:00:00.000Z`);

  if (Number.isNaN(date.getTime()) || dateString(date) !== value) {
    return null;
  }

  return date;
}

function startOfUtcMonth(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
}

function addDays(date: Date, days: number) {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

function getPeriod(params: URLSearchParams): Period {
  const now = new Date();
  const today = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );

  const range = params.get("range") || "30d";
  let start: Date;
  let endExclusive: Date = addDays(today, 1);

  if (range === "custom") {
    const customStart = parseDate(params.get("startDate"));
    const customEnd = parseDate(params.get("endDate"));

    if (!customStart || !customEnd || customStart > customEnd) {
      throw new Error("Please provide a valid custom date range.");
    }

    const days =
      Math.floor(
        (customEnd.getTime() - customStart.getTime()) / 86400000
      ) + 1;

    if (days > 366) {
      throw new Error("Custom date ranges cannot exceed 366 days.");
    }

    start = customStart;
    endExclusive = addDays(customEnd, 1);
  } else if (range === "7d") {
    start = addDays(today, -6);
  } else if (range === "90d") {
    start = addDays(today, -89);
  } else if (range === "this_month") {
    start = startOfUtcMonth(today);
  } else if (range === "last_month") {
    const thisMonth = startOfUtcMonth(today);
    start = new Date(
      Date.UTC(thisMonth.getUTCFullYear(), thisMonth.getUTCMonth() - 1, 1)
    );
    endExclusive = thisMonth;
  } else {
    start = addDays(today, -29);
  }

  return {
    start,
    endExclusive,
    startDate: dateString(start),
    endDate: dateString(addDays(endExclusive, -1)),
  };
}

function money(value: number | string | null | undefined): number {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

function isRevenueOrder(order: OrderRow) {
  return (
    order.payment_status?.toLowerCase() === "paid" &&
    order.status?.toLowerCase() !== "cancelled"
  );
}

function percentChange(current: number, previous: number) {
  if (previous === 0) {
    if (current === 0) return 0;
    return null;
  }

  return ((current - previous) / Math.abs(previous)) * 100;
}

async function fetchAllOrders(
  supabase: Awaited<ReturnType<typeof createClient>>,
  storeId: string,
  start: Date,
  endExclusive: Date
): Promise<OrderRow[]> {
  const all: OrderRow[] = [];

  for (let offset = 0; ; offset += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("orders")
      .select(
        "id, order_number, customer_name, status, payment_status, payment_method, source, amount_paid, total_amount, currency, created_at"
      )
      .eq("store_id", storeId)
      .gte("created_at", start.toISOString())
      .lt("created_at", endExclusive.toISOString())
      .order("created_at", { ascending: true })
      .range(offset, offset + PAGE_SIZE - 1);

    if (error) throw error;

    const page = (data || []) as OrderRow[];
    all.push(...page);

    if (page.length < PAGE_SIZE) break;
  }

  return all;
}

async function fetchOrderItems(
  supabase: Awaited<ReturnType<typeof createClient>>,
  storeId: string,
  orderIds: string[]
): Promise<OrderItemRow[]> {
  if (!orderIds.length) return [];

  const all: OrderItemRow[] = [];

  for (let index = 0; index < orderIds.length; index += ITEM_BATCH_SIZE) {
    const batch = orderIds.slice(index, index + ITEM_BATCH_SIZE);

    const { data, error } = await supabase
      .from("order_items")
      .select(
        "order_id, product_name, product_image, unit_price, quantity, line_total"
      )
      .eq("store_id", storeId)
      .in("order_id", batch);

    if (error) throw error;

    all.push(...((data || []) as OrderItemRow[]));
  }

  return all;
}

function buildTrend(orders: OrderRow[], period: Period) {
  const days = new Map<
    string,
    { date: string; revenue: number; orders: number }
  >();

  for (
    let cursor = new Date(period.start);
    cursor < period.endExclusive;
    cursor = addDays(cursor, 1)
  ) {
    const key = dateString(cursor);
    days.set(key, { date: key, revenue: 0, orders: 0 });
  }

  for (const order of orders) {
    const key = dateString(new Date(order.created_at));
    const day = days.get(key);
    if (!day) continue;

    day.orders += 1;

    if (isRevenueOrder(order)) {
      day.revenue += money(order.amount_paid);
    }
  }

  return Array.from(days.values());
}

function countBy(
  orders: OrderRow[],
  getKey: (order: OrderRow) => string | null | undefined,
  fallback: string
) {
  const counts = new Map<string, number>();

  for (const order of orders) {
    const key = getKey(order)?.trim() || fallback;
    counts.set(key, (counts.get(key) || 0) + 1);
  }

  return Array.from(counts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
}

function buildProductReport(
  items: OrderItemRow[],
  paidOrderIds: Set<string>
) {
  const products = new Map<
    string,
    {
      name: string;
      image: string | null;
      quantity: number;
      revenue: number;
      orders: Set<string>;
    }
  >();

  for (const item of items) {
    if (!paidOrderIds.has(item.order_id)) continue;

    const name = item.product_name || "Unnamed product";
    const key = name.trim().toLowerCase();
    const quantity = Number(item.quantity) || 0;
    const revenue =
      item.line_total !== null
        ? money(item.line_total)
        : money(item.unit_price) * quantity;

    const existing = products.get(key);

    if (existing) {
      existing.quantity += quantity;
      existing.revenue += revenue;
      existing.orders.add(item.order_id);
      if (!existing.image && item.product_image) {
        existing.image = item.product_image;
      }
    } else {
      products.set(key, {
        name,
        image: item.product_image,
        quantity,
        revenue,
        orders: new Set([item.order_id]),
      });
    }
  }

  return Array.from(products.values())
    .map((product) => ({
      name: product.name,
      image: product.image,
      quantity: product.quantity,
      revenue: product.revenue,
      orders: product.orders.size,
    }))
    .sort((a, b) => b.revenue - a.revenue);
}

function summarize(orders: OrderRow[], items: OrderItemRow[]) {
  const revenueOrders = orders.filter(isRevenueOrder);
  const revenue = revenueOrders.reduce(
    (sum, order) => sum + money(order.amount_paid),
    0
  );

  const paidOrderIds = new Set(revenueOrders.map((order) => order.id));

  const productsSold = items.reduce((sum, item) => {
    return paidOrderIds.has(item.order_id)
      ? sum + (Number(item.quantity) || 0)
      : sum;
  }, 0);

  return {
    revenue,
    orders: orders.length,
    paidOrders: revenueOrders.length,
    productsSold,
    averageOrderValue:
      revenueOrders.length > 0 ? revenue / revenueOrders.length : 0,
  };
}

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "You must be logged in to view reports." },
        { status: 401 }
      );
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("selected_store_id")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) throw profileError;

    if (!profile?.selected_store_id) {
      return NextResponse.json(
        { error: "No store is currently selected." },
        { status: 400 }
      );
    }

    const { data: store, error: storeError } = await supabase
      .from("stores")
      .select("id, name, currency")
      .eq("id", profile.selected_store_id)
      .eq("merchant_id", user.id)
      .maybeSingle();

    if (storeError) throw storeError;

    if (!store) {
      return NextResponse.json(
        { error: "The selected store could not be found." },
        { status: 404 }
      );
    }

    const current = getPeriod(request.nextUrl.searchParams);
    const periodLength =
      Math.round(
        (current.endExclusive.getTime() - current.start.getTime()) /
          86400000
      );

    const previousEnd = new Date(current.start);
    const previousStart = addDays(previousEnd, -periodLength);

    const allOrders = await fetchAllOrders(
      supabase,
      store.id,
      previousStart,
      current.endExclusive
    );

    const currentOrders = allOrders.filter((order) => {
      const date = new Date(order.created_at);
      return date >= current.start && date < current.endExclusive;
    });

    const previousOrders = allOrders.filter((order) => {
      const date = new Date(order.created_at);
      return date >= previousStart && date < current.start;
    });

    const relevantOrderIds = [
      ...currentOrders
        .filter(isRevenueOrder)
        .map((order) => order.id),
      ...previousOrders
        .filter(isRevenueOrder)
        .map((order) => order.id),
    ];

    const items = await fetchOrderItems(
      supabase,
      store.id,
      Array.from(new Set(relevantOrderIds))
    );

    const currentIds = new Set(
      currentOrders.filter(isRevenueOrder).map((order) => order.id)
    );
    const previousIds = new Set(
      previousOrders.filter(isRevenueOrder).map((order) => order.id)
    );

    const currentItems = items.filter((item) =>
      currentIds.has(item.order_id)
    );
    const previousItems = items.filter((item) =>
      previousIds.has(item.order_id)
    );

    const summary = summarize(currentOrders, currentItems);
    const previousSummary = summarize(previousOrders, previousItems);

    const revenueOrders = currentOrders.filter(isRevenueOrder);

    const paymentMethodRevenue = new Map<
      string,
      { name: string; count: number; revenue: number }
    >();

    for (const order of revenueOrders) {
      const method = order.payment_method?.trim() || "Not specified";
      const currentMethod = paymentMethodRevenue.get(method) || {
        name: method,
        count: 0,
        revenue: 0,
      };

      currentMethod.count += 1;
      currentMethod.revenue += money(order.amount_paid);
      paymentMethodRevenue.set(method, currentMethod);
    }

    const response = {
      store: {
        id: store.id,
        name: store.name,
        currency: store.currency || "NGN",
      },
      period: {
        startDate: current.startDate,
        endDate: current.endDate,
        previousStartDate: dateString(previousStart),
        previousEndDate: dateString(addDays(current.start, -1)),
      },
      summary: {
        ...summary,
        previous: previousSummary,
        changes: {
          revenue: percentChange(
            summary.revenue,
            previousSummary.revenue
          ),
          orders: percentChange(
            summary.orders,
            previousSummary.orders
          ),
          productsSold: percentChange(
            summary.productsSold,
            previousSummary.productsSold
          ),
          averageOrderValue: percentChange(
            summary.averageOrderValue,
            previousSummary.averageOrderValue
          ),
        },
      },
      trend: buildTrend(currentOrders, current),
      orderStatuses: countBy(
        currentOrders,
        (order) => order.status,
        "Unknown"
      ),
      paymentStatuses: countBy(
        currentOrders,
        (order) => order.payment_status,
        "Unknown"
      ),
      paymentMethods: Array.from(paymentMethodRevenue.values()).sort(
        (a, b) => b.revenue - a.revenue
      ),
      sources: countBy(
        currentOrders,
        (order) => order.source,
        "Unknown"
      ),
      products: buildProductReport(currentItems, currentIds),
      ordersForExport: currentOrders.map((order) => ({
        date: order.created_at,
        orderNumber: order.order_number,
        customer: order.customer_name,
        status: order.status,
        paymentStatus: order.payment_status,
        paymentMethod: order.payment_method || "",
        source: order.source,
        amountPaid: money(order.amount_paid),
        orderValue: money(order.total_amount),
        currency: order.currency || store.currency || "NGN",
      })),
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("Reports API error:", error);

    const message =
      error instanceof Error
        ? error.message
        : "Unable to load your reports.";

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
