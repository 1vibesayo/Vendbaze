
"use client";

import { useMemo, useState } from "react";
import type {
  StorefrontProductPageProps,
  StorefrontVariant,
} from "../../types";

function formatPrice(amount: number | string, currency: string) {
  const value = Number(amount);

  if (!Number.isFinite(value)) return "";

  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${currency} ${value.toLocaleString("en-NG")}`;
  }
}

function getSalePrice(
  price: number | string,
  salePrice: number | string | null,
  startDate: string | null,
  endDate: string | null
) {
  if (salePrice === null) return null;

  const now = Date.now();
  const start = startDate ? new Date(startDate).getTime() : null;
  const end = endDate ? new Date(endDate).getTime() : null;

  if (start !== null && now < start) return null;
  if (end !== null && now > end) return null;

  return Number(salePrice) < Number(price) ? salePrice : null;
}

export default function DefaultProductPage({
  data,
  product,
}: StorefrontProductPageProps) {
  const { store } = data;

  const images = product.image_urls?.filter(Boolean) ?? [];

  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState(
    product.variants[0]?.id ?? ""
  );
  const [quantity, setQuantity] = useState(
    Math.max(1, product.minimum_order || 1)
  );

  const selectedVariant = useMemo(
    () =>
      product.variants.find(
        (variant) => variant.id === selectedVariantId
      ) ?? null,
    [product.variants, selectedVariantId]
  );

  const basePrice = selectedVariant?.price ?? product.price;
  const baseSalePrice =
    selectedVariant?.sale_price ?? product.sale_price;

  const salePrice = getSalePrice(
    basePrice,
    baseSalePrice,
    product.sale_start_date,
    product.sale_end_date
  );

  const currentPrice = salePrice ?? basePrice;

  const tracksInventory =
    selectedVariant?.track_inventory ?? product.track_inventory;

  const stockQuantity =
    selectedVariant?.stock_quantity ?? product.stock_quantity;

  const isOutOfStock =
    tracksInventory &&
    stockQuantity !== null &&
    stockQuantity <= 0 &&
    !product.allow_backorders;

  const maxQuantity =
    product.maximum_order !== null
      ? product.maximum_order
      : tracksInventory &&
          stockQuantity !== null &&
          !product.allow_backorders
        ? stockQuantity
        : 99;

  const canDecrease = quantity > Math.max(1, product.minimum_order || 1);
  const canIncrease = quantity < maxQuantity;

  return (
    <main className="min-h-screen bg-white text-[#222222]">
      <header className="border-b border-[#EEEEEE]">
        <div className="mx-auto flex min-h-[76px] max-w-7xl items-center justify-between gap-6 px-5 sm:px-8">
          <a href="/" className="flex min-w-0 items-center gap-3">
            {store.logo_url ? (
              <img
                src={store.logo_url}
                alt={`${store.name} logo`}
                className="h-10 max-w-[160px] object-contain"
              />
            ) : (
              <span className="truncate text-xl font-bold">
                {store.name}
              </span>
            )}
          </a>

          <a
            href="/"
            className="text-sm font-medium text-[#555555] hover:text-[#F75221]"
          >
            Back to store
          </a>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-16">
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div className="min-w-0">
            <div className="aspect-square overflow-hidden rounded-xl bg-[#F5F5F5]">
              {images.length > 0 ? (
                <img
                  src={images[selectedImage]}
                  alt={product.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-[#999999]">
                  No image available
                </div>
              )}
            </div>

            {images.length > 1 && (
              <div className="mt-4 grid grid-cols-5 gap-3">
                {images.map((image, index) => (
                  <button
                    key={`${image}-${index}`}
                    type="button"
                    onClick={() => setSelectedImage(index)}
                    aria-label={`View product image ${index + 1}`}
                    aria-pressed={selectedImage === index}
                    className={`aspect-square overflow-hidden rounded-lg border-2 ${
                      selectedImage === index
                        ? "border-[#F75221]"
                        : "border-transparent"
                    }`}
                  >
                    <img
                      src={image}
                      alt={`${product.name} image ${index + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#F75221]">
              {product.product_type === "digital"
                ? "Digital product"
                : "Physical product"}
            </p>

            <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              {product.name}
            </h1>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              {salePrice !== null ? (
                <>
                  <span className="text-2xl font-bold">
                    {formatPrice(salePrice, store.currency)}
                  </span>
                  <span className="text-lg text-[#999999] line-through">
                    {formatPrice(basePrice, store.currency)}
                  </span>
                  <span className="rounded-full bg-[#FFF0EA] px-3 py-1 text-xs font-semibold text-[#F75221]">
                    Sale
                  </span>
                </>
              ) : (
                <span className="text-2xl font-bold">
                  {formatPrice(basePrice, store.currency)}
                </span>
              )}
            </div>

            {product.description && (
              <div className="mt-7 whitespace-pre-line text-sm leading-7 text-[#666666]">
                {product.description}
              </div>
            )}

            {product.variants.length > 0 && (
              <div className="mt-8">
                <label
                  htmlFor="product-variant"
                  className="mb-2 block text-sm font-semibold"
                >
                  Select option
                </label>

                <select
                  id="product-variant"
                  value={selectedVariantId}
                  onChange={(event) => setSelectedVariantId(event.target.value)}
                  className="h-12 w-full rounded-lg border border-[#DDDDDD] bg-white px-4 text-sm outline-none focus:border-[#F75221]"
                >
                  {product.variants.map((variant: StorefrontVariant) => (
                    <option key={variant.id} value={variant.id}>
                      {variant.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="mt-7">
              <p className="mb-3 text-sm font-semibold">Quantity</p>

              <div className="inline-flex h-12 items-center rounded-lg border border-[#DDDDDD]">
                <button
                  type="button"
                  disabled={!canDecrease}
                  onClick={() => setQuantity((value) => Math.max(
                    Math.max(1, product.minimum_order || 1),
                    value - 1
                  ))}
                  className="h-full w-12 text-lg disabled:cursor-not-allowed disabled:text-[#CCCCCC]"
                  aria-label="Decrease quantity"
                >
                  −
                </button>

                <span className="w-12 text-center text-sm font-medium">
                  {quantity}
                </span>

                <button
                  type="button"
                  disabled={!canIncrease}
                  onClick={() => setQuantity((value) => Math.min(
                    maxQuantity,
                    value + 1
                  ))}
                  className="h-full w-12 text-lg disabled:cursor-not-allowed disabled:text-[#CCCCCC]"
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>
            </div>

            {tracksInventory && stockQuantity !== null && (
              <p
                className={`mt-4 text-xs font-medium ${
                  isOutOfStock ? "text-red-600" : "text-[#777777]"
                }`}
              >
                {isOutOfStock
                  ? "Out of stock"
                  : stockQuantity <= 10
                    ? `${stockQuantity} available`
                    : "In stock"}
              </p>
            )}

            <button
              type="button"
              disabled={isOutOfStock}
              className="mt-8 h-12 w-full rounded-lg bg-[#F75221] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#E84618] disabled:cursor-not-allowed disabled:bg-[#CCCCCC]"
            >
              {isOutOfStock ? "Out of stock" : "Add to cart"}
            </button>

            <div className="mt-8 border-t border-[#EEEEEE] pt-6">
              {product.sku && (
                <p className="text-xs text-[#777777]">
                  SKU: {selectedVariant?.sku || product.sku}
                </p>
              )}

              {product.category_id && (
                <p className="mt-2 text-xs text-[#777777]">
                  Category:{" "}
                  {data.categories.find(
                    (category) => category.id === product.category_id
                  )?.name ?? "Uncategorized"}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      <footer className="border-t border-[#EEEEEE]">
        <div className="mx-auto max-w-7xl px-5 py-8 text-center sm:px-8">
          <p className="text-xs text-[#888888]">
            © {new Date().getFullYear()} {store.name}. All rights reserved.
          </p>
        </div>
      </footer>
    </main>
  );
}
