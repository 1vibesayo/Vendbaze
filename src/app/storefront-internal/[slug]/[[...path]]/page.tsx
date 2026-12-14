import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getStorefrontData } from "../../../../lib/storefront/data";
import { getStorefrontTheme } from "../../../../lib/storefront/themes/registry";
import StorefrontCheckoutPage from "../../../../lib/storefront/themes/default/checkout-page";

type PublicStorefrontPageProps = {
  params: Promise<{
    slug: string;
    path?: string[];
  }>;
};

async function loadStorefront(slug: string) {
  return getStorefrontData(slug);
}

export async function generateMetadata({
  params,
}: PublicStorefrontPageProps): Promise<Metadata> {
  const { slug, path = [] } = await params;
  const data = await loadStorefront(slug);

  if (!data) {
    return {
      title: "Store not found",
    };
  }

  const product =
    path[0] === "products" && path[1]
      ? data.products.find((item) => item.slug === path[1])
      : null;

  const title = product
    ? `${product.name} | ${data.store.name}`
    : data.store.name;

  const description = product?.description || data.store.description || data.store.tagline || `Shop ${data.store.name}.`;

  // Prefer the logo saved in the published storefront appearance settings.
  const logoUrl = data.config?.appearance.logoUrl || data.store.logo_url || undefined;

  return {
    title,
    description,
    icons: logoUrl
      ? {
          icon: logoUrl,
          shortcut: logoUrl,
          apple: logoUrl,
        }
      : undefined,
    openGraph: {
      title,
      description,
      type: "website",
      images: logoUrl ? [{ url: logoUrl }] : undefined,
    },
  };
}

export const dynamic = "force-dynamic";

export default async function PublicStorefrontPage({
  params,
}: PublicStorefrontPageProps) {
  const { slug, path = [] } = await params;
  const data = await loadStorefront(slug);

  if (!data) {
    notFound();
  }

  const theme = getStorefrontTheme(data.store.themeId);

  // Public storefront homepage: /{store-slug}
  if (path.length === 0) {
    return (
      <theme.HomePage
        data={data}
        config={data.config}
      />
    );
  }

  // Customer checkout: /{store-slug}/checkout
  if (path.length === 1 && path[0] === "checkout") {
    return <StorefrontCheckoutPage data={data} />;
  }

  // Public product detail page: /{store-slug}/products/{product-slug}
  if (path[0] === "products" && path[1] && path.length === 2) {
    const product = data.products.find((item) => item.slug === path[1]);

    if (!product) {
      notFound();
    }

    return <theme.ProductPage data={data} product={product} />;
  }

  notFound();
}
