"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Check,
  ChevronDown,
  CreditCard,
  Layers3,
  Mail,
  MousePointer2,
  Package,
  ScanLine,
  ShoppingBag,
  Smartphone,
  Store,
  Tag,
  X,
  Zap,
} from "lucide-react";

type BillingPeriod = "monthly" | "quarterly" | "biannual" | "annual";

const billingPeriods: {
  id: BillingPeriod;
  label: string;
  discount?: string;
}[] = [
  { id: "monthly", label: "Monthly" },
  { id: "quarterly", label: "Quarterly", discount: "Save 8%" },
  { id: "biannual", label: "Every 6 months", discount: "Save 12%" },
  { id: "annual", label: "Annually", discount: "Save 20%" },
];

const plans = [
  {
    name: "Free",
    description: "A simple way to bring your business online.",
    prices: { monthly: "0", quarterly: "0", biannual: "0", annual: "0" },
    features: [
      "1 online store",
      "Up to 10 products",
      "1 store theme",
      "WhatsApp checkout",
      "Product management",
      "Order management",
    ],
    unavailable: [
      "Custom domain",
      "Analytics",
      "Facebook Pixel",
      "Product video uploads",
      "VendTag",
      "Email marketing",
    ],
    cta: "Start for free",
    featured: false,
  },
  {
    name: "Starter",
    description: "Everything you need to run a growing online store.",
    prices: {
      monthly: "8,500",
      quarterly: "23,460",
      biannual: "44,880",
      annual: "81,600",
    },
    features: [
      "1 online store",
      "Up to 100 products",
      "3 customisable themes",
      "WhatsApp checkout",
      "Custom domain",
      "Basic analytics",
      "Facebook Pixel",
      "Product and order management",
    ],
    unavailable: [
      "Product video uploads",
      "VendTag",
      "Email marketing",
    ],
    cta: "Choose Starter",
    featured: false,
  },
  {
    name: "Growth",
    description: "More capacity and tools for your next stage.",
    prices: {
      monthly: "20,000",
      quarterly: "55,200",
      biannual: "105,600",
      annual: "192,000",
    },
    features: [
      "Up to 3 online stores",
      "Unlimited products",
      "All available themes",
      "WhatsApp checkout",
      "Custom domains",
      "Advanced analytics",
      "Facebook Pixel",
      "Product video uploads",
      "VendTag NFC",
      "Email marketing",
    ],
    unavailable: [],
    cta: "Choose Growth",
    featured: true,
  },
];

const faqs = [
  {
    question: "What is Vendbaze?",
    answer:
      "Vendbaze is an online commerce platform that helps businesses create their own storefronts, manage products and orders, and grow their online presence from one place.",
  },
  {
    question: "Can I start selling for free?",
    answer:
      "Yes. Vendbaze has a permanent Free plan. Create one store, add up to 10 products, use one theme and receive orders through WhatsApp checkout. There is no free-trial countdown.",
  },
  {
    question: "Do I need technical skills?",
    answer:
      "No. You can create your storefront, add products, customise your store and manage orders without building a website from scratch.",
  },
  {
    question: "Can I sell physical and digital products?",
    answer:
      "Yes. Physical products support details such as variants, SKUs and inventory. Digital products support downloadable files including PDFs, ZIPs, EPUBs, audio and video.",
  },
  {
    question: "Can I use my own domain?",
    answer:
      "Custom domain support is available on Starter and Growth. Free stores use a Vendbaze storefront address.",
  },
  {
    question: "How do customers place orders?",
    answer:
      "Customers can browse your storefront and place orders through the checkout experience available to your store. WhatsApp checkout is available across all plans.",
  },
  {
    question: "Does Vendbaze support online payments?",
    answer:
      "Vendbaze integrates Paystack for supported customer payment experiences. Available payment options depend on the merchant's checkout configuration.",
  },
  {
    question: "Can I manage multiple stores?",
    answer:
      "Free and Starter support one store per merchant account. Growth supports up to three stores.",
  },
  {
    question: "What is VendTag?",
    answer:
      "VendTag is Vendbaze's NFC feature. Configure your tag to open a destination of your choice, such as your storefront, a product page or WhatsApp, when a customer taps it with a compatible phone.",
  },
  {
    question: "What happens if my subscription expires?",
    answer:
      "A paid storefront may become unpublished according to the platform's subscription policy. Your store data is preserved.",
  },
];

const capabilities = [
  {
    icon: Store,
    eyebrow: "YOUR ONLINE HOME",
    title: "A storefront that feels like your brand.",
    text: "Create a dedicated space for your business. Showcase products, customise the experience and give customers one link to remember.",
  },
  {
    icon: Package,
    eyebrow: "YOUR CATALOGUE",
    title: "Everything you sell, organised.",
    text: "Add physical and digital products, manage variants, organise inventory and keep product information together.",
  },
  {
    icon: ShoppingBag,
    eyebrow: "YOUR DAILY WORKFLOW",
    title: "Orders without the back-and-forth.",
    text: "Bring incoming orders into one place, follow their progress and spend less time searching through conversations.",
  },
];

const growthTools = [
  {
    icon: BarChart3,
    title: "Understand your performance",
    text: "See how your store is performing with analytics available on eligible plans.",
  },
  {
    icon: Tag,
    title: "Give customers a reason to return",
    text: "Create product-specific and storewide discounts for your campaigns.",
  },
  {
    icon: MousePointer2,
    title: "Connect your marketing",
    text: "Use Facebook Pixel on eligible plans to connect your store to advertising workflows.",
  },
  {
    icon: Mail,
    title: "Keep the conversation going",
    text: "Access email marketing tools on Growth to support customer engagement.",
  },
];

function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <div className="mb-5 inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#E94F20]">
      <span className="h-1.5 w-1.5 rounded-full bg-[#F75221]" />
      {children}
    </div>
  );
}

function PrimaryButton({
  href,
  children,
  className = "",
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={`inline-flex h-9 w-fit items-center justify-center gap-2 rounded-[7px] bg-[#F75221] px-5 text-[13px] font-semibold text-white transition hover:bg-[#DF4619] ${className}`}
    >
      {children}
      <ArrowUpRight size={15} />
    </Link>
  );
}

function DashboardMockup() {
  return (
    <div className="overflow-hidden rounded-[15px] border border-[#E9E6E2] bg-white shadow-[0_25px_70px_rgba(0,0,0,0.08)]">
      <div className="flex min-h-[350px]">
        <aside className="hidden w-[145px] shrink-0 border-r border-[#F0EEEB] bg-[#FCFBFA] p-4 sm:block">
          <div className="mb-8 flex items-center gap-2">
            <div className="h-5 w-5 rounded-md bg-[#F75221]" />
            <span className="text-[10px] font-bold text-[#252525]">vendbaze</span>
          </div>
          {["Overview", "Orders", "Products", "Customers", "Analytics", "Settings"].map(
            (item, index) => (
              <div
                key={item}
                className={`mb-2 rounded-md px-2 py-2 text-[9px] ${
                  index === 0
                    ? "bg-[#FFF0E9] font-semibold text-[#E94F20]"
                    : "text-[#85817D]"
                }`}
              >
                {item}
              </div>
            )
          )}
        </aside>
        <div className="min-w-0 flex-1 p-4 sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[9px] text-[#999]">MONDAY, 12 NOVEMBER</p>
              <h3 className="mt-1 text-[17px] font-bold tracking-tight text-[#252525] sm:text-[21px]">
                Good morning 👋
              </h3>
            </div>
            <div className="rounded-md border border-[#EAE7E4] px-3 py-2 text-[9px] text-[#666]">
              Last 30 days⌄
            </div>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {[
              ["Total sales", "₦845,200", "+12.8%"],
              ["Orders", "128", "+8.2%"],
              ["Products", "46", "In your store"],
            ].map(([label, value, change]) => (
              <div key={label} className="rounded-lg border border-[#EEECE9] p-3">
                <p className="text-[9px] text-[#888]">{label}</p>
                <p className="mt-2 text-[17px] font-bold tracking-tight text-[#252525] sm:text-[21px]">
                  {value}
                </p>
                <p className="mt-1 text-[8px] font-medium text-[#269653]">{change}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-lg border border-[#EEECE9] p-3 sm:p-4">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-bold text-[#333]">Sales overview</p>
              <span className="text-[8px] text-[#999]">This month</span>
            </div>
            <div className="mt-5 flex h-[105px] items-end gap-2 border-b border-[#F0EEEB] px-1">
              {[32, 48, 39, 66, 54, 76, 58, 88, 68, 95, 73, 100, 80, 92].map(
                (height, index) => (
                  <div
                    key={index}
                    className="flex-1 rounded-t-[3px] bg-[#F8A184]"
                    style={{ height: `${height}%` }}
                  />
                )
              )}
            </div>
            <div className="mt-2 flex justify-between text-[8px] text-[#AAA]">
              <span>1 Nov</span>
              <span>7 Nov</span>
              <span>14 Nov</span>
              <span>Today</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  const [billing, setBilling] = useState<BillingPeriod>("monthly");
  return (
    <main className="overflow-hidden bg-[#FFFEFC] text-[#191817]">
      
      {/* New full-screen hero */}
      <section className="vb-hero">
        <div className="vb-hero-overlay" />
        <div className="vb-hero-scaled">

        {/* Navigation */}
        <header className="vb-navbar">
          <Link href="/" aria-label="Vendbaze home">
            <Image
              src="/vendbaze-logo-white.svg"
              alt="Vendbaze"
              width={160}
              height={44}
              priority
              className="h-auto w-[126px]"
            />
          </Link>


          <nav className="vb-nav-links">
            <a href="#platform" className="vb-product-link">
              Product <span className="vb-chevron" />
            </a>
            <a href="#pricing">Pricing</a>
            <a href="#how-it-works">How it works</a>
            <a href="#vendtag">VendTag</a>
            <a href="#faqs">FAQ</a>
          </nav>

          <div className="vb-nav-actions">
            <Link href="/login" className="vb-login-link">
              Log in
            </Link>
            <Link href="/sign-up" className="vb-button vb-button-nav">
              Start for Free
            </Link>
          </div>

          
        </header>

        {/* Hero content */}
        <div className="vb-hero-content">
          <div className="vb-rating">
            <div className="vb-avatars">
              <span className="vb-avatar vb-avatar-one" />
              <span className="vb-avatar vb-avatar-two" />
              <span className="vb-avatar vb-avatar-three" />
              <span className="vb-avatar vb-avatar-four" />
            </div>

            <div className="vb-rating-info">
              <div className="vb-rating-top">
                <span className="vb-stars">★★★★★</span>
                <span className="vb-rating-score">5.0</span>
              </div>
              <span className="vb-review-count">
                from 200+ reviews
              </span>
            </div>
          </div>

          <h1>
            Take your business
            <br />
            online, the easy way.
          </h1>

          <p>
            Build a beautiful online store, showcase your products, and manage
            your business
            <br className="vb-desktop-break" />
            with everything you need in one place.
          </p>

          <Link href="/sign-up" className="vb-button vb-hero-button">
            Start for Free
          </Link>
        </div>
        </div>
      </section>


      {/* Value proposition strip */}
      <section className="border-y border-[#EEECE8] bg-white px-5 py-7 sm:px-8 lg:px-12">
        <div className="mx-auto grid max-w-[1120px] grid-cols-2 gap-x-5 gap-y-6 sm:grid-cols-4">
          {[
            { Icon: Store, label: "Your own storefront" },
            { Icon: Package, label: "Physical and digital products" },
            { Icon: ShoppingBag, label: "Orders in one place" },
            { Icon: Zap, label: "Tools to keep growing" },
          ].map(({ Icon, label }) => (
            <div key={label} className="flex items-center justify-center gap-2.5">
              <Icon size={18} className="shrink-0 text-[#F75221]" />
              <span className="text-[12px] font-semibold text-[#555] sm:text-[13px]">
                {label}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Problem / platform introduction */}
      <section id="platform" className="scroll-mt-20 px-5 py-20 sm:px-8 sm:py-28 lg:px-12 lg:py-32">
        <div className="mx-auto grid max-w-[1200px] items-center gap-12 lg:grid-cols-[0.88fr_1.12fr] lg:gap-20">
          <div>
            <Eyebrow>Meet your new business home</Eyebrow>
            <h2 className="max-w-[550px] text-[clamp(36px,5vw,62px)] font-semibold leading-[0.99] tracking-[-0.07em]">
              Less time juggling.
              <br />
              More time building.
            </h2>
            <p className="mt-6 max-w-[440px] text-[14px] leading-7 text-[#716D68]">
              Your products are in one place. Your orders are somewhere else.
              Your customers are sending messages across different channels.
              Vendbaze brings the essential parts of running your online
              business together.
            </p>
            <a
              href="#how-it-works"
              className="mt-7 inline-flex items-center gap-2 text-[13px] font-semibold text-[#E94F20] transition hover:gap-3"
            >
              See how it works <ArrowRight size={16} />
            </a>
          </div>
          <DashboardMockup />
        </div>
      </section>

      {/* Core capabilities */}
      <section className="bg-[#F7F5F1] px-5 py-20 sm:px-8 sm:py-28 lg:px-12 lg:py-32">
        <div className="mx-auto max-w-[1200px]">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-[690px]">
              <Eyebrow>One platform. Your whole operation.</Eyebrow>
              <h2 className="text-[clamp(36px,5vw,62px)] font-semibold leading-[0.99] tracking-[-0.07em]">
                The tools behind
                <br />
                a business in motion.
              </h2>
            </div>
            <p className="max-w-[340px] text-[13px] leading-6 text-[#77716B]">
              From the first product you upload to the orders that keep coming
              in, stay in control of the details.
            </p>
          </div>

          <div className="mt-14 grid gap-4 md:grid-cols-3">
            {capabilities.map((item, index) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.title}
                  className={`flex min-h-[310px] flex-col rounded-[14px] p-6 sm:p-8 ${
                    index === 0
                      ? "bg-[#FCE6DC]"
                      : index === 1
                        ? "bg-white"
                        : "bg-[#E9EDE6]"
                  }`}
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/80 text-[#E94F20]">
                    <Icon size={20} />
                  </div>
                  <p className="mt-10 text-[10px] font-bold tracking-[0.15em] text-[#E94F20]">
                    {item.eyebrow}
                  </p>
                  <h3 className="mt-3 max-w-[290px] text-[24px] font-semibold leading-[1.05] tracking-[-0.055em]">
                    {item.title}
                  </h3>
                  <p className="mt-4 text-[12px] leading-6 text-[#716D68]">
                    {item.text}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Physical and digital products */}
      <section className="bg-[#1C1B19] px-5 py-20 text-white sm:px-8 sm:py-28 lg:px-12 lg:py-32">
        <div className="mx-auto max-w-[1200px]">
          <div className="max-w-[720px]">
            <Eyebrow>Made for what you sell</Eyebrow>
            <h2 className="text-[clamp(36px,5vw,62px)] font-semibold leading-[0.99] tracking-[-0.07em]">
              Physical or digital.
              <br />
              Bring it all to market.
            </h2>
            <p className="mt-5 max-w-[550px] text-[14px] leading-7 text-white/60">
              Whether you package an order or deliver a download, create the
              right product experience for your customers.
            </p>
          </div>

          <div className="mt-14 grid gap-4 md:grid-cols-2">
            <div className="rounded-[14px] bg-[#292724] p-6 sm:p-9">
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-[#FBA17F]">
                  <Package size={20} />
                </div>
                <span className="text-[10px] font-bold tracking-[0.15em] text-white/45">
                  01 / PHYSICAL
                </span>
              </div>
              <h3 className="mt-9 text-[28px] font-semibold tracking-[-0.06em] sm:text-[34px]">
                Products they can hold.
              </h3>
              <p className="mt-3 max-w-[410px] text-[13px] leading-6 text-white/55">
                Keep the details of the products you package, ship and deliver
                organised in one catalogue.
              </p>
              <ul className="mt-7 space-y-3">
                {[
                  "Product images and descriptions",
                  "SKUs and product variants",
                  "Inventory and stock management",
                  "Weight and shipping information",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2.5 text-[12px] text-white/80">
                    <Check size={15} className="text-[#F78B62]" /> {item}
                  </li>
                ))}
              </ul>
              <div className="mt-9 grid grid-cols-3 gap-2">
                <div className="aspect-[1.2] rounded-lg bg-[#D9C5B5]" />
                <div className="aspect-[1.2] rounded-lg bg-[#A7AAA0]" />
                <div className="aspect-[1.2] rounded-lg bg-[#B8A6A3]" />
              </div>
            </div>

            <div className="rounded-[14px] bg-[#292724] p-6 sm:p-9">
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-[#FBA17F]">
                  <Layers3 size={20} />
                </div>
                <span className="text-[10px] font-bold tracking-[0.15em] text-white/45">
                  02 / DIGITAL
                </span>
              </div>
              <h3 className="mt-9 text-[28px] font-semibold tracking-[-0.06em] sm:text-[34px]">
                Products they can download.
              </h3>
              <p className="mt-3 max-w-[410px] text-[13px] leading-6 text-white/55">
                Sell digital goods and give customers access to the content
                they purchase.
              </p>
              <ul className="mt-7 space-y-3">
                {[
                  "PDF, ZIP and EPUB files",
                  "Audio and video files",
                  "Multiple files per product",
                  "Download instructions and notes",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2.5 text-[12px] text-white/80">
                    <Check size={15} className="text-[#F78B62]" /> {item}
                  </li>
                ))}
              </ul>
              <div className="mt-9 flex gap-2">
                {["PDF", "ZIP", "EPUB", "MP3", "MP4"].map((type) => (
                  <div
                    key={type}
                    className="flex h-12 flex-1 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-[10px] font-bold text-white/70"
                  >
                    {type}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Selling and checkout */}
      <section className="px-5 py-20 sm:px-8 sm:py-28 lg:px-12 lg:py-32">
        <div className="mx-auto grid max-w-[1200px] items-center gap-14 lg:grid-cols-2 lg:gap-24">
          <div className="order-2 lg:order-1">
            <div className="mx-auto max-w-[430px] rounded-[20px] border border-[#EAE6E1] bg-white p-5 shadow-[0_25px_70px_rgba(0,0,0,0.07)] sm:p-7">
              <div className="flex items-center justify-between border-b border-[#EEECE9] pb-4">
                <div>
                  <p className="text-[10px] text-[#999]">YOUR ORDER</p>
                  <p className="mt-1 text-[15px] font-bold">Everyday Store</p>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FFF0E9] text-[#F75221]">
                  <ShoppingBag size={17} />
                </div>
              </div>
              <div className="flex items-center gap-3 border-b border-[#EEECE9] py-5">
                <div className="h-14 w-14 rounded-lg bg-[#E7DDD2]" />
                <div className="flex-1">
                  <p className="text-[12px] font-semibold">Everyday essentials</p>
                  <p className="mt-1 text-[10px] text-[#999]">Quantity: 1</p>
                </div>
                <p className="text-[12px] font-bold">₦18,500</p>
              </div>
              <div className="flex items-center justify-between py-4">
                <span className="text-[12px] text-[#777]">Total</span>
                <span className="text-[18px] font-bold">₦18,500</span>
              </div>
              <div className="flex h-10 items-center justify-center gap-2 rounded-lg bg-[#20A66A] text-[12px] font-semibold text-white">
                <Smartphone size={15} /> Continue with WhatsApp
              </div>
              <p className="mt-3 text-center text-[10px] text-[#999]">
                Example checkout preview
              </p>
            </div>
          </div>

          <div className="order-1 lg:order-2">
            <Eyebrow>Make buying feel simple</Eyebrow>
            <h2 className="text-[clamp(36px,5vw,62px)] font-semibold leading-[0.99] tracking-[-0.07em]">
              Turn product
              <br />
              interest into orders.
            </h2>
            <p className="mt-6 max-w-[470px] text-[14px] leading-7 text-[#777]">
              Give customers a clear place to discover your products and a
              convenient way to place orders. Your storefront is the starting
              point. Your checkout helps move the sale forward.
            </p>
            <div className="mt-8 space-y-6">
              <div className="flex gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E8F7EE] text-[#16834B]">
                  <Smartphone size={19} />
                </div>
                <div>
                  <h3 className="text-[14px] font-bold">WhatsApp checkout</h3>
                  <p className="mt-1 text-[12px] leading-5 text-[#777]">
                    Let customers continue their order through WhatsApp.
                  </p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF0E9] text-[#F75221]">
                  <CreditCard size={19} />
                </div>
                <div>
                  <h3 className="text-[14px] font-bold">Paystack integration</h3>
                  <p className="mt-1 text-[12px] leading-5 text-[#777]">
                    Paystack-powered payments for supported online checkout
                    experiences.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Growth features */}
      <section className="bg-[#F7F5F1] px-5 py-20 sm:px-8 sm:py-28 lg:px-12 lg:py-32">
        <div className="mx-auto max-w-[1200px]">
          <div className="max-w-[720px]">
            <Eyebrow>When you're ready for more</Eyebrow>
            <h2 className="text-[clamp(36px,5vw,62px)] font-semibold leading-[0.99] tracking-[-0.07em]">
              Start simple.
              <br />
              Grow on your terms.
            </h2>
            <p className="mt-5 max-w-[540px] text-[14px] leading-7 text-[#777]">
              Your business won't stand still. Access more tools as you grow,
              understand your customers and build stronger relationships.
            </p>
          </div>
          <div className="mt-14 grid gap-4 sm:grid-cols-2">
            {growthTools.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex gap-4 rounded-[12px] border border-[#E8E4DE] bg-white p-6 sm:p-7">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFF0E9] text-[#F75221]">
                    <Icon size={20} />
                  </div>
                  <div>
                    <h3 className="text-[15px] font-bold">{item.title}</h3>
                    <p className="mt-2 text-[12px] leading-6 text-[#777]">{item.text}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* VendTag */}
      <section id="vendtag" className="scroll-mt-20 px-5 py-20 sm:px-8 sm:py-28 lg:px-12 lg:py-32">
        <div className="mx-auto grid max-w-[1200px] items-center gap-14 lg:grid-cols-2 lg:gap-24">
          <div>
            <Eyebrow>A little tap. A bigger connection.</Eyebrow>
            <h2 className="text-[clamp(36px,5vw,62px)] font-semibold leading-[0.99] tracking-[-0.07em]">
              Take your
              <br />
              business offline.
              <br />
              And beyond.
            </h2>
            <p className="mt-6 max-w-[480px] text-[14px] leading-7 text-[#777]">
              VendTag gives your physical brand a digital touchpoint. Let
              customers tap your NFC tag to reach the destination you choose.
            </p>
            <ul className="mt-7 space-y-4">
              {[
                "Configure your own destination link",
                "Send customers to your storefront or a product",
                "Link directly to WhatsApp or another destination",
                "Connect physical interactions to your online presence",
              ].map((item) => (
                <li key={item} className="flex items-center gap-3 text-[13px] text-[#555]">
                  <Check size={16} className="text-[#F75221]" />
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-7 text-[11px] text-[#999]">
              VendTag is available on the Growth plan.
            </p>
          </div>

          <div className="relative flex min-h-[370px] items-center justify-center overflow-hidden rounded-[18px] bg-[#F2EAE3] p-8">
            <div className="absolute h-[290px] w-[290px] rounded-full border border-[#DED1C6]" />
            <div className="absolute h-[225px] w-[225px] rounded-full border border-[#DED1C6]" />
            <div className="absolute h-[160px] w-[160px] rounded-full border border-[#DED1C6]" />
            <div className="relative flex h-[190px] w-[190px] flex-col items-center justify-center rounded-[25px] border border-[#E9E4DE] bg-white shadow-[0_24px_60px_rgba(0,0,0,0.12)]">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFF0E9] text-[#F75221]">
                <ScanLine size={29} />
              </div>
              <p className="mt-4 text-[18px] font-bold tracking-tight">VendTag</p>
              <p className="mt-1 text-[10px] text-[#999]">Tap into your business</p>
            </div>
            <div className="absolute bottom-6 right-6 rounded-xl border border-white bg-white/90 px-4 py-3 shadow-lg">
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-[#20A66A]" />
                <span className="text-[11px] font-semibold text-[#333]">Ready to connect</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="scroll-mt-20 bg-[#1C1B19] px-5 py-20 text-white sm:px-8 sm:py-28 lg:px-12 lg:py-32">
        <div className="mx-auto max-w-[1200px]">
          <div className="mx-auto max-w-[700px] text-center">
            <Eyebrow>Getting started is straightforward</Eyebrow>
            <h2 className="text-[clamp(36px,5vw,62px)] font-semibold leading-[0.99] tracking-[-0.07em]">
              Your store can be
              <br />
              up and running in steps.
            </h2>
            <p className="mt-5 text-[14px] leading-7 text-white/55">
              Start with what you have. Add more as your business takes shape.
            </p>
          </div>
          <div className="mt-16 grid gap-10 md:grid-cols-3 md:gap-8">
            {[
              {
                number: "01",
                icon: Store,
                title: "Create your account",
                text: "Sign up for Vendbaze, verify your email and set up your merchant account.",
              },
              {
                number: "02",
                icon: Package,
                title: "Build your storefront",
                text: "Add products, upload images, set prices and customise your store.",
              },
              {
                number: "03",
                icon: Zap,
                title: "Share and start selling",
                text: "Publish your storefront, share your link and start receiving customer orders.",
              },
            ].map((step) => {
              const Icon = step.icon;
              return (
                <div key={step.number} className="border-t border-white/20 pt-7">
                  <div className="flex items-center justify-between">
                    <span className="text-[42px] font-semibold tracking-[-0.07em] text-[#F78B62]">
                      {step.number}
                    </span>
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-[#F78B62]">
                      <Icon size={20} />
                    </div>
                  </div>
                  <h3 className="mt-7 text-[19px] font-bold">{step.title}</h3>
                  <p className="mt-3 max-w-[310px] text-[13px] leading-6 text-white/55">
                    {step.text}
                  </p>
                </div>
              );
            })}
          </div>
          <div className="mt-12 flex justify-center">
            <PrimaryButton href="/sign-up">Create your free store</PrimaryButton>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="scroll-mt-20 px-5 py-20 sm:px-8 sm:py-28 lg:px-12 lg:py-32">
        <div className="mx-auto max-w-[1200px]">
          <div className="mx-auto max-w-[720px] text-center">
            <Eyebrow>Simple plans. Room to grow.</Eyebrow>
            <h2 className="text-[clamp(36px,5vw,62px)] font-semibold leading-[0.99] tracking-[-0.07em]">
              The right plan for
              <br />
              where you're going.
            </h2>
            <p className="mt-5 text-[14px] leading-7 text-[#777]">
              Start with a free store. Upgrade when you need more room, more
              tools and more ways to grow.
            </p>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-1.5 rounded-xl border border-[#EAE7E2] bg-[#F8F7F4] p-1.5">
            {billingPeriods.map((period) => (
              <button
                key={period.id}
                type="button"
                onClick={() => setBilling(period.id)}
                aria-pressed={billing === period.id}
                className={`flex min-h-9 items-center gap-2 rounded-lg px-3 text-[12px] font-semibold transition sm:px-4 ${
                  billing === period.id
                    ? "bg-white text-[#F75221] shadow-sm"
                    : "text-[#777] hover:text-[#222]"
                }`}
              >
                {period.label}
                {period.discount && (
                  <span className="hidden rounded-full bg-[#EAF7EF] px-2 py-0.5 text-[10px] font-semibold text-[#16834B] sm:inline">
                    {period.discount}
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="mt-10 grid items-stretch gap-4 lg:grid-cols-3">
            {plans.map((plan) => (
              <div
                key={plan.name}
                className={`relative flex flex-col rounded-[14px] border p-6 sm:p-7 ${
                  plan.featured
                    ? "border-[#F75221] bg-[#FFF8F4] shadow-[0_18px_55px_rgba(247,82,33,0.10)]"
                    : "border-[#E8E5E0] bg-white"
                }`}
              >
                {plan.featured && (
                  <span className="absolute -top-3 right-6 rounded-full bg-[#F75221] px-3 py-1 text-[10px] font-bold text-white">
                    BUILT FOR GROWTH
                  </span>
                )}
                <h3 className="text-[18px] font-bold">{plan.name}</h3>
                <p className="mt-2 min-h-[40px] text-[12px] leading-5 text-[#777]">
                  {plan.description}
                </p>
                <div className="mt-7 flex items-baseline gap-1">
                  <span className="text-[15px] font-semibold">₦</span>
                  <span className="text-[38px] font-bold tracking-[-0.07em]">
                    {plan.prices[billing]}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[#999]">
                  {plan.name === "Free"
                    ? "No payment required"
                    : billing === "monthly"
                      ? "Billed monthly"
                      : `Billed ${
                          billing === "quarterly"
                            ? "quarterly"
                            : billing === "biannual"
                              ? "every 6 months"
                              : "annually"
                        }`}
                </p>
                <Link
                  href="/sign-up"
                  className={`mt-6 inline-flex h-9 w-full items-center justify-center gap-2 rounded-[7px] px-5 text-[13px] font-semibold transition ${
                    plan.featured
                      ? "bg-[#F75221] text-white hover:bg-[#DF4619]"
                      : "border border-[#DAD6D0] bg-white text-[#222] hover:border-[#F75221] hover:text-[#F75221]"
                  }`}
                >
                  {plan.cta} <ArrowUpRight size={14} />
                </Link>
                <div className="my-7 border-t border-[#EAE7E2]" />
                <p className="mb-4 text-[11px] font-bold uppercase tracking-[0.1em] text-[#999]">
                  What's included
                </p>
                <ul className="space-y-3">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5 text-[12px] text-[#444]">
                      <Check size={15} className="mt-0.5 shrink-0 text-[#20A66A]" />
                      {feature}
                    </li>
                  ))}
                  {plan.unavailable.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5 text-[12px] text-[#B0B0B0]">
                      <X size={14} className="mt-0.5 shrink-0 text-[#C5C5C5]" />
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p className="mt-7 text-center text-[11px] leading-5 text-[#999]">
            Free is a permanent plan, not a trial. Paid plan access and
            features are subject to the applicable subscription terms.
          </p>
        </div>
      </section>

      {/* FAQ */}
      <section id="faqs" className="scroll-mt-20 bg-[#F7F5F1] px-5 py-20 sm:px-8 sm:py-28 lg:px-12 lg:py-32">
        <div className="mx-auto grid max-w-[1200px] gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-24">
          <div>
            <Eyebrow>Good to know</Eyebrow>
            <h2 className="text-[clamp(36px,5vw,62px)] font-semibold leading-[0.99] tracking-[-0.07em]">
              A few things
              <br />
              you might be
              <br />
              wondering.
            </h2>
            <p className="mt-5 max-w-[350px] text-[13px] leading-6 text-[#777]">
              Find out more about setting up your store, choosing a plan and
              selling with Vendbaze.
            </p>
            <p className="mt-8 text-[12px] text-[#777]">
              Still need help?{" "}
              <a
                href="mailto:vendbaze@gmail.com"
                className="font-semibold text-[#F75221]"
              >
                Talk to our team
              </a>
            </p>
          </div>
          <div className="border-t border-[#E2DFDA]">
            {faqs.map((faq, index) => (
              <details
                key={faq.question}
                className="group border-b border-[#E2DFDA]"
                open={index === 0}
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-5 py-5 text-left">
                  <span className="text-[13px] font-semibold text-[#252525] sm:text-[14px]">
                    {faq.question}
                  </span>
                  <ChevronDown
                    size={17}
                    className="shrink-0 text-[#777] transition group-open:rotate-180"
                  />
                </summary>
                <p className="max-w-[620px] pb-5 pr-8 text-[12px] leading-6 text-[#777]">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="px-5 py-16 sm:px-8 sm:py-24 lg:px-12">
        <div className="relative mx-auto max-w-[1320px] overflow-hidden rounded-[18px] bg-[#F75221] px-6 py-16 text-center text-white sm:px-12 sm:py-24">
          <div className="pointer-events-none absolute -left-20 -top-32 h-[320px] w-[320px] rounded-full border border-white/15" />
          <div className="pointer-events-none absolute -right-20 -bottom-48 h-[420px] w-[420px] rounded-full border border-white/15" />
          <div className="relative mx-auto max-w-[760px]">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/75">
              Your next chapter starts here
            </p>
            <h2 className="mt-5 text-[clamp(38px,5.5vw,66px)] font-semibold leading-[0.98] tracking-[-0.07em]">
              Give your business a place to grow.
            </h2>
            <p className="mx-auto mt-5 max-w-[520px] text-[13px] leading-6 text-white/80 sm:text-[14px]">
              Bring your products together, make it easier for customers to
              shop and take the next step with Vendbaze.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                href="/sign-up"
                className="inline-flex h-9 items-center gap-2 rounded-[7px] bg-white px-5 text-[13px] font-semibold text-[#F75221] transition hover:bg-[#FFF1EB]"
              >
                Create your free store <ArrowUpRight size={15} />
              </Link>
              <a
                href="#pricing"
                className="inline-flex h-9 items-center rounded-[7px] border border-white/50 px-5 text-[13px] font-semibold text-white transition hover:bg-white/10"
              >
                Explore plans
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#EEECE8] px-5 pb-8 pt-14 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-[1200px]">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
            <div>
              <Link href="/" aria-label="Vendbaze home">
                <Image
                  src="/vendbaze-logo.png"
                  alt="Vendbaze"
                  width={160}
                  height={44}
                  className="h-auto w-[126px]"
                />
              </Link>
              <p className="mt-4 max-w-[280px] text-[12px] leading-6 text-[#777]">
                Everything you need to build, manage and grow your online
                business.
              </p>
              <a
                href="mailto:vendbaze@gmail.com"
                className="mt-4 inline-block text-[12px] font-semibold text-[#F75221] hover:underline"
              >
                vendbaze@gmail.com
              </a>
            </div>

            <div>
              <h3 className="text-[12px] font-bold">Platform</h3>
              <ul className="mt-5 space-y-3">
                {[
                  ["Platform", "#platform"],
                  ["How it works", "#how-it-works"],
                  ["VendTag", "#vendtag"],
                  ["Pricing", "#pricing"],
                ].map(([label, href]) => (
                  <li key={label}>
                    <a href={href} className="text-[12px] text-[#777] transition hover:text-[#F75221]">
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-[12px] font-bold">Your account</h3>
              <ul className="mt-5 space-y-3">
                <li>
                  <Link href="/login" className="text-[12px] text-[#777] hover:text-[#F75221]">
                    Log in
                  </Link>
                </li>
                <li>
                  <Link href="/sign-up" className="text-[12px] text-[#777] hover:text-[#F75221]">
                    Create an account
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-[12px] font-bold">Legal</h3>
              <ul className="mt-5 space-y-3">
                <li>
                  <Link href="/terms-of-service" className="text-[12px] text-[#777] hover:text-[#F75221]">
                    Terms of Service
                  </Link>
                </li>
                <li>
                  <Link href="/privacy-policy" className="text-[12px] text-[#777] hover:text-[#F75221]">
                    Privacy Policy
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-12 flex flex-col justify-between gap-3 border-t border-[#EEECE8] pt-6 sm:flex-row sm:items-center">
            <p className="text-[11px] text-[#999]">
              © {new Date().getFullYear()} Vendbaze. All rights reserved.
            </p>
            <p className="text-[11px] text-[#999]">
              Built for businesses moving forward.
            </p>
          </div>
        </div>
      </footer>
    </main>
  );
}
