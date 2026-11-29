export type StorefrontConfig = {
  schema_version: 2;
  appearance: { primaryColor: string; secondaryColor: string; fontFamily: string; logoUrl: string | null };
  homepage: { heroImage: string | null; heroHeading: string; heroDescription: string; ctaLabel: string; ctaUrl: string; announcementEnabled: boolean; announcementText: string; announcementBackground: string; announcementColor: string };
  products: { columnsDesktop: 2 | 3 | 4; columnsMobile: 1 | 2; imageRatio: "square" | "portrait" | "landscape"; sort: "newest" | "oldest" | "price_low" | "price_high"; showName: boolean; showPrice: boolean; showDescription: boolean };
  interaction: { enabled: boolean; channel: "facebook" | "instagram" | "x" | "snapchat" | "tiktok"; greeting: string; position: "left" | "right" };
};
export const DEFAULT_STOREFRONT_CONFIG: StorefrontConfig = {
  schema_version: 2,
  appearance: { primaryColor: "#222222", secondaryColor: "#F5F4F0", fontFamily: "Plus Jakarta Sans", logoUrl: null },
  homepage: { heroImage: null, heroHeading: "", heroDescription: "", ctaLabel: "Shop now", ctaUrl: "#collection", announcementEnabled: false, announcementText: "Welcome to our store", announcementBackground: "#222222", announcementColor: "#FFFFFF" },
  products: { columnsDesktop: 3, columnsMobile: 2, imageRatio: "portrait", sort: "newest", showName: true, showPrice: true, showDescription: false },
  interaction: { enabled: false, channel: "instagram", greeting: "Hi there! How can we help you today?", position: "right" },
};
export function normalizeStorefrontConfig(value: unknown): StorefrontConfig {
  const base = DEFAULT_STOREFRONT_CONFIG;
  if (!value || typeof value !== "object") return structuredClone(base);
  const input = value as Partial<StorefrontConfig>;
  return {
    schema_version: 2,
    appearance: { ...base.appearance, ...(input.appearance ?? {}) },
    homepage: { ...base.homepage, ...(input.homepage ?? {}) },
    products: { ...base.products, ...(input.products ?? {}) },
    interaction: { ...base.interaction, ...(input.interaction ?? {}) },
  };
}
