
export type ProductType = "physical" | "digital";

export type ProductStatus = "draft" | "active" | "archived";

export type ProductWeightUnit = "kg" | "g" | "lb" | "oz";

export type ProductCategory = {
  id: string;
  name: string;
};

export type ProductDigitalFile = {
  id: string;
  file_name: string;
  file_size: number | null;
};

export type ProductVariant = {
  id: string;
  product_id: string;
  store_id: string;
  merchant_id: string;
  name: string;
  sku: string | null;
  price: number | string;
  sale_price: number | string | null;
  stock_quantity: number | null;
  track_inventory: boolean;
  options: Record<string, string>;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type Product = {
  id: string;
  store_id: string;
  merchant_id: string;
  name: string;
  slug: string;
  description: string | null;
  download_instructions: string | null;
  product_type: ProductType;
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
  weight_unit: ProductWeightUnit;
  status: ProductStatus;
  published_at: string | null;
  image_urls: string[] | null;
  created_at: string;
};
