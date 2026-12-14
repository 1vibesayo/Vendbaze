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
export const STOREFRONT_OPEN_CART_EVENT = "vendbaze:open-cart";
const COOKIE_PREFIX = "vb_cart_";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 30;
const COOKIE_CHUNK_SIZE = 3000;
const MAX_COOKIE_CHUNKS = 4;

function cookieBase(storeId: string) {
  return `${COOKIE_PREFIX}${storeId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
}

function emptyCart(storeId: string): StorefrontCart {
  return { storeId, items: [], updatedAt: new Date().toISOString() };
}

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const prefix = `${name}=`;
  const entry = document.cookie.split(";").map((part) => part.trim()).find((part) => part.startsWith(prefix));
  return entry ? entry.slice(prefix.length) : null;
}

function writeCookie(name: string, value: string, maxAge = COOKIE_MAX_AGE) {
  if (typeof document === "undefined") return;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${name}=${value}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`;
}

function removeCookie(name: string) {
  writeCookie(name, "", 0);
}

export function getStorefrontCart(storeId: string): StorefrontCart {
  if (typeof document === "undefined") return emptyCart(storeId);
  try {
    const base = cookieBase(storeId);
    const count = Math.min(MAX_COOKIE_CHUNKS, Math.max(0, Number(readCookie(`${base}_n`) || 0)));
    if (!count) {
      // One-time migration keeps existing carts created by the previous localStorage version.
      try {
        const legacy = window.localStorage.getItem(`vendbaze-storefront-cart:${storeId}`);
        if (legacy) {
          const parsed = JSON.parse(legacy) as StorefrontCart;
          if (parsed && Array.isArray(parsed.items)) {
            const migrated = { ...parsed, storeId };
            saveCart(migrated);
            window.localStorage.removeItem(`vendbaze-storefront-cart:${storeId}`);
            return migrated;
          }
        }
      } catch { /* Ignore malformed legacy cart data. */ }
      return emptyCart(storeId);
    }
    let encoded = "";
    for (let index = 0; index < count; index += 1) {
      const chunk = readCookie(`${base}_${index}`);
      if (chunk === null) return emptyCart(storeId);
      encoded += chunk;
    }
    const binary = atob(encoded);
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    const decoded = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(decoded) as StorefrontCart;
    if (!parsed || !Array.isArray(parsed.items)) return emptyCart(storeId);
    const items = parsed.items.filter((item) => item && typeof item.productId === "string" && Number.isFinite(item.price) && Number.isFinite(item.quantity) && item.quantity > 0);
    return { ...parsed, storeId, items };
  } catch {
    return emptyCart(storeId);
  }
}

function saveCart(cart: StorefrontCart) {
  if (typeof document === "undefined") return;
  const base = cookieBase(cart.storeId);
  const json = JSON.stringify(cart);
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
  const encoded = btoa(binary);
  const chunks = encoded.match(new RegExp(`.{1,${COOKIE_CHUNK_SIZE}}`, "g")) ?? [];
  if (chunks.length > MAX_COOKIE_CHUNKS) {
    window.dispatchEvent(new CustomEvent(STOREFRONT_CART_EVENT, { detail: { storeId: cart.storeId, error: "cart-too-large" } }));
    return;
  }
  const previousCount = Number(readCookie(`${base}_n`) || 0);
  chunks.forEach((chunk, index) => writeCookie(`${base}_${index}`, chunk));
  for (let index = chunks.length; index < previousCount; index += 1) removeCookie(`${base}_${index}`);
  writeCookie(`${base}_n`, String(chunks.length));
  window.dispatchEvent(new CustomEvent(STOREFRONT_CART_EVENT, { detail: { storeId: cart.storeId } }));
}

export function addStorefrontCartItem(storeId: string, item: StorefrontCartItem) {
  if (typeof document === "undefined") return;
  const cart = getStorefrontCart(storeId);
  const index = cart.items.findIndex((existing) => existing.productId === item.productId && existing.variantId === item.variantId);
  const items = [...cart.items];
  if (index >= 0) {
    const existing = items[index];
    const requested = existing.quantity + item.quantity;
    items[index] = { ...existing, ...item, quantity: item.maxQuantity === null ? requested : Math.min(requested, item.maxQuantity) };
  } else {
    items.push({ ...item, quantity: item.maxQuantity === null ? item.quantity : Math.min(item.quantity, item.maxQuantity) });
  }
  saveCart({ storeId, items, updatedAt: new Date().toISOString() });
}

export function updateStorefrontCartItemQuantity(storeId: string, productId: string, variantId: string | null, quantity: number) {
  const cart = getStorefrontCart(storeId);
  const items = cart.items.map((item) => {
    if (item.productId !== productId || item.variantId !== variantId) return item;
    const capped = item.maxQuantity === null ? quantity : Math.min(quantity, item.maxQuantity);
    return { ...item, quantity: Math.max(1, capped) };
  });
  saveCart({ ...cart, items, updatedAt: new Date().toISOString() });
}

export function removeStorefrontCartItem(storeId: string, productId: string, variantId: string | null) {
  const cart = getStorefrontCart(storeId);
  saveCart({ ...cart, items: cart.items.filter((item) => item.productId !== productId || item.variantId !== variantId), updatedAt: new Date().toISOString() });
}

export function clearStorefrontCart(storeId: string) {
  const base = cookieBase(storeId);
  const count = Number(readCookie(`${base}_n`) || 0);
  for (let index = 0; index < Math.min(count, MAX_COOKIE_CHUNKS); index += 1) removeCookie(`${base}_${index}`);
  removeCookie(`${base}_n`);
  window.dispatchEvent(new CustomEvent(STOREFRONT_CART_EVENT, { detail: { storeId } }));
}

export type StorefrontCurrentPrice = { productId: string; variantId: string | null; price: number };

export function syncStorefrontCartPrices(storeId: string, currentPrices: StorefrontCurrentPrice[]) {
  const cart = getStorefrontCart(storeId);
  const priceMap = new Map(currentPrices.map((entry) => [`${entry.productId}:${entry.variantId ?? "default"}`, entry.price]));
  let changed = false;
  const items = cart.items.map((item) => {
    const price = priceMap.get(`${item.productId}:${item.variantId ?? "default"}`);
    if (price === undefined || !Number.isFinite(price) || price < 0 || price === item.price) return item;
    changed = true;
    return { ...item, price };
  });
  if (changed) saveCart({ ...cart, items, updatedAt: new Date().toISOString() });
  return changed;
}

export function getStorefrontCartCount(storeId: string) {
  return getStorefrontCart(storeId).items.reduce((total, item) => total + item.quantity, 0);
}

export function getStorefrontCartSubtotal(items: StorefrontCartItem[]) {
  return items.reduce((total, item) => total + item.price * item.quantity, 0);
}
