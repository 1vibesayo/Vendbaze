
"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  ChevronDown,
  LoaderCircle,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { updateManualOrder } from "./actions";

type Variant = {
  id: string;
  product_id: string;
  name: string;
  sku: string | null;
  price: number;
  sale_price: number | null;
  stock_quantity: number | null;
  track_inventory: boolean;
  options: Record<string, unknown>;
};

type Product = {
  id: string;
  name: string;
  product_type: string;
  price: number;
  sale_price: number | null;
  sale_start_date: string | null;
  sale_end_date: string | null;
  sku: string | null;
  stock_quantity: number | null;
  track_inventory: boolean;
  allow_backorders: boolean;
  image_urls: string[] | null;
  status: string;
  minimum_order: number;
  maximum_order: number | null;
  variants: Variant[];
};

type Order = {
  id: string;
  order_number: string;
  customer_name: string;
  customer_email: string | null;
  customer_phone: string | null;
  payment_status: string;
  payment_method: string | null;
  delivery_method: string | null;
  delivery_address: string | null;
  delivery_city: string | null;
  delivery_state: string | null;
  delivery_postal_code: string | null;
  delivery_country: string | null;
  delivery_fee: number;
  discount_amount: number;
  customer_note: string | null;
  merchant_note: string | null;
  items: {
    product_id: string;
    variant_id: string | null;
    quantity: number;
  }[];
};

type CartItem = {
  product_id: string;
  variant_id: string | null;
  quantity: number;
};

type Props = {
  order: Order;
  products: Product[];
  currency: string;
};

const inputClass =
  "h-9 w-full rounded-lg border border-[#E7E5E4] bg-white px-3 text-[13px] text-[#292524] outline-none transition placeholder:text-[#A8A29E] focus:border-[#F75221]";

const labelClass =
  "mb-1.5 block text-[12px] font-semibold text-[#57534E]";

const panelClass =
  "rounded-xl border border-[#EAE8E6] bg-white p-5";

function formatMoney(value: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${currency} ${value.toLocaleString()}`;
  }
}

function getUnitPrice(product: Product, variant?: Variant) {
  if (variant) return variant.sale_price ?? variant.price;

  const now = Date.now();

  const starts = product.sale_start_date
    ? new Date(product.sale_start_date).getTime()
    : null;

  const ends = product.sale_end_date
    ? new Date(product.sale_end_date).getTime()
    : null;

  const active =
    product.sale_price !== null &&
    (starts === null || starts <= now) &&
    (ends === null || ends >= now);

  return active ? product.sale_price! : product.price;
}

function Dropdown({
  value,
  options,
  onChange,
  placeholder = "Select an option",
}: {
  value: string;
  options: { label: string; value: string }[];
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);

  const selected = options.find(
    (option) => option.value === value
  );

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className={`flex h-9 w-full items-center justify-between rounded-lg border bg-white px-4 text-left text-[13px] outline-none transition ${
          open
            ? "border-[#F75221]"
            : "border-[#E7E5E4] hover:border-[#CFCAC5]"
        }`}
      >
        <span className={selected ? "text-[#292524]" : "text-[#A8A29E]"}>
          {selected?.label || placeholder}
        </span>

        <ChevronDown
          size={15}
          className={`text-[#78716C] transition ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <>
          <button
            type="button"
            aria-label="Close dropdown"
            className="fixed inset-0 z-10 cursor-default"
            onClick={() => setOpen(false)}
          />

          <div className="absolute left-0 right-0 top-[calc(100%+5px)] z-20 max-h-56 overflow-y-auto rounded-lg border border-[#E7E5E4] bg-white p-1 shadow-[0_8px_24px_rgba(0,0,0,0.10)]">
            {options.map((option) => (
              <button
                type="button"
                key={option.value}
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-md px-3 py-2.5 text-left text-[13px] transition hover:bg-[#FFF4F0] ${
                  value === option.value
                    ? "font-semibold text-[#F75221]"
                    : "text-[#44403C]"
                }`}
              >
                {option.label}

                {value === option.value && (
                  <Check size={14} className="text-[#F75221]" />
                )}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function EditOrderForm({
  order,
  products,
  currency,
}: Props) {
  const router = useRouter();

  const [isPending, startTransition] = useTransition();

  const [search, setSearch] = useState("");
  const [showProductResults, setShowProductResults] = useState(false);

  const [items, setItems] = useState<CartItem[]>(order.items);

  const [customerName, setCustomerName] = useState(
    order.customer_name || ""
  );

  const [customerEmail, setCustomerEmail] = useState(
    order.customer_email || ""
  );

  const [customerPhone, setCustomerPhone] = useState(
    order.customer_phone || ""
  );

  const [deliveryMethod, setDeliveryMethod] = useState(
    order.delivery_method || ""
  );

  const [deliveryAddress, setDeliveryAddress] = useState(
    order.delivery_address || ""
  );

  const [deliveryCity, setDeliveryCity] = useState(
    order.delivery_city || ""
  );

  const [deliveryState, setDeliveryState] = useState(
    order.delivery_state || ""
  );

  const [deliveryPostalCode, setDeliveryPostalCode] = useState(
    order.delivery_postal_code || ""
  );

  const [deliveryCountry, setDeliveryCountry] = useState(
    order.delivery_country || "Nigeria"
  );

  const [deliveryFee, setDeliveryFee] = useState(
    String(order.delivery_fee || 0)
  );

  const [discount, setDiscount] = useState(
    String(order.discount_amount || 0)
  );

  const [paymentStatus, setPaymentStatus] = useState(
    order.payment_status === "paid" ? "paid" : "pending"
  );

  const [paymentMethod, setPaymentMethod] = useState(
    order.payment_method || ""
  );

  const [customerNote, setCustomerNote] = useState(
    order.customer_note || ""
  );

  const [merchantNote, setMerchantNote] = useState(
    order.merchant_note || ""
  );

  const [error, setError] = useState("");

  const availableProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return products.filter((product) => {
      if (!query) return true;

      return (
        product.name.toLowerCase().includes(query) ||
        (product.sku || "").toLowerCase().includes(query)
      );
    });
  }, [products, search]);

  const cart = useMemo(
    () =>
      items.map((item) => {
        const product = products.find(
          (entry) => entry.id === item.product_id
        );

        const variant =
          product && item.variant_id
            ? product.variants.find(
                (entry) => entry.id === item.variant_id
              )
            : undefined;

        const unitPrice = product
          ? getUnitPrice(product, variant)
          : 0;

        return {
          ...item,
          product,
          variant,
          unitPrice,
          lineTotal: unitPrice * item.quantity,
        };
      }),
    [items, products]
  );

  // Check whether at least one physical product exists in the cart.
  // Digital-only orders do not require delivery information.
  const hasPhysicalProducts = cart.some(
    (item) =>
      item.product &&
      item.product.product_type !== "digital"
  );

  const subtotal = cart.reduce(
    (sum, item) => sum + item.lineTotal,
    0
  );

  const fee = Math.max(0, Number(deliveryFee) || 0);

  const discountValue = Math.max(
    0,
    Number(discount) || 0
  );

  const total = Math.max(
    0,
    subtotal + (hasPhysicalProducts ? fee : 0) - discountValue
  );

  function addProduct(product: Product) {
    setError("");

    setItems((current) => {
      const existing = current.find(
        (item) =>
          item.product_id === product.id &&
          item.variant_id === null &&
          product.variants.length === 0
      );

      if (existing) {
        return current.map((item) =>
          item === existing
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [
        ...current,
        {
          product_id: product.id,
          variant_id: null,
          quantity: 1,
        },
      ];
    });

    setSearch("");
    setShowProductResults(false);
  }

  function updateQuantity(index: number, quantity: number) {
    if (!Number.isFinite(quantity) || quantity < 1) return;

    setItems((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index
          ? { ...item, quantity }
          : item
      )
    );
  }

  function updateVariant(index: number, variantId: string) {
    setItems((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index
          ? {
              ...item,
              variant_id: variantId || null,
            }
          : item
      )
    );
  }

  function removeItem(index: number) {
    setItems((current) =>
      current.filter((_, itemIndex) => itemIndex !== index)
    );
  }

  function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setError("");

    if (!customerName.trim()) {
      setError("Enter the customer's name.");
      return;
    }

    if (!items.length) {
      setError("Add at least one product to this order.");
      return;
    }

    const missingProduct = cart.find(
      (item) => !item.product
    );

    if (missingProduct) {
      setError(
        "One or more products in this order are no longer available."
      );
      return;
    }

    const missingVariant = cart.find(
      (item) =>
        item.product!.variants.length > 0 &&
        !item.variant_id
    );

    if (missingVariant) {
      setError(
        `Choose a variant for ${missingVariant.product!.name}.`
      );
      return;
    }

    const invalidQuantity = cart.find(
      (item) =>
        item.quantity < item.product!.minimum_order ||
        (item.product!.maximum_order !== null &&
          item.quantity > item.product!.maximum_order)
    );

    if (invalidQuantity) {
      setError(
        `Check the order quantity for ${invalidQuantity.product!.name}.`
      );
      return;
    }

    if (discountValue > subtotal + (hasPhysicalProducts ? fee : 0)) {
      setError("Discount cannot exceed the order amount.");
      return;
    }

    startTransition(async () => {
      try {
        const result = await updateManualOrder(order.id, {
          items: items.map((item) => ({
            product_id: item.product_id,
            variant_id: item.variant_id,
            quantity: item.quantity,
          })),

          customer_name: customerName.trim(),
          customer_email: customerEmail.trim(),
          customer_phone: customerPhone.trim(),

          // Do not retain delivery information for digital-only orders.
          delivery_method: hasPhysicalProducts ? deliveryMethod : "",
          delivery_address: hasPhysicalProducts ? deliveryAddress.trim() : "",
          delivery_city: hasPhysicalProducts ? deliveryCity.trim() : "",
          delivery_state: hasPhysicalProducts ? deliveryState.trim() : "",
          delivery_postal_code: hasPhysicalProducts
            ? deliveryPostalCode.trim()
            : "",
          delivery_country: hasPhysicalProducts
            ? deliveryCountry.trim()
            : "",
          delivery_fee: hasPhysicalProducts ? fee : 0,

          discount_amount: discountValue,
          payment_status: paymentStatus as "pending" | "paid",
          payment_method: paymentMethod,
          customer_note: customerNote,
          merchant_note: merchantNote,
        });

        if (!result.success) {
          setError(result.error || "Unable to update this order.");
          return;
        }

        router.push("/dashboard/orders");
        router.refresh();
      } catch (submitError) {
        console.error("Order update error:", submitError);
        setError("Something went wrong. Please try again.");
      }
    });
  }

  const paymentOptions = [
    { label: "Unpaid", value: "pending" },
    { label: "Paid", value: "paid" },
  ];

  const deliveryOptions = [
    { label: "Pickup", value: "pickup" },
    { label: "Manual delivery", value: "manual" },
    { label: "Automatic delivery", value: "automatic" },
  ];

  const paymentMethodOptions = [
    { label: "Cash", value: "cash" },
    { label: "Bank transfer", value: "bank_transfer" },
    { label: "Pay on delivery", value: "pay_on_delivery" },
    { label: "Other", value: "other" },
  ];

  return (
    <div className="mx-auto w-full max-w-[1100px] pb-12">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-[-0.6px] text-[#292524]">
            Edit order #{order.order_number}
          </h1>

          <p className="mt-1 text-[13px] text-[#78716C]">
            Update the products, customer details and payment information.
          </p>
        </div>

        <button
          type="button"
          onClick={() => router.push("/dashboard/orders")}
          className="inline-flex h-9 items-center rounded-lg border border-[#E7E5E4] px-4 text-[13px] font-semibold text-[#57534E] transition hover:bg-[#F7F6F5]"
        >
          Cancel
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_330px]">
          <div className="space-y-5">
            <section className={panelClass}>
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-[14px] font-bold text-[#292524]">
                    Products
                  </h2>

                  <p className="mt-1 text-[12px] text-[#78716C]">
                    Change products, variants and quantities.
                  </p>
                </div>

                <span className="rounded-full bg-[#FFF1EC] px-2.5 py-1 text-[11px] font-semibold text-[#F75221]">
                  {items.length} {items.length === 1 ? "line" : "lines"}
                </span>
              </div>

              <div className="relative mb-4">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#A8A29E]"
                />

                <input
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setShowProductResults(true);
                  }}
                  onFocus={() => setShowProductResults(true)}
                  placeholder="Search products by name or SKU"
                  className={`${inputClass} pl-9`}
                />

                {showProductResults && (
                  <>
                    <button
                      type="button"
                      aria-label="Close product search"
                      className="fixed inset-0 z-10 cursor-default"
                      onClick={() => setShowProductResults(false)}
                    />

                    <div className="absolute left-0 right-0 top-[calc(100%+5px)] z-20 max-h-64 overflow-y-auto rounded-xl border border-[#E7E5E4] bg-white p-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.10)]">
                      {availableProducts.length ? (
                        availableProducts.map((product) => (
                          <button
                            type="button"
                            key={product.id}
                            onClick={() => addProduct(product)}
                            className="flex w-full items-center gap-3 rounded-lg p-2 text-left transition hover:bg-[#FAF9F8]"
                          >
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-[#F5F5F4]">
                              <span className="text-[11px] font-semibold text-[#A8A29E]">
                                {product.name.slice(0, 1).toUpperCase()}
                              </span>
                            </div>

                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[13px] font-semibold text-[#292524]">
                                {product.name}
                              </p>

                              <p className="mt-0.5 text-[11px] text-[#78716C]">
                                {product.sku
                                  ? `SKU: ${product.sku} · `
                                  : ""}
                                {formatMoney(
                                  getUnitPrice(product),
                                  currency
                                )}
                              </p>
                            </div>

                            <Plus
                              size={16}
                              className="text-[#F75221]"
                            />
                          </button>
                        ))
                      ) : (
                        <p className="px-3 py-5 text-center text-[12px] text-[#78716C]">
                          No matching products found.
                        </p>
                      )}
                    </div>
                  </>
                )}
              </div>

              {cart.length ? (
                <div className="divide-y divide-[#F0EEEC]">
                  {cart.map((item, index) => (
                    <div
                      key={`${item.product_id}-${index}`}
                      className="flex flex-wrap items-start gap-3 py-4 first:pt-1 last:pb-1"
                    >
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[#F5F5F4] text-[14px] font-semibold text-[#A8A29E]">
                        {item.product?.name.slice(0, 1).toUpperCase() || "?"}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-semibold text-[#292524]">
                          {item.product?.name || "Unavailable product"}
                        </p>

                        <p className="mt-0.5 text-[12px] text-[#78716C]">
                          {formatMoney(item.unitPrice, currency)} each
                        </p>

                        {item.product?.product_type === "digital" && (
                          <p className="mt-1 text-[11px] text-[#78716C]">
                            Digital product
                          </p>
                        )}

                        {item.product?.variants.length ? (
                          <div className="mt-2 max-w-[240px]">
                            <Dropdown
                              value={item.variant_id || ""}
                              placeholder="Choose variant"
                              options={item.product.variants.map(
                                (variant) => ({
                                  label: variant.name,
                                  value: variant.id,
                                })
                              )}
                              onChange={(value) =>
                                updateVariant(index, value)
                              }
                            />
                          </div>
                        ) : null}
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={1}
                          value={item.quantity}
                          onChange={(event) =>
                            updateQuantity(
                              index,
                              Number(event.target.value)
                            )
                          }
                          className="h-9 w-16 rounded-lg border border-[#E7E5E4] text-center text-[12px] font-semibold outline-none focus:border-[#F75221]"
                        />

                        <button
                          type="button"
                          onClick={() => removeItem(index)}
                          aria-label="Remove product"
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-[#A8A29E] transition hover:bg-[#FFF0EF] hover:text-[#D94343]"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>

                      <div className="w-full text-right text-[13px] font-semibold text-[#292524] sm:w-24">
                        {formatMoney(item.lineTotal, currency)}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-[#DDD8D3] py-10 text-center">
                  <p className="text-[13px] font-semibold text-[#57534E]">
                    No products added
                  </p>

                  <p className="mt-1 text-[12px] text-[#A8A29E]">
                    Search above to add products to this order.
                  </p>
                </div>
              )}
            </section>

            <section className={panelClass}>
              <h2 className="text-[14px] font-bold text-[#292524]">
                Customer details
              </h2>

              <p className="mb-4 mt-1 text-[12px] text-[#78716C]">
                Update the customer's contact information.
              </p>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className={labelClass}>
                    Customer name <span className="text-[#F75221]">*</span>
                  </label>

                  <input
                    required
                    value={customerName}
                    onChange={(event) =>
                      setCustomerName(event.target.value)
                    }
                    className={inputClass}
                    placeholder="Enter customer name"
                  />
                </div>

                <div>
                  <label className={labelClass}>Email address</label>

                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(event) =>
                      setCustomerEmail(event.target.value)
                    }
                    className={inputClass}
                    placeholder="customer@example.com"
                  />
                </div>

                <div>
                  <label className={labelClass}>Phone number</label>

                  <input
                    value={customerPhone}
                    onChange={(event) =>
                      setCustomerPhone(event.target.value)
                    }
                    className={inputClass}
                    placeholder="+234 800 000 0000"
                  />
                </div>
              </div>
            </section>

            {hasPhysicalProducts && (
              <section className={panelClass}>
                <h2 className="text-[14px] font-bold text-[#292524]">
                  Delivery details
                </h2>

                <p className="mb-4 mt-1 text-[12px] text-[#78716C]">
                  Update the delivery method and destination.
                </p>

                <div className="space-y-4">
                  <div>
                    <label className={labelClass}>
                      Delivery method
                    </label>

                    <Dropdown
                      value={deliveryMethod}
                      options={deliveryOptions}
                      placeholder="Select delivery method"
                      onChange={setDeliveryMethod}
                    />
                  </div>

                  {deliveryMethod !== "pickup" && (
                    <>
                      <div>
                        <label className={labelClass}>
                          Delivery address
                        </label>

                        <input
                          value={deliveryAddress}
                          onChange={(event) =>
                            setDeliveryAddress(event.target.value)
                          }
                          className={inputClass}
                          placeholder="Street address, house number, etc."
                        />
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label className={labelClass}>City</label>

                          <input
                            value={deliveryCity}
                            onChange={(event) =>
                              setDeliveryCity(event.target.value)
                            }
                            className={inputClass}
                            placeholder="City"
                          />
                        </div>

                        <div>
                          <label className={labelClass}>State</label>

                          <input
                            value={deliveryState}
                            onChange={(event) =>
                              setDeliveryState(event.target.value)
                            }
                            className={inputClass}
                            placeholder="State"
                          />
                        </div>

                        <div>
                          <label className={labelClass}>Postal code</label>

                          <input
                            value={deliveryPostalCode}
                            onChange={(event) =>
                              setDeliveryPostalCode(event.target.value)
                            }
                            className={inputClass}
                            placeholder="Postal code"
                          />
                        </div>

                        <div>
                          <label className={labelClass}>Country</label>

                          <input
                            value={deliveryCountry}
                            onChange={(event) =>
                              setDeliveryCountry(event.target.value)
                            }
                            className={inputClass}
                            placeholder="Country"
                          />
                        </div>
                      </div>
                    </>
                  )}

                  <div>
                    <label className={labelClass}>Delivery fee</label>

                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[12px] text-[#78716C]">
                        {currency}
                      </span>

                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={deliveryFee}
                        onChange={(event) =>
                          setDeliveryFee(event.target.value)
                        }
                        className={`${inputClass} pl-14`}
                      />
                    </div>
                  </div>
                </div>
              </section>
            )}

            <section className={panelClass}>
              <h2 className="text-[14px] font-bold text-[#292524]">
                Payment and notes
              </h2>

              <p className="mb-4 mt-1 text-[12px] text-[#78716C]">
                Update payment information and order notes.
              </p>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Payment status</label>

                  <Dropdown
                    value={paymentStatus}
                    options={paymentOptions}
                    onChange={setPaymentStatus}
                  />
                </div>

                <div>
                  <label className={labelClass}>Payment method</label>

                  <Dropdown
                    value={paymentMethod}
                    options={paymentMethodOptions}
                    placeholder="Select payment method"
                    onChange={setPaymentMethod}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className={labelClass}>Customer note</label>

                  <textarea
                    rows={3}
                    value={customerNote}
                    onChange={(event) =>
                      setCustomerNote(event.target.value)
                    }
                    placeholder="Instructions or notes from the customer"
                    className="w-full resize-y rounded-lg border border-[#E7E5E4] bg-white px-3 py-2.5 text-[13px] text-[#292524] outline-none transition placeholder:text-[#A8A29E] focus:border-[#F75221]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className={labelClass}>Internal note</label>

                  <textarea
                    rows={3}
                    value={merchantNote}
                    onChange={(event) =>
                      setMerchantNote(event.target.value)
                    }
                    placeholder="Notes visible only to your store"
                    className="w-full resize-y rounded-lg border border-[#E7E5E4] bg-white px-3 py-2.5 text-[13px] text-[#292524] outline-none transition placeholder:text-[#A8A29E] focus:border-[#F75221]"
                  />
                </div>
              </div>
            </section>
          </div>

          <aside className="space-y-5 lg:sticky lg:top-5">
            <section className={panelClass}>
              <h2 className="text-[14px] font-bold text-[#292524]">
                Order summary
              </h2>

              <div className="mt-5 space-y-3 text-[13px]">
                <div className="flex items-center justify-between text-[#78716C]">
                  <span>Subtotal ({items.length} lines)</span>

                  <span className="font-medium text-[#44403C]">
                    {formatMoney(subtotal, currency)}
                  </span>
                </div>

                {hasPhysicalProducts && (
                  <div className="flex items-center justify-between text-[#78716C]">
                    <span>Delivery fee</span>

                    <span className="font-medium text-[#44403C]">
                      {formatMoney(fee, currency)}
                    </span>
                  </div>
                )}

                <div>
                  <label className={labelClass}>Discount</label>

                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[12px] text-[#78716C]">
                      {currency}
                    </span>

                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={discount}
                      onChange={(event) =>
                        setDiscount(event.target.value)
                      }
                      className={`${inputClass} pl-14`}
                    />
                  </div>
                </div>

                <div className="border-t border-[#F0EEEC] pt-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-bold text-[#292524]">
                      Total
                    </span>

                    <span className="text-[18px] font-bold tracking-[-0.4px] text-[#292524]">
                      {formatMoney(total, currency)}
                    </span>
                  </div>
                </div>
              </div>
            </section>

            <section className={panelClass}>
              <h3 className="text-[13px] font-bold text-[#292524]">
                Payment overview
              </h3>

              <div className="mt-3 flex items-center justify-between">
                <span className="text-[12px] text-[#78716C]">
                  Amount paid
                </span>

                <span className="text-[13px] font-semibold text-[#292524]">
                  {formatMoney(
                    paymentStatus === "paid" ? total : 0,
                    currency
                  )}
                </span>
              </div>

              <div className="mt-2 flex items-center justify-between">
                <span className="text-[12px] text-[#78716C]">
                  Payment status
                </span>

                <span
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                    paymentStatus === "paid"
                      ? "bg-[#E8F8EF] text-[#218653]"
                      : "bg-[#FFF5E7] text-[#A66A13]"
                  }`}
                >
                  {paymentStatus === "paid" ? "Paid" : "Unpaid"}
                </span>
              </div>
            </section>

            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-[#F4CACA] bg-[#FFF1F1] p-3 text-[12px] leading-5 text-[#A52C2C]">
                <X size={15} className="mt-0.5 shrink-0" />
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isPending || !items.length}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#F75221] px-5 text-[13px] font-semibold text-white transition hover:bg-[#E84618] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isPending ? (
                <>
                  <LoaderCircle size={15} className="animate-spin" />
                  Saving changes...
                </>
              ) : (
                <>
                  <Check size={15} />
                  Save changes
                </>
              )}
            </button>

            <p className="text-center text-[11px] leading-5 text-[#A8A29E]">
              Inventory will be adjusted when your changes are saved.
            </p>
          </aside>
        </div>
      </form>
    </div>
  );
}
