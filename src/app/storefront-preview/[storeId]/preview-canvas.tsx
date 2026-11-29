"use client";
import { useEffect, useState } from "react";
import { getStorefrontTheme } from "../../../lib/storefront/themes/registry";
import { normalizeStorefrontConfig, type StorefrontConfig } from "../../../lib/storefront/config";
import type { StorefrontData } from "../../../lib/storefront/types";

export default function PreviewCanvas({ data, initialConfig, initialTheme }: { data: StorefrontData; initialConfig: StorefrontConfig; initialTheme: "default" | "editorial" }) {
  const [config, setConfig] = useState(initialConfig);
  const [themeSlug, setThemeSlug] = useState(initialTheme);
  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== window.parent || event.data?.type !== "VENDBAZE_PREVIEW_CONFIG") return;
      setConfig(normalizeStorefrontConfig(event.data.config));
      if (event.data.themeSlug === "default" || event.data.themeSlug === "editorial") setThemeSlug(event.data.themeSlug);
    };
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, []);
  const HomePage = getStorefrontTheme(themeSlug).HomePage;
  return <div className="min-h-screen bg-white"><style>{"a { pointer-events: none !important; }"}</style><HomePage data={data} config={config} previewMode /></div>;
}
