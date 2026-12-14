import type { StorefrontConfig } from "./config";

export type StorefrontStore = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  tagline: string | null;
  logo_url: string | null;
  store_icon_url: string | null;
  currency: string;
  themeId: string;
  socials?: { facebook: string | null; instagram: string | null; x: string | null; snapchat: string | null; tiktok: string | null };
  whatsapp_phone: string | null;
  whatsapp_checkout_message: string | null;
  whatsapp_checkout_button_label: string | null;
  checkout_collect_name: boolean;
  checkout_collect_email: boolean;
  checkout_collect_address: boolean;
};

export type StorefrontCategory = {
  id: string;
  name: string;
};

export type StorefrontVariant = {
  id: string;
  product_id: string;
  name: string;
  sku: string | null;
  price: number | string;
  sale_price: number | string | null;
  stock_quantity: number | null;
  track_inventory: boolean;
  options: Record<string, string>;
  sort_order: number;
};

export type StorefrontProduct = {
  id: string;
  store_id: string;
  name: string;
  slug: string;
  description: string | null;
  product_type: "physical" | "digital";
  category_id: string | null;
  tags: string[] | null;
  price: number | string;
  sale_price: number | string | null;
  sale_start_date: string | null;
  sale_end_date: string | null;
  sku: string | null;
  stock_quantity: number | null;
  track_inventory: boolean;
  allow_backorders: boolean;
  minimum_order: number;
  maximum_order: number | null;
  weight: number | string | null;
  weight_unit: "kg" | "g" | "lb" | "oz";
  published_at: string | null;
  image_urls: string[] | null;
  created_at: string;
  variants: StorefrontVariant[];
};

export type StorefrontData = {
  config?: StorefrontConfig;
  store: StorefrontStore;
  products: StorefrontProduct[];
  categories: StorefrontCategory[];
};

export type StorefrontThemeProps = {
  data: StorefrontData;
  config?: StorefrontConfig;
  previewMode?: boolean;
};

export type StorefrontProductPageProps = {
  data: StorefrontData;
  product: StorefrontProduct;
};

export type StorefrontTheme = {
  HomePage: React.ComponentType<StorefrontThemeProps>;
  ProductPage: React.ComponentType<StorefrontProductPageProps>;
};
