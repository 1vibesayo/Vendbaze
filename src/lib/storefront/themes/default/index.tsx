
import Link from "next/link";
import type {
  StorefrontProduct,
  StorefrontThemeProps,
} from "../../types";
import StorefrontCartButton from "./storefront-cart-button";
import { DEFAULT_STOREFRONT_CONFIG } from "../../config";
import type { StorefrontConfig } from "../../config";
import ContactWidget from "./contact-widget";


function getContactHref(channel: "facebook" | "instagram" | "x" | "snapchat" | "tiktok", profileUrl: string | null | undefined) {
  if (!profileUrl) return "#contact";
  const username = profileUrl.replace(/\/$/, "").split("/").filter(Boolean).pop()?.replace(/^@/, "");
  if (!username) return profileUrl;
  if (channel === "instagram") return `https://ig.me/m/${username}`;
  if (channel === "facebook") return `https://m.me/${username}`;
  if (channel === "snapchat") return `https://www.snapchat.com/add/${username}`;
  return profileUrl;
}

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

  return Number(product.sale_price) < Number(product.price)
    ? product.sale_price
    : null;
}

function ProductCard({
  product,
  currency,
  config,
  imageRatio,
}: {
  product: StorefrontProduct;
  currency: string;
  config: StorefrontConfig;
  imageRatio: string;
}) {
  const salePrice = getActiveSalePrice(product);
  const image = product.image_urls?.[0];

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group block min-w-0"
    >
      <div className={`relative ${imageRatio} overflow-hidden bg-[#F5F5F2]`}>
        {image ? (
          <img
            src={image}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-[#999999]">
            No image available
          </div>
        )}

        {salePrice !== null && (
          <span className="absolute left-3 top-3 bg-white px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#222222]">
            Sale
          </span>
        )}

        <span className="absolute bottom-3 left-3 right-3 translate-y-2 bg-white/95 px-4 py-3 text-center text-xs font-semibold text-[#222222] opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          View product
        </span>
      </div>

      <div className="pt-4">
        {config.products.showName && <h3 className="truncate text-[12px] font-medium text-[#252525] sm:text-sm">{product.name}</h3>}

        {config.products.showPrice && <div className="mt-2 flex flex-wrap items-center gap-2 text-[12px]">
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
        </div>}
        {config.products.showDescription && product.description && <p className="mt-2 line-clamp-2 text-[12px] leading-5 text-[#777]">{product.description}</p>}
      </div>
    </Link>
  );
}

export default function DefaultTheme({
  data,
  config = DEFAULT_STOREFRONT_CONFIG,
}: StorefrontThemeProps) {
  const { store, products, categories } = data;

  const heroProduct = products.find(
    (product) => product.image_urls?.some(Boolean)
  );

  const heroImage = heroProduct?.image_urls?.find(Boolean);

  const featuredProducts = [...products].sort((a, b) => {
    if (config.products.sort === "oldest") return a.created_at.localeCompare(b.created_at);
    if (config.products.sort === "price_low") return Number(a.price) - Number(b.price);
    if (config.products.sort === "price_high") return Number(b.price) - Number(a.price);
    return b.created_at.localeCompare(a.created_at);
  }).slice(0, 8);
  const logoUrl = config.appearance.logoUrl || store.logo_url;
  const heroHeading = config.homepage.heroHeading || store.tagline || `Discover something special at ${store.name}.`;
  const heroDescription = config.homepage.heroDescription || store.description || "";
  const heroImageUrl = config.homepage.heroImage || heroImage;
  const imageRatio = config.products.imageRatio === "square" ? "aspect-square" : config.products.imageRatio === "landscape" ? "aspect-[4/3]" : "aspect-[4/5]";


  return (
    <main className="min-h-screen bg-white text-[#222222]" style={{ fontFamily: config.appearance.fontFamily, "--theme-primary": config.appearance.primaryColor, "--theme-secondary": config.appearance.secondaryColor } as React.CSSProperties}>
      <style>{`@media (min-width: 768px) and (max-width: 1023px) { .vb-product-grid { grid-template-columns: repeat(2, minmax(0,1fr)) !important; } } @media (min-width: 1024px) { .vb-product-grid { grid-template-columns: repeat(${config.products.columnsDesktop}, minmax(0,1fr)) !important; } }`}</style>
      {config.homepage.announcementEnabled && <div className="flex min-h-[34px] items-center justify-center px-4 py-2 text-center" style={{ backgroundColor: config.homepage.announcementBackground, color: config.homepage.announcementColor }}><p className="text-[10px] font-medium sm:text-[12px]">{config.homepage.announcementText}</p></div>}

      {/* Store header */}
      <header className="sticky top-0 z-40 border-b border-[#EEEEEE] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between gap-6 px-5 sm:px-8 lg:px-12">
          <Link
            href="/"
            className="flex min-w-0 items-center gap-3"
          >
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={`${store.name} logo`}
                className="h-10 max-w-[150px] object-contain"
              />
            ) : (
              <span className="truncate text-xl font-semibold tracking-[-0.06em] sm:text-2xl">
                {store.name}
              </span>
            )}
          </Link>

          <nav className="hidden items-center gap-9 md:flex">
            <Link
              href="/"
              className="text-[12px] font-medium text-[#222222] transition-colors hover:text-[#888888]"
            >
              Home
            </Link>

            <Link
              href="#collection"
              className="text-[12px] font-medium text-[#666666] transition-colors hover:text-[#222222]"
            >
              Shop all
            </Link>

            {categories.slice(0, 3).map((category) => (
              <Link
                key={category.id}
                href={`#category-${category.id}`}
                className="text-[12px] font-medium text-[#666666] transition-colors hover:text-[#222222]"
              >
                {category.name}
              </Link>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-5">
            <Link
              href="#collection"
              aria-label="Browse products"
              className="flex items-center gap-2 text-[12px] font-medium text-[#333333] transition-colors hover:text-[#888888]"
            >
              <svg
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-4-4" />
              </svg>
              <span className="hidden sm:inline">Explore</span>
            </Link>

            <StorefrontCartButton
              storeId={store.id}
              currency={store.currency}
              products={products}
            />
          </div>
        </div>

        {/* Mobile navigation */}
        <div className="flex items-center gap-6 overflow-x-auto border-t border-[#F2F2F2] px-5 py-3 md:hidden">
          <Link
            href="/"
            className="shrink-0 text-[12px] font-medium text-[#222222]"
          >
            Home
          </Link>

          <Link
            href="#collection"
            className="shrink-0 text-[12px] font-medium text-[#666666]"
          >
            Shop all
          </Link>

          {categories.map((category) => (
            <Link
              key={category.id}
              href={`#category-${category.id}`}
              className="shrink-0 text-[12px] font-medium text-[#666666]"
            >
              {category.name}
            </Link>
          ))}
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-[1440px] px-5 pb-16 pt-8 sm:px-8 sm:pb-20 sm:pt-12 lg:px-12 lg:pt-14">
        <div className="grid min-h-[460px] overflow-hidden md:grid-cols-2 lg:min-h-[570px]" style={{ backgroundColor: config.appearance.secondaryColor }}>
          <div className="flex flex-col items-start justify-center px-7 py-14 sm:px-12 sm:py-16 lg:px-20">
            <div className="flex items-center gap-3">
              <span className="h-px w-7 bg-[#777777]" />
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#777777]">
                Discover {store.name}
              </p>
            </div>

            <h1 className="mt-7 max-w-[520px] text-[38px] font-medium leading-[1.08] tracking-[-0.055em] text-[#222222] sm:text-5xl lg:text-[62px]">
              {heroHeading}
            </h1>

            {heroDescription && (
              <p className="mt-6 max-w-[390px] text-[12px] leading-7 text-[#777777] sm:text-sm">
                {heroDescription}
              </p>
            )}

            <Link
              href={config.homepage.ctaUrl || "#collection"}
              className="mt-9 inline-flex h-[48px] items-center justify-center gap-5 px-7 text-[12px] font-semibold text-white transition-colors"
              style={{ backgroundColor: config.appearance.primaryColor }}
            >
              {config.homepage.ctaLabel || "Shop now"}
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12h14" />
                <path d="m13 6 6 6-6 6" />
              </svg>
            </Link>

            <p className="mt-12 text-[10px] uppercase tracking-[0.16em] text-[#999999]">
              Thoughtfully selected. Made for you.
            </p>
          </div>

          <div className="relative min-h-[300px] overflow-hidden bg-[#EAE8E2] md:min-h-full">
            {heroImageUrl ? (
              <img
                src={heroImageUrl}
                alt={heroProduct?.name || store.name}
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center px-8 text-center">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-[#888888]">
                    {store.name}
                  </p>
                  <p className="mt-3 text-3xl font-medium tracking-tight text-[#444444]">
                    Your next favourite starts here.
                  </p>
                </div>
              </div>
            )}

            {heroProduct && (
              <Link
                href={`/products/${heroProduct.slug}`}
                className="absolute bottom-5 left-5 right-5 flex items-center justify-between gap-4 bg-white/95 p-4 backdrop-blur-sm sm:bottom-7 sm:left-7 sm:right-7 sm:p-5"
              >
                <div className="min-w-0">
                  <p className="text-[9px] font-semibold uppercase tracking-[0.15em] text-[#999999]">
                    Featured product
                  </p>
                  <p className="mt-1 truncate text-sm font-medium text-[#222222]">
                    {heroProduct.name}
                  </p>
                </div>

                <span className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#EAEAEA]">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M7 17 17 7" />
                    <path d="M7 7h10v10" />
                  </svg>
                </span>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Store benefits */}
      <section className="border-y border-[#EEEEEE]">
        <div className="mx-auto grid max-w-[1440px] grid-cols-2 gap-y-5 px-5 py-7 sm:px-8 md:grid-cols-3 md:gap-8 lg:px-12">
          <div className="flex items-center justify-center gap-3">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 7h13v11H3z" />
              <path d="M16 11h3l3 3v4h-6z" />
              <circle cx="7.5" cy="18" r="1.5" />
              <circle cx="18.5" cy="18" r="1.5" />
            </svg>
            <span className="text-[10px] font-medium text-[#555555] sm:text-[12px]">
              Convenient shopping
            </span>
          </div>

          <div className="flex items-center justify-center gap-3">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
            <span className="text-[10px] font-medium text-[#555555] sm:text-[12px]">
              Shop with confidence
            </span>
          </div>

          <div className="col-span-2 flex items-center justify-center gap-3 md:col-span-1">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M20 11.5a8.5 8.5 0 0 1-12.8 7.3L3 20l1.2-4.2A8.5 8.5 0 1 1 20 11.5Z" />
              <path d="M8 11h.01M12 11h.01M16 11h.01" />
            </svg>
            <span className="text-[10px] font-medium text-[#555555] sm:text-[12px]">
              Personalised service
            </span>
          </div>
        </div>
      </section>

      {/* Featured collection */}
      <section
        id="collection"
        className="mx-auto max-w-[1440px] scroll-mt-32 px-5 pb-20 pt-16 sm:px-8 sm:pb-28 sm:pt-24 lg:px-12"
      >
        <div className="mb-9 flex flex-col justify-between gap-5 sm:mb-12 sm:flex-row sm:items-end">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#999999]">
              Curated for you
            </p>
            <h2 className="mt-3 text-3xl font-medium tracking-[-0.045em] text-[#222222] sm:text-4xl">
              Explore our collection
            </h2>
            <p className="mt-3 text-[12px] text-[#888888] sm:text-[12px]">
              Discover products selected just for you.
            </p>
          </div>

          <p className="text-[12px] text-[#888888]">
            {products.length} {products.length === 1 ? "product" : "products"}
          </p>
        </div>

        {/* Categories */}
        {categories.length > 0 && (
          <div className="mb-9 flex gap-3 overflow-x-auto border-b border-[#EEEEEE] pb-4">
            <a
              href="#collection"
              className="shrink-0 border-b border-[#222222] pb-2 text-[12px] font-semibold text-[#222222]"
            >
              All products
            </a>

            {categories.map((category) => (
              <a
                key={category.id}
                id={`category-${category.id}`}
                href={`#category-${category.id}`}
                className="shrink-0 pb-2 text-[12px] font-medium text-[#888888] transition-colors hover:text-[#222222]"
              >
                {category.name}
              </a>
            ))}
          </div>
        )}

        {featuredProducts.length > 0 ? (
          <div className="vb-product-grid grid gap-x-4 gap-y-9 sm:gap-x-6 sm:gap-y-12 lg:gap-x-7" style={{ gridTemplateColumns: `repeat(${config.products.columnsMobile}, minmax(0, 1fr))` }}>
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} currency={store.currency} config={config} imageRatio={imageRatio} />
            ))}
          </div>
        ) : (
          <div className="border border-dashed border-[#DDDDDD] px-6 py-24 text-center">
            <p className="text-base font-medium text-[#333333]">
              Nothing here just yet
            </p>
            <p className="mt-2 text-[12px] text-[#999999]">
              Check back later for new products from {store.name}.
            </p>
          </div>
        )}

        {products.length > featuredProducts.length && (
          <div className="mt-12 flex justify-center">
            <a
              href="#collection"
              className="inline-flex h-11 items-center justify-center border border-[#DDDDDD] px-8 text-[12px] font-semibold text-[#333333] transition-colors hover:border-[#222222]"
            >
              Showing {featuredProducts.length} of {products.length} products
            </a>
          </div>
        )}
      </section>

      {/* Brand statement */}
      <section className="bg-[#F5F4F0] px-5 py-16 text-center sm:py-24">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#999999]">
          A little about us
        </p>

        <h2 className="mx-auto mt-5 max-w-2xl text-3xl font-medium leading-tight tracking-[-0.045em] text-[#222222] sm:text-4xl">
          {store.tagline || `Welcome to ${store.name}.`}
        </h2>

        {store.description && (
          <p className="mx-auto mt-5 max-w-xl text-[12px] leading-7 text-[#777777] sm:text-[12px]">
            {store.description}
          </p>
        )}

        <Link
          href="#collection"
          className="mt-8 inline-flex h-11 items-center justify-center bg-[#222222] px-7 text-[12px] font-semibold text-white transition-colors hover:bg-[#444444]"
        >
          Discover the collection
        </Link>
      </section>

      {/* Footer */}
      <footer className="bg-white">
        <div className="mx-auto max-w-[1440px] px-5 py-12 sm:px-8 sm:py-16 lg:px-12">
          <div className="flex flex-col justify-between gap-10 border-b border-[#EEEEEE] pb-10 sm:flex-row sm:items-start">
            <div className="max-w-sm">
              <Link href="/" className="inline-flex items-center">
                {logoUrl ? (
                  <img
                    src={logoUrl}
                    alt={`${store.name} logo`}
                    className="h-9 max-w-[150px] object-contain"
                  />
                ) : (
                  <span className="text-xl font-semibold tracking-[-0.06em]">
                    {store.name}
                  </span>
                )}
              </Link>

              {store.description && (
                <p className="mt-4 max-w-xs text-[12px] leading-6 text-[#888888]">
                  {store.description}
                </p>
              )}
            </div>

            <div className="flex gap-16">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[#333333]">
                  Explore
                </p>
                <div className="mt-5 flex flex-col gap-3">
                  <Link
                    href="/"
                    className="text-[12px] text-[#888888] hover:text-[#222222]"
                  >
                    Home
                  </Link>
                  <Link
                    href="#collection"
                    className="text-[12px] text-[#888888] hover:text-[#222222]"
                  >
                    Shop all
                  </Link>
                </div>
              </div>

              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[#333333]">
                  Collections
                </p>
                <div className="mt-5 flex flex-col gap-3">
                  {categories.slice(0, 4).map((category) => (
                    <a
                      key={category.id}
                      href={`#category-${category.id}`}
                      className="text-[12px] text-[#888888] hover:text-[#222222]"
                    >
                      {category.name}
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center justify-between gap-3 pt-7 sm:flex-row">
            <p className="text-[10px] text-[#999999]">
              © {new Date().getFullYear()} {store.name}. All rights reserved.
            </p>

            <p className="text-[10px] text-[#999999]">
              Powered by Vendbaze
            </p>
          </div>
        </div>
      </footer>
      {config.interaction.enabled && <ContactWidget href={getContactHref(config.interaction.channel, store.socials?.[config.interaction.channel])} greeting={config.interaction.greeting} position={config.interaction.position} color={config.appearance.primaryColor} />}
    </main>
  );
}
