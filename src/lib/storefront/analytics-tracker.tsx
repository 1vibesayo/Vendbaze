"use client";

import { useEffect, useRef } from "react";

type AnalyticsTrackerProps = {
  storeSlug: string;
  pagePath: string;
  pageTitle: string;
};

export default function AnalyticsTracker({
  storeSlug,
  pagePath,
  pageTitle,
}: AnalyticsTrackerProps) {
  const lastTrackedPage = useRef<string | null>(null);

  useEffect(() => {
    if (!storeSlug || !pagePath) return;

    const trackingKey = `${storeSlug}:${pagePath}`;

    if (lastTrackedPage.current === trackingKey) return;

    lastTrackedPage.current = trackingKey;

    const trackPageView = async () => {
      try {
        await fetch("/api/analytics/track", {
          method: "POST",
          credentials: "same-origin",
          keepalive: true,
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            storeSlug,
            pageUrl: window.location.href,
            pageTitle,
          }),
        });
      } catch (error) {
        console.error("Storefront analytics tracking failed:", error);
      }
    };

    void trackPageView();
  }, [storeSlug, pagePath, pageTitle]);

  return null;
}