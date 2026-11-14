
import { NextResponse } from "next/server";
import { createClient } from "../../../../../supabase/server";

export const dynamic = "force-dynamic";

type ShipbubbleCourier = {
  name: string;
  service_code: string;
  pin_image?: string;
  origin_country?: string;
  domestic?: boolean;
  international?: boolean;
  express?: boolean;
  status?: string;
  package_categories?: Array<{
    id: string;
    category: string;
  }>;
};

type ShipbubbleResponse = {
  message?: string;
  data?: ShipbubbleCourier[];
};

export async function GET() {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "You must be logged in." },
        { status: 401 }
      );
    }

    const apiKey = process.env.SHIPBUBBLE_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "Shipbubble API key is not configured." },
        { status: 503 }
      );
    }

    const response = await fetch(
      "https://api.shipbubble.com/v1/shipping/couriers",
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          Accept: "application/json",
        },
        cache: "no-store",
      }
    );

    const result = (await response.json()) as ShipbubbleResponse;

console.log("SHIPBUBBLE COURIER DIAGNOSTICS", {
  httpStatus: response.status,
  responseStatus: (result as any).status,
  message: result.message,
  dataIsArray: Array.isArray(result.data),
  courierCount: Array.isArray(result.data) ? result.data.length : null,
  rawData: result.data,
});

    if (!response.ok) {
      return NextResponse.json(
        {
          error:
            result.message ||
            "Unable to retrieve Shipbubble couriers.",
        },
        { status: response.status }
      );
    }

    if (!Array.isArray(result.data)) {
      return NextResponse.json(
        { error: "Unexpected response from Shipbubble." },
        { status: 502 }
      );
    }

    const couriers = result.data.map((courier) => ({
      name: courier.name,
      service_code: courier.service_code,
      pin_image: courier.pin_image || "",
      origin_country: courier.origin_country || "",
      domestic: courier.domestic === true,
      international: courier.international === true,
      express: courier.express === true,
      status: courier.status || "unavailable",
      package_categories: Array.isArray(courier.package_categories)
        ? courier.package_categories
        : [],
    }));

    return NextResponse.json({
      success: true,
      couriers,
    });
  } catch (error) {
    console.error("Shipbubble courier request failed:", error);

    return NextResponse.json(
      { error: "Unable to connect to Shipbubble." },
      { status: 500 }
    );
  }
}
