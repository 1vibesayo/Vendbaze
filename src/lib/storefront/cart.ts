
export type StorefrontCartItem = {
  productId: string;
  productSlug: string;
  productName: string;
  productImage: string | null;
  variantId: string | null;
  variantName: string | null;
  sku: string | null;
  price: number;
  quantity: number;
  maxQuantity: number | null;
};

export type StorefrontCart = {
  storeId: string;
  items: StorefrontCartItem[];
  updatedAt: string;
};

export const STOREFRONT_CART_EVENT = "vendbaze:cart-updated";

function getCartKey(storeId: string) {
  return `vendbaze-storefront-cart:${storeId}`;
}

function emptyCart(storeId: string): StorefrontCart {
  return {
    storeId,
    items: [],
    updatedAt: new Date().toISOString(),
  };
}

export function getStorefrontCart(storeId: string): StorefrontCart {
  if (typeof window === "undefined") return emptyCart(storeId);

  try {
    const stored = localStorage.getItem(getCartKey(storeId));

    if (!stored) return emptyCart(storeId);

    const parsed = JSON.parse(stored) as StorefrontCart;

    if (!parsed || !Array.isArray(parsed.items)) {
      return emptyCart(storeId);
    }

    return {
      ...parsed,
      storeId,
      items: parsed.items,
    };
  } catch {
    return emptyCart(storeId);
  }
}

function saveCart(cart: StorefrontCart) {
  if (typeof window === "undefined") return;

  localStorage.setItem(getCartKey(cart.storeId), JSON.stringify(cart));

  window.dispatchEvent(
    new CustomEvent(STOREFRONT_CART_EVENT, {
      detail: { storeId: cart.storeId },
    }),
  );
}

export function addStorefrontCartItem(
  storeId: string,
  item: StorefrontCartItem,
) {
  if (typeof window === "undefined") return;

  const cart = getStorefrontCart(storeId);

  const existingIndex = cart.items.findIndex(
    (existing) =>
      existing.productId === item.productId &&
      existing.variantId === item.variantId,
  );

  const items = [...cart.items];

  if (existingIndex >= 0) {
    const existing = items[existingIndex];

    const requestedQuantity = existing.quantity + item.quantity;

    const quantity =
      item.maxQuantity !== null
        ? Math.min(requestedQuantity, item.maxQuantity)
        : requestedQuantity;

    items[existingIndex] = {
      ...existing,
      ...item,
      quantity,
    };
  } else {
    const quantity =
      item.maxQuantity !== null
        ? Math.min(item.quantity, item.maxQuantity)
        : item.quantity;

    items.push({ ...item, quantity });
  }

  saveCart({
    storeId,
    items,
    updatedAt: new Date().toISOString(),
  });
}

export function updateStorefrontCartItemQuantity(
  storeId: string,
  productId: string,
  variantId: string | null,
  quantity: number,
) {
  const cart = getStorefrontCart(storeId);

  const items = cart.items.map((item) => {
    if (
      item.productId !== productId ||
      item.variantId !== variantId
    ) {
      return item;
    }

    const safeQuantity =
      item.maxQuantity !== null
        ? Math.min(quantity, item.maxQuantity)
        : quantity;

    return {
      ...item,
      quantity: Math.max(1, safeQuantity),
    };
  });

  saveCart({
    ...cart,
    items,
    updatedAt: new Date().toISOString(),
  });
}

export function removeStorefrontCartItem(
  storeId: string,
  productId: string,
  variantId: string | null,
) {
  const cart = getStorefrontCart(storeId);

  saveCart({
    ...cart,
    items: cart.items.filter(
      (item) =>
        item.productId !== productId ||
        item.variantId !== variantId,
    ),
    updatedAt: new Date().toISOString(),
  });
}

export function clearStorefrontCart(storeId: string) {
  saveCart(emptyCart(storeId));
}


export type StorefrontCurrentPrice = {
  productId: string;
  variantId: string | null;
  price: number;
};

/** Refreshes cached cart prices against the latest published storefront prices. */
export function syncStorefrontCartPrices(
  storeId: string,
  currentPrices: StorefrontCurrentPrice[],
) {
  const cart = getStorefrontCart(storeId);
  const priceMap = new Map(
    currentPrices.map((entry) => [`${entry.productId}:${entry.variantId ?? "default"}`, entry.price]),
  );
  let changed = false;
  const items = cart.items.map((item) => {
    const latestPrice = priceMap.get(`${item.productId}:${item.variantId ?? "default"}`);
    if (latestPrice === undefined || !Number.isFinite(latestPrice) || latestPrice < 0 || latestPrice === item.price) return item;
    changed = true;
    return { ...item, price: latestPrice };
  });
  if (changed) saveCart({ ...cart, items, updatedAt: new Date().toISOString() });
  return changed;
}

export function getStorefrontCartCount(storeId: string) {
  return getStorefrontCart(storeId).items.reduce(
    (total, item) => total + item.quantity,
    0,
  );
}

export function getStorefrontCartSubtotal(
  items: StorefrontCartItem[],
) {
  return items.reduce(
    (total, item) => total + item.price * item.quantity,
    0,
  );
}
