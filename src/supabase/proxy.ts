
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const REMEMBER_DURATION = 60 * 60 * 24 * 365;

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const keepLoggedIn =
    request.cookies.get("vb-keep-logged-in")?.value === "1";

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },

        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });

          supabaseResponse = NextResponse.next({
            request,
          });

          cookiesToSet.forEach(({ name, value, options }) => {
            const cookieOptions = { ...options };

            if (value) {
              if (keepLoggedIn) {
                cookieOptions.maxAge = REMEMBER_DURATION;
              } else {
                delete cookieOptions.maxAge;
                delete cookieOptions.expires;
              }
            }

            supabaseResponse.cookies.set(name, value, cookieOptions);
          });
        },
      },
    }
  );

  await supabase.auth.getClaims();

  return supabaseResponse;
}
