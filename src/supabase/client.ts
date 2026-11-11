
import { createBrowserClient } from "@supabase/ssr";

const REMEMBER_COOKIE = "vb-keep-logged-in";
const REMEMBER_DURATION = 60 * 60 * 24 * 365;

export function createClient(keepLoggedIn = true) {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      isSingleton: false,

      cookies: {
        getAll() {
          return document.cookie.split(";").filter(Boolean).map((cookie) => {
            const separator = cookie.indexOf("=");

            return {
              name: cookie.slice(0, separator).trim(),
              value: cookie.slice(separator + 1).trim(),
            };
          });
        },

        setAll(cookiesToSet) {
          const rememberCookie = keepLoggedIn
            ? `; Max-Age=${REMEMBER_DURATION}`
            : "";

          document.cookie = `${REMEMBER_COOKIE}=${keepLoggedIn ? "1" : "0"}; Path=/; SameSite=Lax${rememberCookie}`;

          cookiesToSet.forEach(({ name, value, options }) => {
            const parts = [`${name}=${value}`, `Path=${options.path ?? "/"}`];

            if (options.domain) parts.push(`Domain=${options.domain}`);
            if (options.sameSite) {
              parts.push(
                `SameSite=${
                  typeof options.sameSite === "string"
                    ? options.sameSite
                    : "Strict"
                }`
              );
            }
            if (options.secure) parts.push("Secure");

            if (!value) {
              parts.push("Max-Age=0");
            } else if (keepLoggedIn) {
              parts.push(`Max-Age=${REMEMBER_DURATION}`);
            }

            document.cookie = parts.join("; ");
          });
        },
      },
    }
  );
}
