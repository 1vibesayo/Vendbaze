import { NextResponse } from "next/server";
import { createClient } from "../../../../supabase/server";

type GoogleAutocompleteResponse = {
  suggestions?: Array<{
    placePrediction?: {
      placeId?: string;
      text?: { text?: string };
    };
  }>;
};

type GooglePlaceDetailsResponse = {
  formattedAddress?: string;
};

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Please sign in to search addresses." }, { status: 401 });
  }

  const apiKey = process.env.GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: "Google Maps address search is not configured." },
      { status: 503 }
    );
  }

  let body: { input?: unknown; placeId?: unknown; sessionToken?: unknown };

  try {
    body = (await request.json()) as {
      input?: unknown;
      placeId?: unknown;
      sessionToken?: unknown;
    };
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (typeof body.placeId === "string" && body.placeId.trim()) {
    try {
      const sessionToken =
        typeof body.sessionToken === "string" && body.sessionToken.length <= 200
          ? body.sessionToken
          : undefined;
      const detailsUrl = new URL(
        `https://places.googleapis.com/v1/places/${encodeURIComponent(body.placeId.trim())}`
      );
      if (sessionToken) detailsUrl.searchParams.set("sessionToken", sessionToken);

      const detailsResponse = await fetch(detailsUrl.toString(), {
        headers: {
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask": "formattedAddress",
        },
        cache: "no-store",
      });

      if (!detailsResponse.ok) {
        return NextResponse.json(
          { error: "Unable to retrieve the selected address from Google Maps." },
          { status: detailsResponse.status === 429 ? 429 : 502 }
        );
      }

      const details =
        (await detailsResponse.json()) as GooglePlaceDetailsResponse;

      if (!details.formattedAddress) {
        return NextResponse.json(
          { error: "Google Maps did not return a formatted address." },
          { status: 404 }
        );
      }

      return NextResponse.json({ address: details.formattedAddress });
    } catch {
      return NextResponse.json(
        { error: "Google Maps address lookup failed. Please try again." },
        { status: 502 }
      );
    }
  }

  const input = typeof body.input === "string" ? body.input.trim() : "";

  if (input.length < 3 || input.length > 200) {
    return NextResponse.json(
      { error: "Enter between 3 and 200 characters to search." },
      { status: 400 }
    );
  }

  try {
    const autocompleteResponse = await fetch(
      "https://places.googleapis.com/v1/places:autocomplete",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask":
            "suggestions.placePrediction.placeId,suggestions.placePrediction.text.text",
        },
        body: JSON.stringify({
          input,
          languageCode: "en",
          regionCode: "ng",
          ...(typeof body.sessionToken === "string" &&
          body.sessionToken.length <= 200
            ? { sessionToken: body.sessionToken }
            : {}),
        }),
        cache: "no-store",
      }
    );

    if (!autocompleteResponse.ok) {
      return NextResponse.json(
        { error: "Google Maps address search is temporarily unavailable." },
        { status: autocompleteResponse.status === 429 ? 429 : 502 }
      );
    }

    const data =
      (await autocompleteResponse.json()) as GoogleAutocompleteResponse;

    const suggestions = (data.suggestions ?? [])
      .map((item) => ({
        placeId: item.placePrediction?.placeId ?? "",
        text: item.placePrediction?.text?.text ?? "",
      }))
      .filter((item) => item.placeId && item.text)
      .slice(0, 6);

    return NextResponse.json({ suggestions });
  } catch {
    return NextResponse.json(
      { error: "Google Maps address search failed. Please try again." },
      { status: 502 }
    );
  }
}
