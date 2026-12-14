"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "../../../../supabase/server";

type CloudflareResponse<T> = { success: boolean; errors?: { message?: string }[]; result?: T };

// The customer-facing SaaS CNAME target is a separate proxied CNAME in the Vendbaze zone.
// It must point to the active fallback origin and must not be confused with the fallback origin itself.
const SAAS_CNAME_TARGET = "customers.vendbaze.com";
type CloudflareHostname = {
  id: string;
  hostname: string;
  status: string;
  cname_target?: string;
  custom_origin_server?: string;
  verification_errors?: string[];
  ssl?: { status?: string; method?: string; validation_records?: { txt_name?: string; txt_value?: string; http_url?: string; http_body?: string; status?: string; type?: string }[] };
};

function getCloudflareConfig() {
  const token = process.env.CLOUDFLARE_API_TOKEN;
  const zoneId = process.env.CLOUDFLARE_ZONE_ID;
  if (!token || !zoneId) return null;
  return { token, zoneId };
}

async function cloudflareRequest<T>(path: string, init?: RequestInit): Promise<CloudflareResponse<T>> {
  const config = getCloudflareConfig();
  if (!config) throw new Error("Custom domain integration is not configured. Add CLOUDFLARE_API_TOKEN and CLOUDFLARE_ZONE_ID to your server environment.");
  const response = await fetch(`https://api.cloudflare.com/client/v4${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${config.token}`, "Content-Type": "application/json", ...(init?.headers ?? {}) },
    cache: "no-store",
  });
  const payload = await response.json() as CloudflareResponse<T>;
  if (!response.ok || !payload.success) {
    const providerMessage = payload.errors?.map((item) => item.message).filter(Boolean).join(" ") ?? "";
    if (response.status === 401 || response.status === 403) {
      throw new Error(`Cloudflare rejected the API credentials (${response.status}). Check that CLOUDFLARE_API_TOKEN is a valid API token with permission to manage Custom Hostnames for the configured zone. ${providerMessage}`.trim());
    }
    throw new Error(providerMessage || `Cloudflare could not process this domain request (HTTP ${response.status}).`);
  }
  return payload;
}

async function getOwnerStore(storeId: string) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { supabase, user: null, store: null, customDomainsAllowed: false, error: "Your session has expired. Please sign in again." };
  const { data: store } = await supabase.from("stores").select("id,slug,custom_domain,cloudflare_custom_hostname_id").eq("id", storeId).eq("merchant_id", user.id).maybeSingle();
  if (!store) return { supabase, user, store: null, customDomainsAllowed: false, error: "Store not found or you do not have permission to manage it." };
  const { data: subscription } = await supabase.from("merchant_subscriptions").select("plan_id").eq("merchant_id", user.id).maybeSingle();
  let customDomainsAllowed = false;
  if (subscription?.plan_id) {
    const { data: plan } = await supabase.from("subscription_plans").select("custom_domains").eq("id", subscription.plan_id).maybeSingle();
    customDomainsAllowed = Boolean(plan?.custom_domains);
  }
  return { supabase, user, store, customDomainsAllowed, error: null };
}

function normalizeDomain(value: string) {
  const cleaned = value.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/$/, "").replace(/\.$/, "");
  return cleaned.startsWith("www.") ? cleaned : `www.${cleaned}`;
}

function hostnameIsActive(record: CloudflareHostname) {
  return record.status === "active" && record.ssl?.status === "active";
}

async function hasExpectedCname(hostname: string, target: string) {
  try {
    const url = new URL("https://cloudflare-dns.com/dns-query");
    url.searchParams.set("name", hostname);
    url.searchParams.set("type", "CNAME");
    const response = await fetch(url, {
      headers: { Accept: "application/dns-json" },
      cache: "no-store",
    });
    if (!response.ok) return false;
    const result = await response.json() as { Answer?: { type?: number; data?: string }[] };
    const expected = target.toLowerCase().replace(/\.$/, "");
    return (result.Answer ?? []).some((answer) =>
      answer.type === 5 && answer.data?.toLowerCase().replace(/\.$/, "") === expected
    );
  } catch {
    return false;
  }
}

function hostnameDnsInstructions(record: CloudflareHostname) {
  return {
    cname_target: SAAS_CNAME_TARGET,
    verification_errors: record.verification_errors ?? [],
    ssl_status: record.ssl?.status ?? "initializing",
    // Cloudflare's manual HTTP DCV challenge must be served by the Worker
    // at the exact URL and with the exact response body supplied here.
    ssl_validation_records: record.ssl?.validation_records ?? [],
  };
}

function validDomain(value: string) {
  return value.length <= 253 && /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/i.test(value);
}


export async function updateVendbazeDomain(input: { storeId: string; slug: string }) {
  const slug = input.slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
  if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(slug)) {
    return { success: false, message: "Use 3–63 characters with lowercase letters, numbers, and hyphens. Do not start or end with a hyphen." };
  }
  const context = await getOwnerStore(input.storeId);
  if (context.error || !context.user || !context.store) return { success: false, message: context.error ?? "Unable to verify this store." };
  const { data: duplicate } = await context.supabase.from("stores").select("id").eq("slug", slug).neq("id", input.storeId).maybeSingle();
  if (duplicate) return { success: false, message: "That Vendbaze address is already in use. Try another one." };
  const { error } = await context.supabase.from("stores").update({ slug, updated_at: new Date().toISOString() }).eq("id", input.storeId).eq("merchant_id", context.user.id);
  if (error) return { success: false, message: "Unable to update your Vendbaze storefront address." };
  revalidatePath("/dashboard/settings/domains");
  revalidatePath("/dashboard/stores");
  return { success: true, message: "Your Vendbaze storefront address has been updated.", slug };
}

export async function connectCustomDomain(input: { storeId: string; hostname: string }) {
  const hostname = normalizeDomain(input.hostname);
  if (!validDomain(hostname)) return { success: false, message: "Enter a valid domain, such as shop.yourbrand.com." };
  const context = await getOwnerStore(input.storeId);
  if (context.error || !context.user || !context.store) return { success: false, message: context.error ?? "Unable to verify this store." };
  if (!context.customDomainsAllowed) return { success: false, message: "Custom domains are not included in your current plan. Upgrade your plan to use this feature." };
  if (hostname === "vendbaze.com" || hostname.endsWith(".vendbaze.com")) return { success: false, message: "Use a domain you own. Vendbaze subdomains cannot be connected as custom domains." };
  if (context.store.custom_domain && context.store.custom_domain !== hostname) return { success: false, message: "Remove the currently connected domain before adding another one." };
  try {
    const config = getCloudflareConfig();
    if (!config) throw new Error("Custom domain integration is not configured. Add CLOUDFLARE_API_TOKEN and CLOUDFLARE_ZONE_ID to your server environment.");
    let hostnameRecord: CloudflareHostname;
    if (context.store.cloudflare_custom_hostname_id) {
      const existing = await cloudflareRequest<CloudflareHostname>(`/zones/${config.zoneId}/custom_hostnames/${context.store.cloudflare_custom_hostname_id}`);
      hostnameRecord = existing.result!;
      if (hostnameRecord.hostname !== hostname) {
        throw new Error("The existing Cloudflare hostname does not match the domain you entered. Disconnect it before adding another domain.");
      }
      if (hostnameRecord.ssl?.method !== "http" && !hostnameIsActive(hostnameRecord)) {
        await cloudflareRequest<CloudflareHostname>(
          `/zones/${config.zoneId}/custom_hostnames/${context.store.cloudflare_custom_hostname_id}`,
          {
            method: "PATCH",
            body: JSON.stringify({ ssl: { method: "http", type: "dv", settings: { min_tls_version: "1.2", http2: "on", tls_1_3: "on" } } }),
          }
        );
        const refreshed = await cloudflareRequest<CloudflareHostname>(`/zones/${config.zoneId}/custom_hostnames/${context.store.cloudflare_custom_hostname_id}`);
        hostnameRecord = refreshed.result!;
      }
    } else {
      const created = await cloudflareRequest<CloudflareHostname>(`/zones/${config.zoneId}/custom_hostnames`, {
        method: "POST",
        body: JSON.stringify({ hostname, ssl: { method: "http", type: "dv", settings: { min_tls_version: "1.2", http2: "on", tls_1_3: "on" } } }),
      });
      hostnameRecord = created.result!;
    }
    if (hostnameRecord.hostname !== hostname) throw new Error("Cloudflare returned a different hostname than the one requested.");
    const { error } = await context.supabase.from("stores").update({
      custom_domain: hostname,
      custom_domain_status: hostnameIsActive(hostnameRecord) ? "active" : "pending",
      cloudflare_custom_hostname_id: hostnameRecord.id,
      custom_domain_verification: hostnameDnsInstructions(hostnameRecord),
      updated_at: new Date().toISOString(),
    }).eq("id", input.storeId).eq("merchant_id", context.user.id);
    if (error) throw new Error("Cloudflare accepted the hostname, but Vendbaze could not save its configuration. Please retry or contact support.");
    revalidatePath("/dashboard/settings/domains");
    return { success: true, message: hostnameIsActive(hostnameRecord) ? "Your custom domain is connected and active." : "Domain added. Add the CNAME record below at your registrar, then verify the connection.", domain: { ...hostnameRecord, cname_target: SAAS_CNAME_TARGET } };
  } catch (error) {
    return { success: false, message: error instanceof Error ? error.message : "Unable to connect this domain." };
  }
}

export async function refreshCustomDomainStatus(input: { storeId: string }) {
  const context = await getOwnerStore(input.storeId);
  if (context.error || !context.user || !context.store) return { success: false, message: context.error ?? "Unable to verify this store." };
  if (!context.store.cloudflare_custom_hostname_id) return { success: false, message: "No custom domain has been added yet." };
  try {
    const config = getCloudflareConfig();
    if (!config) throw new Error("Cloudflare custom hostname integration is not configured.");
    let result = await cloudflareRequest<CloudflareHostname>(`/zones/${config.zoneId}/custom_hostnames/${context.store.cloudflare_custom_hostname_id}`);
    let hostnameRecord = result.result!;

    if (hostnameRecord.hostname !== context.store.custom_domain) {
      throw new Error("The Cloudflare hostname does not match the domain saved for this store.");
    }

    const cnameReady = await hasExpectedCname(hostnameRecord.hostname, SAAS_CNAME_TARGET);

    // HTTP DCV is automatic once the customer's CNAME points to the Managed CNAME target.
    // Cloudflare requires a PATCH to resume/complete DCV when the hostname was created before DNS was changed.
    if (cnameReady && !hostnameIsActive(hostnameRecord)) {
      await cloudflareRequest<CloudflareHostname>(
        `/zones/${config.zoneId}/custom_hostnames/${context.store.cloudflare_custom_hostname_id}`,
        {
          method: "PATCH",
          body: JSON.stringify({ ssl: { method: "http", type: "dv", settings: { min_tls_version: "1.2", http2: "on", tls_1_3: "on" } } }),
        }
      );
      result = await cloudflareRequest<CloudflareHostname>(`/zones/${config.zoneId}/custom_hostnames/${context.store.cloudflare_custom_hostname_id}`);
      hostnameRecord = result.result!;
    }

    const status = hostnameIsActive(hostnameRecord) ? "active" : "pending";
    const { error } = await context.supabase.from("stores").update({
      custom_domain_status: status,
      custom_domain_verification: hostnameDnsInstructions(hostnameRecord),
      updated_at: new Date().toISOString(),
    }).eq("id", input.storeId).eq("merchant_id", context.user.id);
    if (error) throw new Error("Unable to update the domain status in Vendbaze.");
    revalidatePath("/dashboard/settings/domains");

    let message = "Your domain is connected and SSL is active.";
    if (!cnameReady) message = "We haven't detected the required CNAME record yet. Check the DNS details below and try again after saving the record at your registrar.";
    else if (!hostnameIsActive(hostnameRecord)) message = "CNAME detected! Cloudflare is preparing your SSL certificate. Please wait a few minutes, then verify again.";
    return { success: true, message, domain: { ...hostnameRecord, cname_target: SAAS_CNAME_TARGET } };
  } catch (error) {
    return { success: false, message: error instanceof Error ? error.message : "Unable to check domain status." };
  }
}

export async function disconnectCustomDomain(input: { storeId: string }) {
  const context = await getOwnerStore(input.storeId);
  if (context.error || !context.user || !context.store) return { success: false, message: context.error ?? "Unable to verify this store." };
  try {
    if (context.store.cloudflare_custom_hostname_id) {
      const config = getCloudflareConfig();
      if (!config) throw new Error("Cloudflare custom hostname integration is not configured.");
      await cloudflareRequest<unknown>(`/zones/${config.zoneId}/custom_hostnames/${context.store.cloudflare_custom_hostname_id}`, { method: "DELETE" });
    }
    const { error } = await context.supabase.from("stores").update({ custom_domain: null, custom_domain_status: "disconnected", cloudflare_custom_hostname_id: null, custom_domain_verification: null, updated_at: new Date().toISOString() }).eq("id", input.storeId).eq("merchant_id", context.user.id);
    if (error) throw new Error("Cloudflare removed the hostname, but Vendbaze could not clear the saved domain. Please contact support.");
    revalidatePath("/dashboard/settings/domains");
    return { success: true, message: "Custom domain disconnected." };
  } catch (error) {
    return { success: false, message: error instanceof Error ? error.message : "Unable to disconnect this domain." };
  }
}
