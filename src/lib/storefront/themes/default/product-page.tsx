
"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import type {
  StorefrontProductPageProps,
  StorefrontVariant,
} from "../../types";
import { addStorefrontCartItem, STOREFRONT_OPEN_CART_EVENT } from "../../cart";
import StorefrontCartButton from "./storefront-cart-button";

function toNumber(value: unknown, fallback = 0): number {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : fallback;
  }

  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  }

  return fallback;
}

function formatPrice(amount: unknown, currency: string) {
  const numericAmount = toNumber(amount);

  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: currency || "NGN",
      maximumFractionDigits: 2,
    }).format(numericAmount);
  } catch {
    return `${currency || "NGN"} ${numericAmount.toLocaleString("en-NG")}`;
  }
}

function getSalePrice(
  price: unknown,
  salePrice: unknown,
  saleStartDate?: string | null,
  saleEndDate?: string | null,
): number | null {
  const numericPrice = toNumber(price);
  const numericSalePrice = toNumber(salePrice, -1);

  if (numericSalePrice <= 0 || numericSalePrice >= numericPrice) {
    return null;
  }

  const now = new Date();

  if (saleStartDate && new Date(saleStartDate) > now) return null;
  if (saleEndDate && new Date(saleEndDate) < now) return null;

  return numericSalePrice;
}

export default function ProductPage({
  data,
  product,
}: StorefrontProductPageProps) {
  const { store, categories } = data;
  const variants = product.variants ?? [];
  const images = product.image_urls ?? [];

  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    "",
  );
  const [quantity, setQuantity] = useState(
    Math.max(1, toNumber(product.minimum_order, 1)),
  );
  const [added, setAdded] = useState(false);

  const selectedVariant = useMemo(
    () =>
      variants.find((variant) => variant.id === selectedVariantId) ?? null,
    [variants, selectedVariantId],
  );

  const basePrice = toNumber(
    selectedVariant?.price ?? product.price,
  );

  const salePrice = selectedVariant
    ? getSalePrice(basePrice, selectedVariant.sale_price)
    : getSalePrice(
        basePrice,
        product.sale_price,
        product.sale_start_date,
        product.sale_end_date,
      );

  const currentPrice = salePrice ?? basePrice;

  const tracksInventory =
    selectedVariant?.track_inventory ?? product.track_inventory;

  const stockQuantity = toNumber(
    selectedVariant?.stock_quantity ?? product.stock_quantity,
    0,
  );

  const hasBackorders = Boolean(product.allow_backorders);

  const isOutOfStock =
    Boolean(tracksInventory) &&
    !hasBackorders &&
    stockQuantity <= 0;

  const orderMaximumValue = toNumber(product.maximum_order);

  const orderMaximum =
    orderMaximumValue > 0 ? orderMaximumValue : null;

  const stockMaximum =
    tracksInventory && !hasBackorders
      ? Math.max(0, stockQuantity)
      : null;

  const maxQuantity =
    orderMaximum !== null && stockMaximum !== null
      ? Math.min(orderMaximum, stockMaximum)
      : orderMaximum ?? stockMaximum;

  const minimumOrder = Math.max(
    1,
    toNumber(product.minimum_order, 1),
  );

  const canDecrease = quantity > minimumOrder;

  const canIncrease =
    maxQuantity === null || quantity < maxQuantity;

  const category = categories.find(
    (item) => item.id === product.category_id,
  );

  const hasVariants = variants.length > 0;
  const activeImage = images[selectedImage] ?? images[0] ?? null;

  function handleVariantChange(variant: StorefrontVariant) {
    setSelectedVariantId(variant.id);

    const variantTracksInventory =
      variant.track_inventory ?? product.track_inventory;

    const variantStock = toNumber(
      variant.stock_quantity ?? product.stock_quantity,
    );

    const variantStockMaximum =
      variantTracksInventory && !hasBackorders
        ? Math.max(0, variantStock)
        : null;

    const variantMaximum =
      orderMaximum !== null && variantStockMaximum !== null
        ? Math.min(orderMaximum, variantStockMaximum)
        : orderMaximum ?? variantStockMaximum;

    setQuantity(
      variantMaximum !== null
        ? Math.min(minimumOrder, variantMaximum)
        : minimumOrder,
    );

    setAdded(false);
  }

  function handleAddToCart() {
    if (
      (hasVariants && !selectedVariant) ||
      isOutOfStock ||
      (maxQuantity !== null && maxQuantity < minimumOrder)
    ) {
      return;
    }

    const safeQuantity =
      maxQuantity === null
        ? quantity
        : Math.min(quantity, maxQuantity);

    addStorefrontCartItem(store.id, {
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      productImage: activeImage,
      variantId: selectedVariant?.id ?? null,
      variantName: selectedVariant?.name ?? null,
      sku: selectedVariant?.sku ?? product.sku ?? null,
      price: currentPrice,
      quantity: safeQuantity,
      maxQuantity,
    });

    setAdded(true);
    window.dispatchEvent(new CustomEvent(STOREFRONT_OPEN_CART_EVENT));

    window.setTimeout(() => {
      setAdded(false);
    }, 2200);
  }

  return (
    <main className="min-h-screen bg-white text-neutral-900">
      <header className="sticky top-0 z-40 border-b border-neutral-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-[72px] max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-12">
          <Link href="/" className="flex min-w-0 items-center gap-3">
            {store.logo_url && (
              <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full">
                <Image
                  src={store.logo_url}
                  alt={store.name}
                  fill
                  sizes="36px"
                  className="object-cover"
                />
              </div>
            )}

            <span className="truncate text-base font-semibold tracking-tight">
              {store.name}
            </span>
          </Link>

          <div className="flex items-center gap-3 sm:gap-6">
            <Link
              href="/"
              className="hidden text-sm text-neutral-600 transition hover:text-neutral-950 sm:block"
            >
              Back to store
            </Link>

            <StorefrontCartButton
              storeId={store.id}
              currency={store.currency}
              products={data.products}
            />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1440px] px-5 pb-20 pt-6 sm:px-8 sm:pt-10 lg:px-12">
        <nav className="mb-8 flex items-center gap-2 text-xs text-neutral-400">
          <Link href="/" className="transition hover:text-neutral-900">
            Home
          </Link>

          <span>/</span>

          {category && (
            <>
              <span>{category.name}</span>
              <span>/</span>
            </>
          )}

          <span className="max-w-[220px] truncate text-neutral-700">
            {product.name}
          </span>
        </nav>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-20">
          <section className="min-w-0">
            <div className="relative aspect-[4/4.4] overflow-hidden rounded-2xl bg-neutral-100 sm:aspect-square">
              {activeImage ? (
                <Image
                  src={activeImage}
                  alt={product.name}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-neutral-400">
                  No product image available
                </div>
              )}

              {salePrice !== null && (
                <span className="absolute left-5 top-5 rounded-full bg-white px-3 py-1.5 text-[12px] font-semibold uppercase tracking-wide text-neutral-900 shadow-sm">
                  Sale
                </span>
              )}
            </div>

            {images.length > 1 && (
              <div className="mt-4 grid grid-cols-5 gap-3 sm:grid-cols-6">
                {images.map((image, index) => (
                  <button
                    key={`${image}-${index}`}
                    type="button"
                    onClick={() => setSelectedImage(index)}
                    aria-label={`View product image ${index + 1}`}
                    className={`relative aspect-square overflow-hidden rounded-xl bg-neutral-100 ${
                      selectedImage === index
                        ? "ring-2 ring-neutral-900 ring-offset-2"
                        : "opacity-65 transition hover:opacity-100"
                    }`}
                  >
                    <Image
                      src={image}
                      alt={`${product.name} image ${index + 1}`}
                      fill
                      sizes="100px"
                      className="object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="lg:sticky lg:top-[112px] lg:h-fit">
            <div className="mb-5 flex items-center gap-2">
              <span className="rounded-full bg-neutral-100 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-neutral-600">
                {product.product_type === "digital"
                  ? "Digital product"
                  : "Physical product"}
              </span>

              {category && (
                <span className="text-xs text-neutral-400">
                  {category.name}
                </span>
              )}
            </div>

            <h1 className="max-w-xl text-[30px] font-semibold leading-[1.15] tracking-tight text-neutral-950 sm:text-[38px]">
              {product.name}
            </h1>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <span className="text-xl font-semibold tracking-tight text-neutral-950">
                {formatPrice(currentPrice, store.currency)}
              </span>

              {salePrice !== null && (
                <>
                  <span className="text-base text-neutral-400 line-through">
                    {formatPrice(basePrice, store.currency)}
                  </span>

                  <span className="rounded-full bg-red-50 px-2.5 py-1 text-[10px] font-semibold text-red-600">
                    {Math.round(
                      ((basePrice - salePrice) / basePrice) * 100,
                    )}
                    % OFF
                  </span>
                </>
              )}
            </div>

            {product.description && (
              <div className="mt-7 whitespace-pre-line text-sm leading-7 text-neutral-600">
                {product.description}
              </div>
            )}

            <div className="my-8 h-px bg-neutral-100" />

            {hasVariants && (
              <div className="mb-7">
                <div className="mb-3 flex items-center justify-between">
                  <label className="text-sm font-medium text-neutral-900">
                    Choose an option
                  </label>

                  {selectedVariant && (
                    <span className="text-xs text-neutral-500">
                      {selectedVariant.name}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {variants.map((variant) => {
                    const isSelected =
                      selectedVariantId === variant.id;

                    const variantTracksInventory =
                      variant.track_inventory ?? product.track_inventory;

                    const variantStock = toNumber(
                      variant.stock_quantity ?? product.stock_quantity,
                    );

                    const unavailable =
                      Boolean(variantTracksInventory) &&
                      !hasBackorders &&
                      variantStock <= 0;

                    return (
                      <button
                        key={variant.id}
                        type="button"
                        disabled={unavailable}
                        onClick={() => handleVariantChange(variant)}
                        className={`min-h-[44px] rounded-lg border px-3 py-2.5 text-left text-xs transition ${
                          isSelected
                            ? "border-neutral-900 bg-neutral-900 text-white"
                            : "border-neutral-200 text-neutral-700 hover:border-neutral-400"
                        } disabled:cursor-not-allowed disabled:opacity-40`}
                      >
                        <span className="block font-medium">
                          {variant.name}
                        </span>

                        {unavailable && (
                          <span className="mt-1 block text-[10px]">
                            Out of stock
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="mb-7">
              <label className="mb-3 block text-sm font-medium text-neutral-900">
                Quantity
              </label>

              <div className="flex h-12 w-[148px] items-center justify-between rounded-full border border-neutral-200 px-2">
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((current) =>
                      Math.max(minimumOrder, current - 1),
                    )
                  }
                  disabled={!canDecrease}
                  aria-label="Decrease quantity"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-lg text-neutral-600 transition hover:bg-neutral-100 disabled:opacity-30"
                >
                  −
                </button>

                <span className="text-sm font-medium tabular-nums">
                  {quantity}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    setQuantity((current) =>
                      maxQuantity === null
                        ? current + 1
                        : Math.min(maxQuantity, current + 1),
                    )
                  }
                  disabled={!canIncrease}
                  aria-label="Increase quantity"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-lg text-neutral-600 transition hover:bg-neutral-100 disabled:opacity-30"
                >
                  +
                </button>
              </div>

              {minimumOrder > 1 && (
                <p className="mt-2 text-xs text-neutral-500">
                  Minimum order: {minimumOrder}
                </p>
              )}
            </div>

            {tracksInventory && !hasBackorders && (
              <p
                className={`mb-5 text-xs ${
                  isOutOfStock ? "text-red-600" : "text-neutral-500"
                }`}
              >
                {isOutOfStock
                  ? "Out of stock"
                  : `${stockQuantity} available`}
              </p>
            )}

            <button
              type="button"
              onClick={handleAddToCart}
              disabled={
                (hasVariants && !selectedVariant) ||
                isOutOfStock ||
                (maxQuantity !== null && maxQuantity < minimumOrder)
              }
              className={`flex h-[54px] w-full items-center justify-center rounded-full px-6 text-sm font-semibold transition ${
                added
                  ? "bg-emerald-700 text-white"
                  : "bg-neutral-900 text-white hover:bg-neutral-700"
              } disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-400`}
            >
              {hasVariants && !selectedVariant
                ? "Choose an option"
                : isOutOfStock
                ? "Out of stock"
                : added
                  ? "Added to cart"
                  : "Add to cart"}
            </button>

            <p className="mt-3 text-center text-xs text-neutral-400">
              Your item will be saved in your shopping cart.
            </p>

            <div className="mt-9 border-t border-neutral-100 pt-6">
              <div className="flex flex-wrap gap-x-6 gap-y-3 text-xs text-neutral-500">
                {product.sku && (
                  <span>
                    SKU:{" "}
                    <span className="text-neutral-800">
                      {product.sku}
                    </span>
                  </span>
                )}

                {category && (
                  <span>
                    Category:{" "}
                    <span className="text-neutral-800">
                      {category.name}
                    </span>
                  </span>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>

      <footer className="border-t border-neutral-100">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-5 py-8 text-xs text-neutral-400 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-12">
          <span>{store.name}</span>
          <span>Powered by Vendbaze</span>
        </div>
      </footer>
    </main>
  );
}
