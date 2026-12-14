
import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  accountId: "e42c73ffdf797403faed1715024ec807",

  worker: defineWorker({
    name: "vendbaze",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-11-11",
    compatibilityFlags: ["nodejs_compat"],
    previewUrls: true,

    observability: {
      enabled: true,
      traces: {
        enabled: true,
      },
    },

    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },

    env: {
      ASSETS: bindings.assets(),

      NEXT_PUBLIC_SUPABASE_URL: bindings.text(
        process.env.NEXT_PUBLIC_SUPABASE_URL!
      ),

      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: bindings.text(
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
      ),

      SUPABASE_SERVICE_ROLE_KEY: bindings.secret(),
      CLOUDFLARE_API_TOKEN: bindings.secret(),
      CLOUDFLARE_ZONE_ID: bindings.secret(),
      GOOGLE_MAPS_API_KEY: bindings.secret(),
    },
  }),
});


