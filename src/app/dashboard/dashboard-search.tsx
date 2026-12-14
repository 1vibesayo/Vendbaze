"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Command, Search, X, ArrowRight } from "lucide-react";

type SearchEntry = { title: string; href: string; section: string; keywords: string };

const entries: SearchEntry[] = [
  { title: "Dashboard", href: "/dashboard", section: "Store management", keywords: "overview home summary performance revenue orders" },
  { title: "My Store", href: "/dashboard/stores", section: "Store management", keywords: "storefront design appearance theme branding pages sections publish store url vendbaze domain" },
  { title: "Products", href: "/dashboard/products", section: "Store management", keywords: "catalog items inventory stock price sku product number" },
  { title: "Orders", href: "/dashboard/orders", section: "Store management", keywords: "purchases sales customers fulfillment order number" },
  { title: "Discounts", href: "/dashboard/discounts", section: "Store management", keywords: "coupon code promotion percentage price drop" },
  { title: "Logistics", href: "/dashboard/logistics", section: "Store management", keywords: "delivery shipping courier tracking" },
  { title: "Analytics", href: "/dashboard/analytics", section: "Business insights", keywords: "visitors traffic geography page views" },
  { title: "Reports", href: "/dashboard/reports", section: "Business insights", keywords: "business report sales performance" },
  { title: "General settings", href: "/dashboard/settings/general", section: "Settings", keywords: "store details business name email phone whatsapp number address location currency timezone logo" },
  { title: "Subscriptions", href: "/dashboard/settings/subscriptions", section: "Settings", keywords: "plan billing payment growth starter free renewal" },
  { title: "Users", href: "/dashboard/settings/users", section: "Settings", keywords: "staff team members invite role access admin manager" },
  { title: "Payments", href: "/dashboard/settings/payments", section: "Settings", keywords: "paystack payment methods transaction" },
  { title: "Checkout", href: "/dashboard/settings/checkout", section: "Settings", keywords: "whatsapp number checkout phone collect name email address button" },
  { title: "Domains", href: "/dashboard/settings/domains", section: "Settings", keywords: "custom domain dns registrar vendbaze url subdomain website" },
  { title: "Support", href: "/dashboard/support", section: "Account", keywords: "help faq tutorial ticket contact" },
];

export default function DashboardSearch({ compact = false, onNavigate }: { compact?: boolean; onNavigate?: () => void }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries.slice(0, 7);
    return entries.map((entry) => {
      const haystack = `${entry.title} ${entry.section} ${entry.keywords}`.toLowerCase();
      const words = q.split(/\s+/).filter(Boolean);
      const score = words.reduce((total, word) => total + (entry.title.toLowerCase().includes(word) ? 5 : entry.keywords.includes(word) ? 2 : entry.section.toLowerCase().includes(word) ? 1 : 0), 0);
      return { entry, score, matches: words.every((word) => haystack.includes(word)) };
    }).filter((item) => item.matches && item.score > 0).sort((a,b) => b.score-a.score).map((item) => item.entry);
  }, [query]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(true);
      }
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (open) {
      const timer = window.setTimeout(() => inputRef.current?.focus(), 30);
      return () => window.clearTimeout(timer);
    }
    setQuery("");
    setActiveIndex(0);
  }, [open]);

  function navigate(href: string) {
    setOpen(false);
    onNavigate?.();
    router.push(href);
  }

  return <>
    <button type="button" onClick={() => setOpen(true)} aria-label="Search anything" className={`flex h-[38px] w-full items-center gap-2 rounded-lg border border-[#e9e9e9] bg-[#fafafa] px-3 text-left text-[12px] text-[#858585] transition hover:border-[#d8d8d8] hover:bg-white ${compact ? "mb-3" : "mb-4"}`}>
      <Search size={15} className="shrink-0" />
      <span className="min-w-0 flex-1 truncate">Search anything...</span>
      <span className="flex shrink-0 items-center gap-1 text-[10px] text-[#999]"><Command size={12}/><span>+</span><kbd className="rounded border border-[#e2e2e2] bg-white px-1 py-0.5 font-medium">K</kbd></span>
    </button>
    {open && <div className="fixed inset-0 z-[200] flex items-start justify-center bg-black/25 px-3 pt-[12vh] backdrop-blur-[5px]" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
      <section role="dialog" aria-modal="true" aria-label="Search Vendbaze" className="w-full max-w-[620px] overflow-hidden rounded-2xl border border-[#eeeeee] bg-white shadow-[0_24px_90px_rgba(0,0,0,.2)]">
        <div className="flex h-[58px] items-center gap-3 border-b border-[#eeeeee] px-4">
          <Search size={19} className="shrink-0 text-[#888]"/>
          <input ref={inputRef} value={query} onChange={(event) => { setQuery(event.target.value); setActiveIndex(0); }} onKeyDown={(event) => {
            if (event.key === "ArrowDown") { event.preventDefault(); setActiveIndex((v) => Math.min(v + 1, Math.max(results.length - 1, 0))); }
            if (event.key === "ArrowUp") { event.preventDefault(); setActiveIndex((v) => Math.max(v - 1, 0)); }
            if (event.key === "Enter" && results[activeIndex]) navigate(results[activeIndex].href);
          }} placeholder="Search pages, settings and tools..." className="h-full min-w-0 flex-1 bg-transparent text-[14px] text-[#222] outline-none placeholder:text-[#aaa]"/>
          <button type="button" onClick={() => setOpen(false)} className="flex h-8 w-8 items-center justify-center rounded-lg text-[#888] hover:bg-[#f5f5f5]" aria-label="Close search"><X size={17}/></button>
        </div>
        <div className="max-h-[min(60vh,520px)] overflow-y-auto p-2">
          <p className="px-3 py-2 text-[10px] font-semibold uppercase tracking-[.08em] text-[#999]">{query.trim() ? "Search results" : "Quick access"}</p>
          {results.length ? results.map((entry, index) => <button type="button" key={entry.href} onMouseEnter={() => setActiveIndex(index)} onClick={() => navigate(entry.href)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left ${activeIndex === index ? "bg-[#fff1ec]" : "hover:bg-[#f8f8f8]"}`}>
            <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${activeIndex === index ? "bg-white text-[#f75221]" : "bg-[#f5f5f5] text-[#777]"}`}><Search size={15}/></span>
            <span className="min-w-0 flex-1"><span className="block text-[12px] font-semibold text-[#333]">{entry.title}</span><span className="mt-0.5 block text-[11px] text-[#999]">{entry.section}</span></span>
            <ArrowRight size={15} className="text-[#aaa]"/>
          </button>) : <div className="px-3 py-10 text-center"><p className="text-[13px] font-medium text-[#555]">No matching pages found</p><p className="mt-1 text-[11px] text-[#999]">Try a different search term.</p></div>}
        </div>
        <div className="flex items-center justify-between border-t border-[#eeeeee] px-4 py-3 text-[10px] text-[#999]"><span>Search across Vendbaze</span><span>↑ ↓ to navigate · Enter to open · Esc to close</span></div>
      </section>
    </div>}
  </>;
}
