
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getStorefrontData } from "@/lib/storefront/data";
import { getStorefrontTheme } from "@/lib/storefront/themes/registry";
import AnalyticsTracker from "@/lib/storefront/analytics-tracker";

export const dynamic = "force-dynamic";

const ROOT_DOMAIN = "vendbaze.com";

type StorefrontPageProps = {
  params: Promise<{
    slug: string;
    path?: string[];
  }>;
};

export default async function StorefrontPage({
  params,
}: StorefrontPageProps) {
  const { slug, path } = await params;

  const requestHeaders = await headers();

  const hostname = (requestHeaders.get("host") ?? "")
    .split(":")[0]
    .toLowerCase()
    .replace(/\.$/, "");

  if (hostname !== `${slug}.${ROOT_DOMAIN}`) {
    notFound();
  }

  const data = await getStorefrontData(slug);

  if (!data) {
    notFound();
  }

  const theme = getStorefrontTheme(data.store.themeId);

  // Storefront homepage.
  if (!path || path.length === 0) {
    const HomePage = theme.HomePage;

    return (
      <>
        <AnalyticsTracker
          storeSlug={data.store.slug}
          pagePath="/"
          pageTitle={data.store.name}
        />
        <HomePage data={data} />
      </>
    );
  }

  // Product detail page.
  if (path.length === 2 && path[0] === "products") {
    const product = data.products.find(
      (item) => item.slug === path[1]
    );

    if (!product) notFound();

    const ProductPage = theme.ProductPage;

    return (
      <>
        <AnalyticsTracker
          storeSlug={data.store.slug}
          pagePath={`/products/${product.slug}`}
          pageTitle={product.name}
        />
        <ProductPage data={data} product={product} />
      </>
    );
  }

  notFound();
}
