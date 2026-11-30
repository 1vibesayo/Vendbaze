import Link from "next/link";
import type { StorefrontThemeProps, StorefrontProduct } from "../../types";
import { DEFAULT_STOREFRONT_CONFIG } from "../../config";
import type { StorefrontConfig } from "../../config";
import ContactWidget from "../default/contact-widget";

function money(value: number | string, currency: string) {
  const amount = Number(value);
  try { return new Intl.NumberFormat("en-NG", { style: "currency", currency, maximumFractionDigits: 2 }).format(amount); }
  catch { return `${currency} ${amount.toLocaleString("en-NG")}`; }
}
function ProductCard({ product, config, currency }: { product: StorefrontProduct; config: StorefrontConfig; currency: string }) {
  const ratio = config.products.imageRatio === "square" ? "aspect-square" : config.products.imageRatio === "landscape" ? "aspect-[4/3]" : "aspect-[3/4]";
  return <Link href={`/products/${product.slug}`} className="group block min-w-0">
    <div className={`${ratio} overflow-hidden bg-[#f1eee9]`}><img src={product.image_urls?.[0] || "/file.svg"} alt={product.name} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"/></div>
    <div className="pt-3">{config.products.showName && <h3 className="text-[12px] font-medium text-[#222]">{product.name}</h3>}{config.products.showPrice && <p className="mt-1 text-[12px] text-[#555]">{money(product.sale_price ?? product.price, currency)}</p>}{config.products.showDescription && product.description && <p className="mt-2 line-clamp-2 text-[12px] text-[#777]">{product.description}</p>}</div>
  </Link>;
}
export default function EditorialTheme({ data, config = DEFAULT_STOREFRONT_CONFIG }: StorefrontThemeProps) {
  const { store, products, categories } = data;
  const sorted = [...products].sort((a,b) => config.products.sort === "oldest" ? a.created_at.localeCompare(b.created_at) : config.products.sort === "price_low" ? Number(a.price)-Number(b.price) : config.products.sort === "price_high" ? Number(b.price)-Number(a.price) : b.created_at.localeCompare(a.created_at));
  const image = config.homepage.heroImage || products.find(product => product.image_urls?.[0])?.image_urls?.[0];
  const logo = config.appearance.logoUrl || store.logo_url;
  return <main className="min-h-screen bg-white text-[#222]" style={{ fontFamily: config.appearance.fontFamily }}>
    {config.homepage.announcementEnabled && <div className="px-4 py-2 text-center text-[12px]" style={{ background: config.homepage.announcementBackground, color: config.homepage.announcementColor }}>{config.homepage.announcementText}</div>}
    <header className="flex min-h-20 items-center justify-between border-b border-[#eee] px-6 py-4 md:px-12"><Link href="/" className="text-xl font-semibold tracking-tight">{logo ? <img src={logo} alt={`${store.name} logo`} className="max-h-10 max-w-36 object-contain"/> : store.name}</Link><nav className="hidden items-center gap-7 text-[12px] md:flex"><Link href="/">Home</Link><Link href="#editorial-collection">Shop</Link>{categories.slice(0,3).map(category => <a key={category.id} href={`#category-${category.id}`}>{category.name}</a>)}</nav><span className="text-[12px] uppercase tracking-[.15em]">{store.currency}</span></header>
    <section className="relative flex min-h-[520px] items-end overflow-hidden bg-[#e9e4dc] md:min-h-[650px]" style={{ backgroundColor: config.appearance.secondaryColor }}>{image && <img src={image} alt="Store collection" className="absolute inset-0 h-full w-full object-cover"/>}<div className="relative z-10 w-full bg-gradient-to-t from-black/65 to-transparent px-7 pb-12 pt-32 text-white md:px-16 md:pb-16"><p className="text-[10px] uppercase tracking-[.25em]">A collection by {store.name}</p><h1 className="mt-4 max-w-3xl text-4xl font-medium leading-tight tracking-[-.04em] md:text-6xl">{config.homepage.heroHeading || store.tagline || `Discover ${store.name}`}</h1>{(config.homepage.heroDescription || store.description) && <p className="mt-4 max-w-xl text-[12px] leading-6 text-white/85">{config.homepage.heroDescription || store.description}</p>}<a href={config.homepage.ctaUrl || "#editorial-collection"} className="mt-7 inline-flex h-11 items-center px-6 text-[12px] font-semibold text-white" style={{ backgroundColor: config.appearance.primaryColor }}>{config.homepage.ctaLabel || "Explore collection"}</a></div></section>
    <section id="editorial-collection" className="px-6 py-16 md:px-12 md:py-24"><div className="mb-9 flex items-end justify-between gap-4"><div><p className="text-[10px] uppercase tracking-[.2em] text-[#888]">Curated for you</p><h2 className="mt-3 text-3xl font-medium tracking-tight">The collection</h2></div><span className="text-[12px] text-[#888]">{sorted.length} products</span></div><div className="editorial-grid grid gap-x-5 gap-y-10" style={{ gridTemplateColumns: `repeat(${config.products.columnsMobile}, minmax(0,1fr))` }}><style>{`@media(min-width:768px){.editorial-grid{grid-template-columns:repeat(${config.products.columnsDesktop},minmax(0,1fr))!important}}`}</style>{sorted.slice(0,12).map(product => <ProductCard key={product.id} product={product} config={config} currency={store.currency}/>)}</div></section>
    <footer className="border-t border-[#eee] px-6 py-12 md:px-12"><p className="text-lg font-semibold">{store.name}</p><p className="mt-3 max-w-md text-[12px] leading-6 text-[#777]">{store.description}</p><p className="mt-8 text-[10px] text-[#999]">© {new Date().getFullYear()} {store.name}. All rights reserved. · Powered by Vendbaze</p></footer>
    {config.interaction.enabled && <ContactWidget href={store.socials?.[config.interaction.channel] || "#contact"} greeting={config.interaction.greeting} position={config.interaction.position} color={config.appearance.primaryColor}/>} 
  </main>;
}
