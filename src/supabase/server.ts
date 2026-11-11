
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

const REMEMBER_DURATION = 60 * 60 * 24 * 365;

export async function createClient() {
  const cookieStore = await cookies();
  const keepLoggedIn =
    cookieStore.get("vb-keep-logged-in")?.value === "1";

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },

        setAll(cookiesToSet) {
          try {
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

              cookieStore.set(name, value, cookieOptions);
            });
          } catch {
            // Cookie updates are handled by the Next.js proxy.
          }
        },
      },
    }
  );
}
