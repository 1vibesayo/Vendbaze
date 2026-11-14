import type {
  StorefrontProduct,
  StorefrontThemeProps,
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

function getActiveSalePrice(product: StorefrontProduct) {
  if (product.sale_price === null) return null;

  const now = Date.now();
  const start = product.sale_start_date
    ? new Date(product.sale_start_date).getTime()
    : null;
  const end = product.sale_end_date
    ? new Date(product.sale_end_date).getTime()
    : null;

  if (start !== null && now < start) return null;
  if (end !== null && now > end) return null;

  return product.sale_price;
}

function ProductCard({
  product,
  currency,
}: {
  product: StorefrontProduct;
  currency: string;
}) {
  const salePrice = getActiveSalePrice(product);
  const image = product.image_urls?.[0];

  return (
    <article className="min-w-0">
      <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-[#F5F5F5]">
        {image ? (
          <img
            src={image}
            alt={product.name}
            className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-[#999999]">
            No image available
          </div>
        )}

        {salePrice !== null && (
          <span className="absolute left-3 top-3 rounded-full bg-[#F75221] px-3 py-1 text-xs font-medium text-white">
            Sale
          </span>
        )}
      </div>

      <div className="pt-4">
        <h3 className="truncate text-sm font-medium text-[#222222]">
          {product.name}
        </h3>

        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
          {salePrice !== null ? (
            <>
              <span className="font-semibold text-[#222222]">
                {formatPrice(salePrice, currency)}
              </span>
              <span className="text-[#999999] line-through">
                {formatPrice(product.price, currency)}
              </span>
            </>
          ) : (
            <span className="font-semibold text-[#222222]">
              {formatPrice(product.price, currency)}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

export default function DefaultTheme({
  data,
}: StorefrontThemeProps) {
  const { store, products, categories } = data;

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
            href="#products"
            className="shrink-0 text-sm font-medium text-[#444444] transition-colors hover:text-[#F75221]"
          >
            Shop products
          </a>
        </div>
      </header>

      <section className="mx-auto flex min-h-[360px] max-w-7xl flex-col items-center justify-center px-5 py-20 text-center sm:px-8">
        <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-[#F75221]">
          Welcome to {store.name}
        </p>

        <h1 className="max-w-3xl text-4xl font-bold tracking-tight sm:text-6xl">
          {store.tagline || store.name}
        </h1>

        {store.description && (
          <p className="mt-5 max-w-2xl text-sm leading-7 text-[#777777] sm:text-base">
            {store.description}
          </p>
        )}

        <a
          href="#products"
          className="mt-8 inline-flex h-11 items-center justify-center rounded-lg bg-[#F75221] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#E84618]"
        >
          Explore products
        </a>
      </section>

      <section
        id="products"
        className="mx-auto max-w-7xl px-5 pb-20 sm:px-8"
      >
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#F75221]">
              Our collection
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              Shop our products
            </h2>
          </div>

          <p className="text-sm text-[#777777]">
            {products.length} {products.length === 1 ? "product" : "products"}
          </p>
        </div>

        {categories.length > 0 && (
          <div className="mb-7 flex flex-wrap gap-2">
            {categories.map((category) => (
              <span
                key={category.id}
                className="rounded-full border border-[#EEEEEE] px-4 py-2 text-xs text-[#555555]"
              >
                {category.name}
              </span>
            ))}
          </div>
        )}

        {products.length > 0 ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                currency={store.currency}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-[#DDDDDD] px-6 py-20 text-center">
            <h3 className="text-base font-semibold">
              No products available yet
            </h3>
            <p className="mt-2 text-sm text-[#777777]">
              Check back later for new products.
            </p>
          </div>
        )}
      </section>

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