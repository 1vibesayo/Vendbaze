
"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ShoppingBag,
  X,
  Plus,
  Minus,
  Trash2,
} from "lucide-react";
import {
  getStorefrontCart,
  getStorefrontCartSubtotal,
  updateStorefrontCartItemQuantity,
  removeStorefrontCartItem,
  STOREFRONT_CART_EVENT,
  syncStorefrontCartPrices,
  type StorefrontCartItem,
} from "../../cart";

type Props = {
  storeId: string;
  currency: string;
  products: import("../../types").StorefrontProduct[];
};

function formatPrice(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: currency || "NGN",
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency || "NGN"} ${amount.toLocaleString("en-NG")}`;
  }
}

export default function StorefrontCartButton({
  storeId,
  currency,
  products,
}: Props) {
  const [items, setItems] = useState<StorefrontCartItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  const refreshCart = useCallback(() => {
    setItems(getStorefrontCart(storeId).items);
  }, [storeId]);

  useEffect(() => {
    const currentPrices = products.flatMap((product) => {
      const activeSale = (base: number, sale: number | string | null, start?: string | null, end?: string | null) => {
        if (sale === null) return base;
        const saleValue = Number(sale);
        const now = Date.now();
        if (!Number.isFinite(saleValue) || saleValue < 0 || saleValue >= base) return base;
        if (start && new Date(start).getTime() > now) return base;
        if (end && new Date(end).getTime() < now) return base;
        return saleValue;
      };
      const basePrice = Number(product.price);
      const prices: { productId: string; variantId: string | null; price: number }[] = [{ productId: product.id, variantId: null, price: activeSale(basePrice, product.sale_price, product.sale_start_date, product.sale_end_date) }];
      for (const variant of product.variants ?? []) {
        const variantBase = Number(variant.price ?? product.price);
        prices.push({ productId: product.id, variantId: variant.id, price: activeSale(variantBase, variant.sale_price) });
      }
      return prices;
    });
    syncStorefrontCartPrices(storeId, currentPrices);
    refreshCart();

    function handleCartUpdate(event: Event) {
      const customEvent = event as CustomEvent<{
        storeId?: string;
      }>;

      if (
        !customEvent.detail?.storeId ||
        customEvent.detail.storeId === storeId
      ) {
        refreshCart();
      }
    }

    window.addEventListener(
      STOREFRONT_CART_EVENT,
      handleCartUpdate,
    );

    window.addEventListener("storage", refreshCart);

    return () => {
      window.removeEventListener(
        STOREFRONT_CART_EVENT,
        handleCartUpdate,
      );

      window.removeEventListener("storage", refreshCart);
    };
  }, [refreshCart, storeId, products]);

  const itemCount = items.reduce(
    (total, item) => total + item.quantity,
    0,
  );

  const subtotal = getStorefrontCartSubtotal(items);

  function changeQuantity(
    item: StorefrontCartItem,
    quantity: number,
  ) {
    updateStorefrontCartItemQuantity(
      storeId,
      item.productId,
      item.variantId,
      quantity,
    );

    refreshCart();
  }

  function removeItem(item: StorefrontCartItem) {
    removeStorefrontCartItem(
      storeId,
      item.productId,
      item.variantId,
    );

    refreshCart();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label={`Open cart, ${itemCount} items`}
        className="relative flex h-10 w-10 items-center justify-center rounded-full text-neutral-800 transition hover:bg-neutral-100"
      >
        <ShoppingBag size={19} strokeWidth={1.7} />

        {itemCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-[19px] min-w-[19px] items-center justify-center rounded-full bg-neutral-900 px-1 text-[10px] font-semibold text-white">
            {itemCount > 99 ? "99+" : itemCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-[100]">
          <button
            type="button"
            aria-label="Close cart"
            onClick={() => setIsOpen(false)}
            className="absolute inset-0 bg-black/40"
          />

          <aside className="absolute right-0 top-0 flex h-full w-full max-w-[460px] flex-col bg-white shadow-2xl">
            <div className="flex h-[72px] shrink-0 items-center justify-between border-b border-neutral-100 px-6">
              <div className="flex items-center gap-3">
                <h2 className="text-base font-semibold text-neutral-950">
                  Your cart
                </h2>

                <span className="rounded-full bg-neutral-100 px-2 py-1 text-[11px] text-neutral-600">
                  {itemCount} {itemCount === 1 ? "item" : "items"}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close cart"
                className="flex h-9 w-9 items-center justify-center rounded-full text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900"
              >
                <X size={19} />
              </button>
            </div>

            {items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
                <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-neutral-100 text-neutral-400">
                  <ShoppingBag size={25} strokeWidth={1.5} />
                </div>

                <h3 className="text-base font-semibold text-neutral-900">
                  Your cart is empty
                </h3>

                <p className="mt-2 max-w-[260px] text-sm leading-6 text-neutral-500">
                  Looks like you haven't added anything to your cart yet.
                </p>

                <Link
                  href="/"
                  onClick={() => setIsOpen(false)}
                  className="mt-6 flex h-11 items-center justify-center rounded-full bg-neutral-900 px-7 text-sm font-medium text-white transition hover:bg-neutral-700"
                >
                  Continue shopping
                </Link>
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto px-6 py-5">
                  <div className="space-y-6">
                    {items.map((item) => (
                      <div
                        key={`${item.productId}-${item.variantId ?? "default"}`}
                        className="flex gap-4"
                      >
                        <div className="relative h-[100px] w-[84px] shrink-0 overflow-hidden rounded-xl bg-neutral-100">
                          {item.productImage ? (
                            <Image
                              src={item.productImage}
                              alt={item.productName}
                              fill
                              sizes="84px"
                              className="object-cover"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-[10px] text-neutral-400">
                              No image
                            </div>
                          )}
                        </div>

                        <div className="flex min-w-0 flex-1 flex-col">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <Link
                                href={`/products/${item.productSlug}`}
                                onClick={() => setIsOpen(false)}
                                className="line-clamp-2 text-sm font-medium text-neutral-900 transition hover:text-neutral-500"
                              >
                                {item.productName}
                              </Link>

                              {item.variantName && (
                                <p className="mt-1 text-xs text-neutral-500">
                                  {item.variantName}
                                </p>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() => removeItem(item)}
                              aria-label={`Remove ${item.productName}`}
                              className="shrink-0 text-neutral-400 transition hover:text-red-600"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>

                          <p className="mt-2 text-sm font-semibold text-neutral-900">
                            {formatPrice(
                              item.price * item.quantity,
                              currency,
                            )}
                          </p>

                          <div className="mt-auto flex h-8 w-[104px] items-center justify-between rounded-full border border-neutral-200 px-1">
                            <button
                              type="button"
                              onClick={() =>
                                changeQuantity(item, item.quantity - 1)
                              }
                              disabled={item.quantity <= 1}
                              aria-label="Decrease quantity"
                              className="flex h-7 w-7 items-center justify-center rounded-full text-neutral-600 hover:bg-neutral-100 disabled:opacity-30"
                            >
                              <Minus size={13} />
                            </button>

                            <span className="text-xs font-medium tabular-nums">
                              {item.quantity}
                            </span>

                            <button
                              type="button"
                              onClick={() =>
                                changeQuantity(item, item.quantity + 1)
                              }
                              disabled={
                                item.maxQuantity !== null &&
                                item.quantity >= item.maxQuantity
                              }
                              aria-label="Increase quantity"
                              className="flex h-7 w-7 items-center justify-center rounded-full text-neutral-600 hover:bg-neutral-100 disabled:opacity-30"
                            >
                              <Plus size={13} />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="shrink-0 border-t border-neutral-100 bg-white px-6 pb-7 pt-5">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-sm text-neutral-500">
                      Subtotal
                    </span>

                    <span className="text-lg font-semibold text-neutral-950">
                      {formatPrice(subtotal, currency)}
                    </span>
                  </div>

                  <p className="mb-5 text-xs text-neutral-400">
                    Shipping and any additional charges are calculated separately.
                  </p>

                  <Link
                    href="/"
                    onClick={() => setIsOpen(false)}
                    className="flex h-[50px] w-full items-center justify-center rounded-full bg-neutral-900 text-sm font-semibold text-white transition hover:bg-neutral-700"
                  >
                    Continue shopping
                  </Link>
                </div>
              </>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
