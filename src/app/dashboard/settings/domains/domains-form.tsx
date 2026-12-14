"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Copy, ExternalLink, Globe2, Loader2, RefreshCw, Trash2, Save, ShieldCheck } from "lucide-react";
import { connectCustomDomain, disconnectCustomDomain, refreshCustomDomainStatus, updateVendbazeDomain } from "./actions";
import { SettingsCard, SettingsHeader, SettingsNotice, settingsInputClass, settingsLabelClass } from "../_components/settings-ui";

export type DomainVerification = {
  cname_target?: string | null;
  ssl_status?: string;
  verification_errors?: string[];
};
type Domain = { hostname: string; status: string };
type DNSRecord = { type: string; name: string; value: string; purpose: string };
type CloudflareDomain = {
  hostname: string;
  status: string;
  cname_target?: string;
  ownership_verification?: { type?: string; name?: string; value?: string };
  ssl?: { status?: string };
  verification_errors?: string[];
};

export default function DomainsForm({ store, initialDomain, initialVerification, canUseCustomDomains }: { store: { id: string; name: string; slug: string }; initialDomain: Domain | null; initialVerification: DomainVerification | null; canUseCustomDomains: boolean }) {
  const [domain, setDomain] = useState((initialDomain?.hostname ?? "").replace(/^www\./i, ""));
  const [connectedDomain, setConnectedDomain] = useState(initialDomain);
  const [verification, setVerification] = useState(initialVerification);
  const [slug, setSlug] = useState(store.slug);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState(false);
  const [pending, startTransition] = useTransition();
  const defaultDomain = `${slug}.vendbaze.com`;
  const active = connectedDomain?.status === "active";

  function applyDomainResult(result: CloudflareDomain) {
    const fullyActive = result.status === "active" && result.ssl?.status === "active";
    setConnectedDomain({ hostname: result.hostname, status: fullyActive ? "active" : "pending" });
    setVerification({
      cname_target: result.cname_target ?? null,
      ssl_status: result.ssl?.status ?? "initializing",
      verification_errors: result.verification_errors ?? [],
    });
  }

  function connect() {
    setNotice(""); setError(false);
    startTransition(async () => {
      const result = await connectCustomDomain({ storeId: store.id, hostname: `www.${domain}` });
      setNotice(result.message); setError(!result.success);
      if (result.success && result.domain) applyDomainResult(result.domain as CloudflareDomain);
    });
  }

  function verify() {
    setNotice(""); setError(false);
    startTransition(async () => {
      const result = await refreshCustomDomainStatus({ storeId: store.id });
      setNotice(result.message); setError(!result.success);
      if (result.success && result.domain) applyDomainResult(result.domain as CloudflareDomain);
    });
  }

  function disconnect() {
    if (!window.confirm("Disconnect this custom domain from your store?")) return;
    setNotice(""); setError(false);
    startTransition(async () => {
      const result = await disconnectCustomDomain({ storeId: store.id });
      setNotice(result.message); setError(!result.success);
      if (result.success) { setConnectedDomain(null); setVerification(null); setDomain(""); }
    });
  }

  function saveSlug() {
    setNotice(""); setError(false);
    startTransition(async () => {
      const result = await updateVendbazeDomain({ storeId: store.id, slug });
      setNotice(result.message); setError(!result.success);
      if (result.success && result.slug) setSlug(result.slug);
    });
  }

  async function copy(value: string) {
    try { await navigator.clipboard.writeText(value); setNotice("DNS value copied."); setError(false); }
    catch { setNotice("Unable to copy this value. Please copy it manually."); setError(true); }
  }

  const dnsRecords: DNSRecord[] = [];
  if (connectedDomain) {
    dnsRecords.push({ type: "CNAME", name: "www", value: verification?.cname_target || "fallback.vendbaze.com", purpose: "Point your www address to Vendbaze" });
  }


  return (
    <div className="mx-auto w-full max-w-[820px]">
      <SettingsHeader title="Domains" description="Manage your Vendbaze storefront address or connect a domain you own." />
      <SettingsNotice message={notice} error={error} />
      <div className="space-y-5">
        <SettingsCard title="Your Vendbaze domain" description="Your free storefront address is hosted by Vendbaze. You can change its subdomain at any time.">
          <label className="block">
            <span className={settingsLabelClass}>Storefront address</span>
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="flex h-[38px] min-w-0 flex-1 items-center overflow-hidden rounded-lg border border-[#dedede] bg-white">
                <input value={slug} onChange={(event) => setSlug(event.target.value.toLowerCase())} className="h-full min-w-0 flex-1 px-3 text-[12px] outline-none" aria-label="Vendbaze subdomain" />
                <span className="shrink-0 border-l border-[#eeeeee] bg-[#f8f8f8] px-3 py-2 text-[12px] text-[#777]">.vendbaze.com</span>
              </div>
              <button type="button" onClick={saveSlug} disabled={pending || !slug.trim() || slug === store.slug} className="inline-flex h-[38px] items-center justify-center gap-2 rounded-lg bg-[#f75221] px-4 text-[12px] font-semibold text-white hover:bg-[#e84618] disabled:opacity-50"><Save size={14}/>Save address</button>
            </div>
          </label>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => void copy(`https://${defaultDomain}`)} className="inline-flex h-[36px] items-center gap-2 rounded-lg border border-[#dedede] px-3 text-[12px] font-medium text-[#555] hover:bg-[#f8f8f8]"><Copy size={14}/>Copy</button>
            <a href={`https://${defaultDomain}`} target="_blank" rel="noreferrer" className="inline-flex h-[36px] items-center gap-2 rounded-lg border border-[#dedede] px-3 text-[12px] font-medium text-[#555] hover:bg-[#f8f8f8]">Preview <ExternalLink size={14}/></a>
          </div>
          <p className="mt-2 text-[11px] leading-5 text-[#999]">Changing this address changes the URL customers use to visit your storefront. Existing links to the previous address may stop working.</p>
        </SettingsCard>

        <SettingsCard title="Custom domain" description="Use a domain you purchased from a registrar such as Namecheap, GoDaddy or Hostinger.">
          {!canUseCustomDomains ? <div className="rounded-lg border border-[#f0dfd3] bg-[#fff9f5] p-4"><p className="text-[12px] font-semibold text-[#6e4531]">Custom domains are not included in your current plan.</p><p className="mt-1 text-[12px] leading-5 text-[#8b6b5a]">Upgrade to a plan that includes custom domains to connect your own website address.</p><a href="/dashboard/settings/subscriptions" className="mt-3 inline-flex text-[12px] font-semibold text-[#f75221] hover:underline">View subscription plans</a></div> : connectedDomain ? <>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#eaeaea] p-3.5">
              <div className="flex min-w-0 items-center gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#fff1ec] text-[#f75221]"><Globe2 size={17}/></span><div className="min-w-0"><p className="break-all text-[12px] font-semibold text-[#333]">{connectedDomain.hostname}</p><p className="mt-1 text-[12px] text-[#888]">{active ? "Domain connected and SSL active" : verification?.ssl_status === "pending_issuance" || verification?.ssl_status === "pending_deployment" ? "CNAME detected · SSL is being activated" : "Waiting for CNAME verification"}</p></div></div>
              <span className={`rounded-full px-2.5 py-1 text-[12px] font-medium ${active ? "bg-[#eaf8ef] text-[#28764b]" : "bg-[#fff6e8] text-[#96621b]"}`}>{active ? "Connected" : "Pending"}</span>
            </div>
            {!active && <div className="mt-4 rounded-lg border border-[#eeeeee] p-4">
              <div className="flex items-center gap-2"><ShieldCheck size={16} className="text-[#f75221]"/><p className="text-[12px] font-semibold text-[#333]">Update your DNS records</p></div>
              <p className="mt-1 text-[12px] leading-5 text-[#777]">Open DNS management at your domain registrar and add this CNAME record. You only need this one record for the Vendbaze connection. Leave your other DNS records, including email records, unchanged.</p>
              {dnsRecords.length ? <div className="mt-4 space-y-3">{dnsRecords.map((record,index) => <div key={`${record.name}-${index}`} className="rounded-lg bg-[#fafafa] p-3">
                <div className="mb-2 flex items-center justify-between"><span className="text-[11px] font-semibold text-[#555]">{record.purpose}</span><span className="rounded bg-white px-2 py-1 text-[10px] font-semibold text-[#777]">{record.type}</span></div>
                <p className={settingsLabelClass}>Host / Name</p><div className="flex gap-2"><p className="min-w-0 flex-1 break-all text-[12px] text-[#333]">{record.name}</p><button type="button" onClick={() => void copy(record.name)} aria-label="Copy DNS host" className="shrink-0 text-[#777]"><Copy size={14}/></button></div>
                <p className={`${settingsLabelClass} mt-3`}>Value / Target</p><div className="flex gap-2"><p className="min-w-0 flex-1 break-all text-[12px] text-[#333]">{record.value}</p><button type="button" onClick={() => void copy(record.value)} aria-label="Copy DNS value" className="shrink-0 text-[#777]"><Copy size={14}/></button></div>
              </div>)}</div> : <p className="mt-3 text-[12px] text-[#a66b20]">The CNAME record is shown above. Add it at your registrar, then select Verify connection.</p>}
            </div>}
            <div className="mt-4 flex flex-wrap gap-2">
              {!active && <button type="button" onClick={verify} disabled={pending} className="inline-flex h-[36px] items-center gap-2 rounded-lg bg-[#f75221] px-4 text-[12px] font-semibold text-white hover:bg-[#e84618] disabled:opacity-60">{pending ? <Loader2 size={14} className="animate-spin"/> : <RefreshCw size={14}/>}Verify connection</button>}
              <button type="button" onClick={disconnect} disabled={pending} className="inline-flex h-[36px] items-center gap-2 rounded-lg border border-[#e8d6d6] px-4 text-[12px] font-medium text-[#a63d3d] hover:bg-[#fff7f7] disabled:opacity-60"><Trash2 size={14}/>Disconnect domain</button>
            </div>
          </> : <>
            <label className="block"><span className={settingsLabelClass}>Custom domain</span><div className="flex h-[38px] items-center overflow-hidden rounded-lg border border-[#dedede] bg-white"><span className="h-full shrink-0 border-r border-[#eeeeee] bg-[#f8f8f8] px-3 py-[10px] text-[12px] font-medium text-[#666]">www.</span><input className="h-full min-w-0 flex-1 px-3 text-[12px] text-[#333] outline-none" value={domain} onChange={(event) => setDomain(event.target.value.trim().replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/\/.*$/, ""))} placeholder="yourbrand.com" autoCapitalize="none" autoCorrect="off"/></div></label>
            <p className="mt-2 text-[12px] leading-5 text-[#777]">Your storefront will be available at <strong className="font-medium text-[#555]">www.{domain || "yourbrand.com"}</strong>. Vendbaze will give you one CNAME record to add to your registrar.</p>
            <button type="button" onClick={connect} disabled={pending || !domain.trim()} className="mt-4 inline-flex h-[36px] items-center gap-2 rounded-lg bg-[#f75221] px-4 text-[12px] font-semibold text-white hover:bg-[#e84618] disabled:cursor-not-allowed disabled:opacity-60">{pending ? <Loader2 size={14} className="animate-spin"/> : <CheckCircle2 size={14}/>}Continue</button>
          </>}
        </SettingsCard>
      </div>
    </div>
  );
}
