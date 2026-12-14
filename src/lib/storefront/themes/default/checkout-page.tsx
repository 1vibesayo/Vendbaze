"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { ArrowLeft, ArrowRight, MessageCircle, ShoppingBag } from "lucide-react";
import { clearStorefrontCart, getStorefrontCart, getStorefrontCartSubtotal, STOREFRONT_CART_EVENT, syncStorefrontCartPrices, type StorefrontCartItem } from "../../cart";
import type { StorefrontData } from "../../types";

function money(value: number, currency: string) {
  try { return new Intl.NumberFormat("en-NG", { style: "currency", currency: currency || "NGN", maximumFractionDigits: 2 }).format(value); }
  catch { return `${currency || "NGN"} ${value.toLocaleString("en-NG")}`; }
}

function whatsappNumber(value: string) {
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("0")) digits = `234${digits.slice(1)}`;
  return digits;
}

export default function StorefrontCheckoutPage({ data }: { data: StorefrontData }) {
  const { store } = data;
  const [items, setItems] = useState<StorefrontCartItem[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const refresh = () => setItems(getStorefrontCart(store.id).items);
    const activeSale = (base: number, sale: number | string | null, start?: string | null, end?: string | null) => {
      const value = Number(sale);
      if (sale === null || !Number.isFinite(value) || value < 0 || value >= base) return base;
      const now = Date.now();
      if (start && new Date(start).getTime() > now) return base;
      if (end && new Date(end).getTime() < now) return base;
      return value;
    };
    const currentPrices = data.products.flatMap((product) => {
      const base = Number(product.price);
      const entries: { productId: string; variantId: string | null; price: number }[] = [{ productId: product.id, variantId: null, price: activeSale(base, product.sale_price, product.sale_start_date, product.sale_end_date) }];
      for (const variant of product.variants ?? []) {
        const variantBase = Number(variant.price ?? product.price);
        entries.push({ productId: product.id, variantId: variant.id, price: activeSale(variantBase, variant.sale_price) });
      }
      return entries;
    });
    syncStorefrontCartPrices(store.id, currentPrices);
    refresh();
    window.addEventListener(STOREFRONT_CART_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => { window.removeEventListener(STOREFRONT_CART_EVENT, refresh); window.removeEventListener("storage", refresh); };
  }, [data.products, store.id]);

  const subtotal = useMemo(() => getStorefrontCartSubtotal(items), [items]);
  const collectName = store.checkout_collect_name;
  const collectEmail = store.checkout_collect_email;
  const collectAddress = store.checkout_collect_address && items.some((item) => data.products.find((product) => product.id === item.productId)?.product_type !== "digital");
  const canCheckout = Boolean(store.whatsapp_phone && whatsappNumber(store.whatsapp_phone));

  function placeOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!items.length) { setError("Your cart is empty. Add a product before checking out."); return; }
    const unavailable = items.some((item) => {
      const product = data.products.find((entry) => entry.id === item.productId);
      if (!product) return true;
      const variant = item.variantId ? product.variants.find((entry) => entry.id === item.variantId) : null;
      if ((item.variantId && !variant) || (product.variants.length > 0 && !item.variantId)) return true;
      const tracks = variant?.track_inventory ?? product.track_inventory;
      const stock = Number(variant?.stock_quantity ?? product.stock_quantity ?? 0);
      if (tracks && !product.allow_backorders && stock < item.quantity) return true;
      const minimum = Math.max(1, Number(product.minimum_order) || 1);
      const maximum = Number(product.maximum_order) > 0 ? Number(product.maximum_order) : null;
      return item.quantity < minimum || (maximum !== null && item.quantity > maximum);
    });
    if (unavailable) { setError("One or more items in your cart are no longer available in the selected quantity. Return to the store and update your cart."); return; }
    if (!canCheckout) { setError("This store has not configured a WhatsApp checkout number yet. Please contact the store directly."); return; }
    if (collectName && !customerName.trim()) { setError("Enter your name to continue."); return; }
    if (!phone.trim()) { setError("Enter a phone number the store can use to contact you."); return; }
    if (collectEmail && email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setError("Enter a valid email address."); return; }
    if (collectAddress && !address.trim()) { setError("Enter your delivery address to continue."); return; }

    const lines = items.map((item, index) => `${index + 1}. ${item.productName}${item.variantName ? ` (${item.variantName})` : ""}\n   Qty: ${item.quantity} × ${money(item.price, store.currency)} = ${money(item.price * item.quantity, store.currency)}${item.sku ? `\n   SKU: ${item.sku}` : ""}`);
    const message = [
      store.whatsapp_checkout_message || `Hello ${store.name}, I would like to place an order.`,
      "",
      `*ORDER FROM ${store.name.toUpperCase()}*`,
      ...lines,
      "",
      `*Subtotal: ${money(subtotal, store.currency)}*`,
      "Shipping and any additional charges to be confirmed by the store.",
      "",
      "*CUSTOMER DETAILS*",
      ...(collectName ? [`Name: ${customerName.trim()}`] : []),
      `Phone: ${phone.trim()}`,
      ...(collectEmail && email.trim() ? [`Email: ${email.trim()}`] : []),
      ...(collectAddress ? [`Delivery address: ${address.trim()}`] : []),
      ...(notes.trim() ? [`Order notes: ${notes.trim()}`] : []),
    ].join("\n");
    const url = `https://wa.me/${whatsappNumber(store.whatsapp_phone!)}?text=${encodeURIComponent(message)}`;
    setSubmitting(true);
    const opened = window.open(url, "_blank");
    if (opened) {
      opened.opener = null;
      clearStorefrontCart(store.id);
      setItems([]);
    } else {
      setError("Your browser blocked the WhatsApp window. Allow pop-ups for this store and try again.");
      setSubmitting(false);
    }
  }

  return <main className="min-h-screen bg-[#fafafa] text-neutral-900">
    <header className="border-b border-neutral-100 bg-white"><div className="mx-auto flex h-[68px] max-w-[1160px] items-center justify-between px-5 sm:px-8"><Link href="/" className="flex min-w-0 items-center gap-3">{store.logo_url && <span className="relative h-9 w-9 overflow-hidden rounded-full"><Image src={store.logo_url} alt={store.name} fill sizes="36px" className="object-cover" /></span>}<span className="truncate text-base font-semibold">{store.name}</span></Link><Link href="/" className="text-sm text-neutral-600 hover:text-neutral-950">Back to store</Link></div></header>
    <div className="mx-auto max-w-[1160px] px-5 pb-16 pt-7 sm:px-8 sm:pt-10">
      <Link href="/" className="inline-flex items-center gap-2 text-xs font-medium text-neutral-500 hover:text-neutral-900"><ArrowLeft size={14} /> Continue shopping</Link>
      <div className="mt-7 grid gap-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-12">
        <section><p className="text-xs font-semibold uppercase tracking-[0.16em] text-neutral-400">Checkout</p><h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Your details</h1><p className="mt-2 text-sm text-neutral-500">Share your contact and delivery details. You will review and send the order to the store on WhatsApp.</p>
          <form onSubmit={placeOrder} className="mt-7 space-y-5 rounded-2xl border border-neutral-200 bg-white p-5 sm:p-7">
            {collectName && <label className="block"><span className="mb-2 block text-sm font-medium">Full name <span className="text-red-500">*</span></span><input value={customerName} onChange={(event) => setCustomerName(event.target.value)} autoComplete="name" required className="h-12 w-full rounded-lg border border-neutral-200 px-3 text-sm outline-none transition focus:border-neutral-500" placeholder="Your full name" /></label>}
            <label className="block"><span className="mb-2 block text-sm font-medium">Phone number <span className="text-red-500">*</span></span><input value={phone} onChange={(event) => setPhone(event.target.value)} autoComplete="tel" type="tel" required className="h-12 w-full rounded-lg border border-neutral-200 px-3 text-sm outline-none transition focus:border-neutral-500" placeholder="e.g. 08012345678" /></label>
            {collectEmail && <label className="block"><span className="mb-2 block text-sm font-medium">Email address <span className="text-neutral-400">(optional)</span></span><input value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" type="email" className="h-12 w-full rounded-lg border border-neutral-200 px-3 text-sm outline-none transition focus:border-neutral-500" placeholder="you@example.com" /></label>}
            {collectAddress && <label className="block"><span className="mb-2 block text-sm font-medium">Delivery address <span className="text-red-500">*</span></span><textarea value={address} onChange={(event) => setAddress(event.target.value)} autoComplete="street-address" required rows={3} className="w-full rounded-lg border border-neutral-200 px-3 py-3 text-sm outline-none transition focus:border-neutral-500" placeholder="Street, area, city and state" /></label>}
            <label className="block"><span className="mb-2 block text-sm font-medium">Order notes <span className="text-neutral-400">(optional)</span></span><textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={3} maxLength={500} className="w-full rounded-lg border border-neutral-200 px-3 py-3 text-sm outline-none transition focus:border-neutral-500" placeholder="Any extra information for the store?" /></label>
            {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700">{error}</p>}
            <button type="submit" disabled={!items.length || submitting} className="flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-neutral-900 px-5 text-sm font-semibold text-white transition hover:bg-neutral-700 disabled:cursor-not-allowed disabled:bg-neutral-300"><MessageCircle size={17} /> {store.whatsapp_checkout_button_label || "Order via WhatsApp"} <ArrowRight size={16} /></button>
            <p className="text-center text-xs leading-5 text-neutral-400">Your order will be sent to {store.name} through WhatsApp. Payment and delivery arrangements are confirmed with the store.</p>
          </form>
        </section>
        <aside className="h-fit rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6 lg:sticky lg:top-6"><h2 className="text-base font-semibold">Order summary</h2><p className="mt-1 text-xs text-neutral-500">{items.reduce((count, item) => count + item.quantity, 0)} items</p>
          {items.length === 0 ? <div className="py-10 text-center"><ShoppingBag className="mx-auto text-neutral-300" size={28} /><p className="mt-3 text-sm text-neutral-500">Your cart is empty.</p><Link href="/" className="mt-4 inline-flex text-sm font-semibold text-neutral-900 underline underline-offset-4">Browse products</Link></div> : <><div className="mt-5 divide-y divide-neutral-100">{items.map((item) => <div key={`${item.productId}-${item.variantId ?? "default"}`} className="flex gap-3 py-4 first:pt-0"><div className="relative h-[68px] w-[60px] shrink-0 overflow-hidden rounded-lg bg-neutral-100">{item.productImage && <Image src={item.productImage} alt={item.productName} fill sizes="60px" className="object-cover" />}</div><div className="min-w-0 flex-1"><p className="line-clamp-2 text-sm font-medium">{item.productName}</p>{item.variantName && <p className="mt-1 text-xs text-neutral-500">{item.variantName}</p>}<p className="mt-1 text-xs text-neutral-500">Qty {item.quantity}</p></div><p className="shrink-0 text-sm font-semibold">{money(item.price * item.quantity, store.currency)}</p></div>)}</div><div className="mt-4 flex items-center justify-between border-t border-neutral-100 pt-4"><span className="text-sm text-neutral-500">Subtotal</span><span className="text-lg font-semibold">{money(subtotal, store.currency)}</span></div><p className="mt-2 text-xs leading-5 text-neutral-400">Shipping and any additional charges will be confirmed by the store.</p><Link href="/" className="mt-5 inline-flex items-center gap-2 text-xs font-semibold text-neutral-600 hover:text-neutral-950"><ArrowLeft size={13} /> Continue shopping</Link></>}
        </aside>
      </div>
    </div>
  </main>;
}
