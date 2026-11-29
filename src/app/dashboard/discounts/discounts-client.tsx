
"use client";

import { useEffect, useMemo, useState, useTransition, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ArrowDown, ArrowUp, CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Eye, Loader2, Pencil, Plus, Search, Tag, X } from "lucide-react";
import { applyPriceAdjustment, createDiscountCode, revertPriceAdjustment, setDiscountCodeStatus, updateDiscountCode, type DiscountInput } from "./actions";

export type DiscountRecord = {
  id: string; name: string; code: string; discount_type: "percentage" | "fixed"; discount_value: number | string;
  applies_to: "all" | "selected"; product_ids: string[]; usage_limit: number | null; usage_count: number;
  starts_at: string | null; ends_at: string | null; status: string; created_at: string;
};
export type PriceAdjustmentItem = { id: string; adjustment_id: string; entity_type: "product" | "variant"; entity_id: string; price_field: "price" | "sale_price"; old_price: number | string; new_price: number | string; restored_at: string | null; label: string };
export type PriceAdjustmentRecord = {
  id: string; name: string; adjustment_direction: "drop" | "increase"; adjustment_type: "percentage" | "fixed";
  adjustment_value: number | string; status: "applied" | "reverted"; affected_count: number; applied_at: string; reverted_at: string | null; created_at: string;
};
export type DiscountProduct = { id: string; name: string; price: number | string; sale_price: number | string | null; status: string };
type Variant = { id: string; product_id: string; name: string; price: number | string | null; sale_price: number | string | null };
type Props = { currency: string; codes: DiscountRecord[]; adjustments: PriceAdjustmentRecord[]; adjustmentItems: PriceAdjustmentItem[]; products: DiscountProduct[]; variants: Variant[] };
type Tab = "all" | "codes" | "adjustments";
type Row = ({ kind: "code" } & DiscountRecord) | ({ kind: "adjustment" } & PriceAdjustmentRecord);

function money(value: number | string, currency: string) {
  const amount = Number(value);
  try { return new Intl.NumberFormat("en-NG", { style: "currency", currency, maximumFractionDigits: 2 }).format(amount); }
  catch { return `${currency} ${amount.toLocaleString("en-NG")}`; }
}
function date(value: string | null) { return value ? new Date(value).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" }) : "No end date"; }
function amountLabel(type: string, value: number | string, currency: string) { return type === "percentage" ? `${Number(value)}%` : money(value, currency); }
function statusForCode(code: DiscountRecord) {
  if (code.status === "inactive" || code.status === "draft") return code.status === "draft" ? "Draft" : "Inactive";
  const now = Date.now();
  if (code.starts_at && new Date(code.starts_at).getTime() > now) return "Scheduled";
  if (code.ends_at && new Date(code.ends_at).getTime() < now) return "Expired";
  if (code.usage_limit !== null && code.usage_count >= code.usage_limit) return "Used up";
  return "Active";
}
function downloadCsv(rows: Row[], currency: string) {
  const header = ["Name", "Type", "Code", "Value", "Applies to", "Usage", "Status", "Created"];
  const lines = rows.map((row) => row.kind === "code"
    ? [row.name, "Discount code", row.code, amountLabel(row.discount_type, row.discount_value, currency), row.applies_to === "all" ? "All products" : `${row.product_ids.length} products`, `${row.usage_count}/${row.usage_limit ?? "Unlimited"}`, statusForCode(row), row.created_at]
    : [row.name, "Price adjustment", "", `${row.adjustment_direction} ${amountLabel(row.adjustment_type, row.adjustment_value, currency)}`, "All products and variants", `${row.affected_count} prices`, row.status, row.created_at]);
  const csv = [header, ...lines].map((line) => line.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
  const link = document.createElement("a"); link.href = url; link.download = "vendbaze-discounts.csv"; link.click(); URL.revokeObjectURL(url);
}

export default function DiscountsClient({ currency, codes, adjustments, adjustmentItems, products, variants }: Props) {
  const [tab, setTab] = useState<Tab>("all");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selected, setSelected] = useState<string[]>([]);
  const [drawer, setDrawer] = useState<"create" | "detail" | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [kind, setKind] = useState<"code" | "adjustment">("code");
  const [isPending, startTransition] = useTransition();
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"percentage" | "fixed">("percentage");
  const [value, setValue] = useState("");
  const [appliesTo, setAppliesTo] = useState<"all" | "selected">("all");
  const [productIds, setProductIds] = useState<string[]>([]);
  const [usageLimit, setUsageLimit] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [direction, setDirection] = useState<"drop" | "increase">("drop");
  const [review, setReview] = useState(false);
  const [editingCodeId, setEditingCodeId] = useState<string | null>(null);

  const rows = useMemo<Row[]>(() => [
    ...(tab === "adjustments" ? [] : codes.map((row) => ({ ...row, kind: "code" as const }))),
    ...(tab === "codes" ? [] : adjustments.map((row) => ({ ...row, kind: "adjustment" as const }))),
  ].filter((row) => {
    const searchMatch = `${row.name} ${row.kind === "code" ? row.code : "price adjustment"}`.toLowerCase().includes(query.toLowerCase());
    const status = row.kind === "code" ? statusForCode(row) : row.status === "applied" ? "Applied" : "Reverted";
    return searchMatch && (statusFilter === "all" || status.toLowerCase() === statusFilter);
  }).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()), [codes, adjustments, tab, query, statusFilter]);

  const selectedRows = rows.filter((row) => selected.includes(row.id));
  const detailSelectedIndex = detailId ? selected.indexOf(detailId) : -1;
  const detailRow = [...codes.map((row) => ({ ...row, kind: "code" as const })), ...adjustments.map((row) => ({ ...row, kind: "adjustment" as const }))].find((row) => row.id === detailId);
  const activeCodes = codes.filter((row) => statusForCode(row) === "Active").length;
  const expiredCodes = codes.filter((row) => statusForCode(row) === "Expired").length;
  const pricePreview = useMemo(() => {
    const n = Number(value);
    if (!Number.isFinite(n) || n <= 0) return [] as { label: string; before: number; after: number }[];
    const change = (price: number | string | null) => {
      if (price === null) return null;
      const before = Number(price);
      const delta = discountType === "percentage" ? before * n / 100 : n;
      return { before, after: Math.max(0, Math.round((direction === "drop" ? before - delta : before + delta) * 100) / 100) };
    };
    return products.flatMap((product) => {
      const result: { label: string; before: number; after: number }[] = [];
      const base = change(product.price);
      if (base) result.push({ label: product.name, ...base });
      if (product.sale_price !== null) { const sale = change(product.sale_price); if (sale) result.push({ label: `${product.name} · Sale price`, ...sale }); }
      variants.filter((variant) => variant.product_id === product.id).forEach((variant) => {
        const variantPrice = change(variant.price);
        if (variantPrice) result.push({ label: `${product.name} · ${variant.name}`, ...variantPrice });
        if (variant.sale_price !== null) { const sale = change(variant.sale_price); if (sale) result.push({ label: `${product.name} · ${variant.name} · Sale price`, ...sale }); }
      });
      return result;
    });
  }, [value, discountType, direction, products, variants]);

  useEffect(() => {
    if (!drawer) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setDrawer(null); setDetailId(null); setReview(false); return; }
      if (drawer === "detail" && selected.length > 1 && detailSelectedIndex >= 0 && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
        event.preventDefault();
        const next = event.key === "ArrowLeft" ? (detailSelectedIndex - 1 + selected.length) % selected.length : (detailSelectedIndex + 1) % selected.length;
        setDetailId(selected[next]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => { document.body.style.overflow = previousOverflow; window.removeEventListener("keydown", onKeyDown); };
  }, [drawer, selected, detailSelectedIndex]);

  function resetForm() {
    setName(""); setCode(""); setValue(""); setDiscountType("percentage"); setAppliesTo("all"); setProductIds([]); setUsageLimit(""); setStartsAt(""); setEndsAt(""); setDirection("drop"); setReview(false); setEditingCodeId(null); setError("");
  }
  function closeDrawer() { setDrawer(null); setDetailId(null); setReview(false); }
  function openDetail(id: string) { setDetailId(id); setDrawer("detail"); }
  function startEditCode(row: DiscountRecord) {
    setEditingCodeId(row.id); setKind("code"); setName(row.name); setCode(row.code); setDiscountType(row.discount_type); setValue(String(row.discount_value)); setAppliesTo(row.applies_to); setProductIds(row.product_ids ?? []); setUsageLimit(row.usage_limit === null ? "" : String(row.usage_limit)); setStartsAt(row.starts_at ? localDateTime(row.starts_at) ?? "" : ""); setEndsAt(row.ends_at ? localDateTime(row.ends_at) ?? "" : ""); setDrawer("create"); setError("");
  }
  function submitCode() {
    setError("");
    const input: DiscountInput = { name, code, discountType, discountValue: Number(value), appliesTo, productIds, usageLimit: usageLimit ? Number(usageLimit) : null, startsAt: startsAt ? new Date(startsAt).toISOString() : null, endsAt: endsAt ? new Date(endsAt).toISOString() : null };
    startTransition(async () => {
      const result = editingCodeId ? await updateDiscountCode(editingCodeId, input) : await createDiscountCode(input);
      if (!result.success) { setError(result.error || "Unable to create discount code."); return; }
      setNotice(editingCodeId ? "Discount code updated successfully." : "Discount code created successfully.");
      closeDrawer(); resetForm(); window.location.reload();
    });
  }
  function submitAdjustment() {
    setError("");
    startTransition(async () => {
      const result = await applyPriceAdjustment({ name, direction, type: discountType, value: Number(value) });
      if (!result.success) { setError(result.error || "Unable to apply price adjustment."); return; }
      setNotice("Price adjustment applied successfully."); closeDrawer(); resetForm(); window.location.reload();
    });
  }
  function handleRevert(id: string) {
    if (!window.confirm("Revert this adjustment? All affected prices will be restored to their exact previous values. If any price has been manually changed since, the reversal will be blocked.")) return;
    startTransition(async () => {
      const result = await revertPriceAdjustment(id);
      if (!result.success) { setError(result.error || "Unable to revert adjustment."); return; }
      setNotice("Price adjustment reverted."); window.location.reload();
    });
  }
  function toggleSelected(id: string) { setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]); }
  function exportSelected() { downloadCsv(selectedRows, currency); }
  function bulkDeactivate() {
    const eligible = selectedRows.filter((row): row is Extract<Row, { kind: "code" }> => row.kind === "code" && statusForCode(row) === "Active");
    if (!eligible.length) { setError("Select at least one active discount code to deactivate."); return; }
    if (!window.confirm(`Deactivate ${eligible.length} discount code(s)?`)) return;
    startTransition(async () => { for (const row of eligible) await setDiscountCodeStatus(row.id, "inactive"); window.location.reload(); });
  }

  return <div className="relative min-w-0 pb-24 text-[#222] [&_*:focus]:outline-none [&_*:focus]:ring-0">
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div><h1 className="text-[22px] font-semibold tracking-[-0.03em]">Discounts</h1><p className="mt-1 text-[13px] text-[#777]">Create discount codes and manage your store-wide pricing.</p></div>
      <button onClick={() => { resetForm(); setKind("code"); setDrawer("create"); }} className="inline-flex h-9 items-center gap-2 rounded-md bg-[#F75221] px-4 text-[13px] font-semibold text-white transition hover:bg-[#E84618]"><Plus size={15}/> Create discount</button>
    </div>
    {notice && <div className="mb-4 flex items-center justify-between rounded-md border border-[#CDEBDD] bg-[#EAF9F1] px-3 py-2 text-[12px] text-[#17633D]">{notice}<button onClick={() => setNotice("")} aria-label="Dismiss"><X size={14}/></button></div>}
    {error && !drawer && <div className="mb-4 flex items-center justify-between rounded-md border border-[#F3D1D1] bg-[#FFF0F0] px-3 py-2 text-[12px] text-[#9B2424]">{error}<button onClick={() => setError("")} aria-label="Dismiss"><X size={14}/></button></div>}
    <div className="mb-5 grid grid-cols-1 gap-3 xl:grid-cols-4">
      <Summary label="Total discount codes" value={codes.length.toLocaleString()} />
      <Summary label="Active codes" value={activeCodes.toLocaleString()} />
      <Summary label="Expired codes" value={expiredCodes.toLocaleString()} />
      <Summary label="Price adjustments" value={adjustments.length.toLocaleString()} />
    </div>

    <div className="overflow-hidden rounded-xl border border-[#EAEAEA] bg-white">
      {/* Toolbar: search/status on the first mobile row, tabs on the second. */}
      <div className="flex flex-col gap-3 border-b border-[#EEEEEE] p-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:p-4">
        <div className="flex w-full min-w-0 items-center gap-2 sm:flex-1">
          <div className="relative min-w-0 flex-1 sm:max-w-[320px]">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#999]"/>
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search discounts" className="h-9 w-full rounded-lg border border-[#E5E5E5] bg-white pl-9 pr-3 text-[12px] outline-none transition focus:border-[#F75221]"/>
          </div>
          <BrandDropdown value={statusFilter} onChange={setStatusFilter} options={[{value:"all",label:"All statuses"},{value:"active",label:"Active"},{value:"scheduled",label:"Scheduled"},{value:"expired",label:"Expired"},{value:"inactive",label:"Inactive"},{value:"applied",label:"Applied"},{value:"reverted",label:"Reverted"}]} widthClass="w-[116px] sm:w-[148px]"/>
        </div>
        <div className="flex w-full min-w-0 justify-start sm:w-auto sm:shrink-0 sm:justify-end">
          <div className="flex max-w-full items-center gap-1 overflow-x-auto rounded-lg bg-[#F7F7F7] p-1">
            {([['all','All discounts'],['codes','Discount codes'],['adjustments','Price adjustments']] as [Tab,string][]).map(([id,label]) =>
              <button key={id} onClick={() => { setTab(id); setSelected([]); }} className={`whitespace-nowrap rounded-md px-2 py-2 text-[12px] font-medium transition sm:px-3 sm:text-[12px] ${tab === id ? "bg-white text-[#222222] shadow-sm" : "text-[#666] hover:text-[#222]"}`}>{label}</button>
            )}
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[980px] border-collapse text-left text-[12px]">
          <thead className="bg-[#FAFAFA] text-[12px] font-medium text-[#777]">
            <tr>
              <th className="w-11 px-4 py-3"><input aria-label="Select all discounts" type="checkbox" checked={rows.length > 0 && rows.every((row) => selected.includes(row.id))} onChange={(e) => setSelected(e.target.checked ? rows.map((row) => row.id) : [])} className="accent-[#F75221]"/></th>
              <th className="px-3 py-3">Discount</th><th className="px-3 py-3">Type</th><th className="px-3 py-3">Amount</th><th className="px-3 py-3">Applies to</th><th className="px-3 py-3">Usage / Prices</th><th className="px-3 py-3">Status</th><th className="px-3 py-3">Created</th><th className="w-12 px-3 py-3"/>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0F0F0]">
            {rows.map((row) => {
              const isSelected = selected.includes(row.id);
              const status = row.kind === "code" ? statusForCode(row) : row.status === "applied" ? "Applied" : "Reverted";
              return <tr key={`${row.kind}-${row.id}`} onClick={() => openDetail(row.id)} className={`cursor-pointer transition hover:bg-[#FAFAFA] ${isSelected ? "bg-[#FFF5F1]" : "bg-white"}`}>
                <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}><input type="checkbox" aria-label={`Select ${row.name}`} checked={isSelected} onChange={() => toggleSelected(row.id)} className="accent-[#F75221]"/></td>
                <td className="px-3 py-3"><div className="font-semibold text-[#292929]">{row.name}</div>{row.kind === "code" && <div className="mt-0.5 font-mono text-[12px] text-[#888]">{row.code}</div>}</td>
                <td className="px-3 py-3 text-[#666]">{row.kind === "code" ? "Discount code" : "Price adjustment"}</td>
                <td className="px-3 py-3 font-medium">{row.kind === "code" ? amountLabel(row.discount_type, row.discount_value, currency) : <span className="inline-flex items-center gap-1">{row.adjustment_direction === "drop" ? <ArrowDown size={13} className="text-[#D64A36]"/> : <ArrowUp size={13} className="text-[#21865A]"/>}{amountLabel(row.adjustment_type, row.adjustment_value, currency)}</span>}</td>
                <td className="px-3 py-3 text-[#666]">{row.kind === "code" ? row.applies_to === "all" ? "All products" : `${row.product_ids.length} products` : "All products & variants"}</td>
                <td className="px-3 py-3 text-[#666]">{row.kind === "code" ? `${row.usage_count} / ${row.usage_limit ?? "∞"}` : `${row.affected_count} prices`}</td>
                <td className="px-3 py-3"><Status value={status}/></td>
                <td className="px-3 py-3 text-[#777]">{date(row.created_at)}</td>
                <td className="px-3 py-3 text-[#999]"><ChevronRight size={15}/></td>
              </tr>;
            })}
          </tbody>
        </table>
        {!rows.length && <div className="flex min-h-[220px] flex-col items-center justify-center px-5 text-center"><div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#FFF0EB] text-[#F75221]"><Tag size={18}/></div><p className="text-[13px] font-semibold">No discounts found</p><p className="mt-1 text-[12px] text-[#888]">Create a discount code or apply a store-wide price adjustment.</p></div>}
      </div>
    </div>

    {selected.length > 0 && <div className="fixed bottom-6 left-1/2 z-40 flex w-max max-w-[calc(100vw-24px)] -translate-x-1/2 items-center justify-between gap-0 rounded-xl border border-[#333333] bg-[#1F1F1F] p-1 shadow-[0_8px_35px_rgba(0,0,0,0.3)] sm:gap-3 sm:pl-4 sm:pr-1"><span className="whitespace-nowrap px-2 text-[12px] font-medium text-white sm:text-[13px]">{selected.length}</span><span className="h-5 w-px bg-[#444444]"/><button type="button" disabled={!selectedRows.length} onClick={() => selectedRows[0] && openDetail(selectedRows[0].id)} className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-[12px] font-medium text-[#F75221] transition hover:bg-[#3A2923] disabled:cursor-not-allowed disabled:opacity-40 sm:gap-2 sm:px-3"><Eye size={14}/>View</button><button type="button" onClick={() => setSelected([])} className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-[12px] font-medium text-[#A3A3A3] transition hover:bg-[#333333] sm:gap-2 sm:px-3"><X size={14}/></button></div>}

    {drawer && <><button aria-label="Close drawer backdrop" onClick={closeDrawer} className="fixed inset-0 z-50 bg-black/35"/><aside className="fixed inset-y-0 right-0 z-[51] flex w-full max-w-[540px] flex-col bg-white shadow-2xl">
      <div className="flex min-h-[68px] shrink-0 items-center gap-3 border-b border-[#EEEEEE] px-5 py-3 sm:px-6">
        <button onClick={closeDrawer} aria-label="Close drawer" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#EAEAEA] text-[#666] transition hover:bg-[#F7F7F7]"><X size={17}/></button>
        <div className="min-w-0 flex-1"><h2 className="text-[16px] font-semibold">{drawer === "create" ? (review ? "Review price adjustment" : editingCodeId ? "Edit discount" : "Create discount") : "Discount details"}</h2><p className="mt-0.5 text-[12px] text-[#888]">{drawer === "create" ? "Manage promotions and product pricing" : "Review details and manage this discount"}</p></div>
        {drawer === "detail" && detailSelectedIndex >= 0 && selected.length > 1 && <div className="flex shrink-0 items-center gap-1"><button aria-label="Previous selected discount" title="Previous (←)" onClick={() => setDetailId(selected[(detailSelectedIndex - 1 + selected.length) % selected.length])} className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E7E7E7] text-[#444] transition hover:border-[#F75221] hover:bg-[#FFF0EB] hover:text-[#F75221]"><ChevronLeft size={16}/></button><span className="min-w-[42px] text-center text-[12px] text-[#888]">{detailSelectedIndex + 1}/{selected.length}</span><button aria-label="Next selected discount" title="Next (→)" onClick={() => setDetailId(selected[(detailSelectedIndex + 1) % selected.length])} className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E7E7E7] text-[#444] transition hover:border-[#F75221] hover:bg-[#FFF0EB] hover:text-[#F75221]"><ChevronRight size={16}/></button></div>}
      </div>

      {drawer === "create" ? <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
        {!review && <>
          <div className="mb-5 grid grid-cols-2 gap-2 rounded-lg bg-[#F7F7F7] p-1"><button onClick={() => { setKind("code"); setError(""); }} className={`h-9 rounded-md text-[12px] font-medium ${kind === "code" ? "bg-white text-[#F75221] shadow-sm" : "text-[#777]"}`}>Discount code</button><button onClick={() => { setKind("adjustment"); setError(""); }} className={`h-9 rounded-md text-[12px] font-medium ${kind === "adjustment" ? "bg-white text-[#F75221] shadow-sm" : "text-[#777]"}`}>Price adjustment</button></div>
          <Field label={kind === "code" ? "Discount name" : "Adjustment name"}><input value={name} onChange={(e) => setName(e.target.value)} placeholder={kind === "code" ? "e.g. Summer offer" : "e.g. End of month price drop"} className={inputClass}/></Field>
          {kind === "code" && <><Field label="Discount code"><div className="flex gap-2"><input value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/\s/g, ""))} placeholder="e.g. SAVE20" className={`${inputClass} font-mono uppercase`}/><button type="button" onClick={() => setCode(`VB${Math.random().toString(36).slice(2,8).toUpperCase()}`)} className="shrink-0 rounded-md border border-[#E5E5E5] px-3 text-[12px] font-medium hover:bg-[#FAFAFA]">Generate</button></div></Field></>}
          <Field label={kind === "code" ? "Discount value" : "Adjustment amount"}><div className="flex h-10 overflow-hidden rounded-md border border-[#E5E5E5] focus-within:border-[#F75221]"><input type="number" min="0" step="0.01" value={value} onChange={(e) => setValue(e.target.value)} placeholder="0" className="min-w-0 flex-1 px-3 text-[13px] outline-none"/><BrandDropdown value={discountType} onChange={(next) => setDiscountType(next as "percentage" | "fixed")} options={[{value:"percentage",label:"%"},{value:"fixed",label:"₦"}]} widthClass="w-[96px]" compact/></div>{discountType === "percentage" && <p className="mt-1 text-[12px] text-[#888]">Maximum 100%.</p>}</Field>
          {kind === "adjustment" && <><Field label="Price direction"><div className="grid grid-cols-2 gap-2"><button onClick={() => setDirection("drop")} className={`flex h-10 items-center justify-center gap-2 rounded-md border text-[12px] font-medium ${direction === "drop" ? "border-[#F75221] bg-[#FFF5F1] text-[#E94C20]" : "border-[#E5E5E5] text-[#666]"}`}><ArrowDown size={14}/> Price drop</button><button onClick={() => setDirection("increase")} className={`flex h-10 items-center justify-center gap-2 rounded-md border text-[12px] font-medium ${direction === "increase" ? "border-[#F75221] bg-[#FFF5F1] text-[#E94C20]" : "border-[#E5E5E5] text-[#666]"}`}><ArrowUp size={14}/> Price increase</button></div></Field><div className="rounded-md border border-[#EAEAEA] bg-[#FAFAFA] p-3"><p className="text-[12px] font-semibold">Scope of adjustment</p><p className="mt-1 text-[12px] leading-5 text-[#777]">Every product price and every variant price will be adjusted independently. Existing sale prices are also adjusted so all customer-visible prices stay consistent.</p><p className="mt-2 text-[12px] font-semibold">{pricePreview.length.toLocaleString()} price entries will be affected</p></div></>}
          {kind === "code" && <><Field label="Applies to"><BrandDropdown value={appliesTo} onChange={(next) => setAppliesTo(next as "all" | "selected")} options={[{value:"all",label:"All products"},{value:"selected",label:"Specific products"}]} widthClass="w-full"/></Field>{appliesTo === "selected" && <div className="mb-4 max-h-44 overflow-y-auto rounded-md border border-[#E5E5E5] p-2">{products.map((product) => <label key={product.id} className="flex cursor-pointer items-center gap-2 px-2 py-2 text-[12px] hover:bg-[#FAFAFA]"><input type="checkbox" checked={productIds.includes(product.id)} onChange={(e) => setProductIds((current) => e.target.checked ? [...current, product.id] : current.filter((id) => id !== product.id))} className="accent-[#F75221]"/><span>{product.name}</span></label>)}{!products.length && <p className="p-2 text-[12px] text-[#888]">No products available.</p>}</div>}<Field label="Usage limit (optional)"><input type="number" min="1" value={usageLimit} onChange={(e) => setUsageLimit(e.target.value)} placeholder="Unlimited" className={inputClass}/></Field><div className="grid grid-cols-2 gap-3"><Field label="Start date (optional)"><BrandDateTimePicker value={startsAt} onChange={setStartsAt} placeholder="Choose start date" align="left"/></Field><Field label="End date (optional)"><BrandDateTimePicker value={endsAt} onChange={setEndsAt} placeholder="Choose end date" align="right"/></Field></div></>}
          {error && <p className="mt-3 rounded-md bg-[#FFF0F0] px-3 py-2 text-[12px] text-[#A52B2B]">{error}</p>}
        </>}
        {review && <><div className="mb-4 rounded-lg border border-[#EAEAEA] p-4"><p className="text-[13px] font-semibold">{name}</p><p className="mt-1 text-[12px] text-[#777]">{direction === "drop" ? "Price drop" : "Price increase"} · {amountLabel(discountType, value, currency)}</p><p className="mt-3 text-[12px] text-[#555]">{pricePreview.length} price entries across {products.length} products and their variants.</p></div><div className="max-h-[48vh] overflow-auto rounded-lg border border-[#EAEAEA]"><table className="w-full text-left text-[12px]"><thead className="sticky top-0 bg-[#F8F8F8] text-[#777]"><tr><th className="px-3 py-2">Product / variant</th><th className="px-3 py-2">Before</th><th className="px-3 py-2">After</th></tr></thead><tbody className="divide-y divide-[#EEE]">{pricePreview.map((item, index) => <tr key={`${item.label}-${index}`}><td className="px-3 py-2 text-[#555]">{item.label}</td><td className="px-3 py-2 text-[#888]">{money(item.before, currency)}</td><td className="px-3 py-2 font-semibold text-[#222]">{money(item.after, currency)}</td></tr>)}</tbody></table></div><p className="mt-3 text-[12px] leading-5 text-[#888]">This will directly update regular product prices, variant prices and any existing sale prices. The previous values are stored so the adjustment can be reverted exactly.</p></>}
      </div> : <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
        {detailRow && <>{detailRow.kind === "code" ? <><div className="rounded-lg border border-[#EAEAEA] p-4"><div className="flex items-start justify-between gap-3"><div><p className="text-[15px] font-semibold">{detailRow.name}</p><p className="mt-1 font-mono text-[12px] text-[#888]">{detailRow.code}</p></div><Status value={statusForCode(detailRow)}/></div><p className="mt-4 text-[24px] font-semibold">{amountLabel(detailRow.discount_type, detailRow.discount_value, currency)} <span className="text-[12px] font-normal text-[#888]">off</span></p></div><DetailLine label="Applies to" value={detailRow.applies_to === "all" ? "All products" : `${detailRow.product_ids.length} selected products`}/><DetailLine label="Usage" value={`${detailRow.usage_count} used${detailRow.usage_limit ? ` of ${detailRow.usage_limit}` : " · Unlimited"}`}/><DetailLine label="Starts" value={date(detailRow.starts_at)}/><DetailLine label="Ends" value={date(detailRow.ends_at)}/><DetailLine label="Created" value={date(detailRow.created_at)}/><div className="mt-6 grid grid-cols-2 gap-2"><button type="button" onClick={() => startEditCode(detailRow)} className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-[#E5E5E5] px-3 text-[12px] font-medium text-[#444] transition hover:bg-[#F7F7F7]"><Pencil size={14}/>Edit</button><button disabled={isPending || statusForCode(detailRow) !== "Active"} onClick={() => startTransition(async () => { const result = await setDiscountCodeStatus(detailRow.id, "inactive"); if (!result.success) setError(result.error || "Unable to deactivate code."); else window.location.reload(); })} className="h-9 rounded-lg border border-[#E5E5E5] px-3 text-[12px] font-medium text-[#A33B2B] transition hover:bg-[#FFF5F1] disabled:opacity-40">Deactivate</button></div></> : <><div className="rounded-lg border border-[#EAEAEA] p-4"><div className="flex items-start justify-between gap-3"><div><p className="text-[15px] font-semibold">{detailRow.name}</p><p className="mt-1 text-[12px] text-[#888]">{detailRow.adjustment_direction === "drop" ? "Price drop" : "Price increase"}</p></div><Status value={detailRow.status === "applied" ? "Applied" : "Reverted"}/></div><p className="mt-4 text-[24px] font-semibold">{amountLabel(detailRow.adjustment_type, detailRow.adjustment_value, currency)}</p><p className="mt-1 text-[12px] text-[#888]">{detailRow.affected_count} individual price entries affected</p></div><DetailLine label="Applied" value={date(detailRow.applied_at)}/><DetailLine label="Reverted" value={date(detailRow.reverted_at)}/><DetailLine label="Created" value={date(detailRow.created_at)}/><div className="mt-5"><p className="mb-2 text-[12px] font-semibold">Affected prices</p><div className="max-h-[34vh] overflow-auto rounded-md border border-[#EAEAEA]"><table className="w-full text-left text-[12px]"><thead className="sticky top-0 bg-[#F8F8F8] text-[#777]"><tr><th className="px-3 py-2">Product / variant</th><th className="px-3 py-2">Field</th><th className="px-3 py-2">Before</th><th className="px-3 py-2">After</th></tr></thead><tbody className="divide-y divide-[#EEE]">{adjustmentItems.filter((item) => item.adjustment_id === detailRow.id).map((item) => <tr key={item.id}><td className="px-3 py-2 text-[#555]">{item.label}</td><td className="px-3 py-2 text-[#777]">{item.price_field === "sale_price" ? "Sale" : "Regular"}</td><td className="px-3 py-2 text-[#888]">{money(item.old_price, currency)}</td><td className="px-3 py-2 font-semibold">{money(item.new_price, currency)}</td></tr>)}</tbody></table></div></div>{detailRow.status === "applied" && <button disabled={isPending} onClick={() => handleRevert(detailRow.id)} className="mt-6 h-10 w-full rounded-md border border-[#E5E5E5] text-[12px] font-medium text-[#A33B2B] hover:bg-[#FFF5F1] disabled:opacity-50">Revert price adjustment</button>}</>}{error && <p className="mt-3 rounded-md bg-[#FFF0F0] px-3 py-2 text-[12px] text-[#A52B2B]">{error}</p>}</>}
      </div>}

      {drawer === "create" && <div className="flex shrink-0 items-center justify-between gap-3 border-t border-[#EEEEEE] px-5 py-4 sm:px-6"><button onClick={() => review ? setReview(false) : closeDrawer()} className="h-9 rounded-md border border-[#E5E5E5] px-4 text-[12px] font-medium hover:bg-[#FAFAFA]">{review ? "Back" : "Cancel"}</button>{review ? <button disabled={isPending || !pricePreview.length} onClick={submitAdjustment} className="inline-flex h-9 items-center gap-2 rounded-md bg-[#F75221] px-4 text-[12px] font-semibold text-white hover:bg-[#E84618] disabled:opacity-50">{isPending && <Loader2 size={14} className="animate-spin"/>}Apply adjustment</button> : <button disabled={isPending || !name.trim() || !value || Number(value) <= 0 || (kind === "code" && !code.trim())} onClick={() => { if (kind === "adjustment") { if (discountType === "percentage" && Number(value) > 100 && direction === "drop") { setError("A percentage price drop cannot exceed 100%."); return; } setReview(true); } else submitCode(); }} className="inline-flex h-9 items-center gap-2 rounded-md bg-[#F75221] px-4 text-[12px] font-semibold text-white hover:bg-[#E84618] disabled:opacity-50">{isPending && <Loader2 size={14} className="animate-spin"/>}{kind === "code" ? (editingCodeId ? "Save changes" : "Create discount") : "Review adjustment"}</button>}</div>}
    </aside></>}
  </div>;
}

const inputClass = "h-10 w-full rounded-md border border-[#E5E5E5] bg-white px-3 text-[12px] outline-none focus:border-[#F75221]";
function Field({ label, children }: { label: string; children: ReactNode }) { return <label className="mb-4 block"><span className="mb-1.5 block text-[12px] font-medium text-[#555]">{label}</span>{children}</label>; }
function Summary({ label, value }: { label: string; value: string }) { return <div className="rounded-xl border border-[#EAEAEA] bg-white p-1"><div className="rounded-lg bg-white px-3 pb-2 pt-3"><p className="text-[13px] font-semibold text-[#555555]">{label}</p></div><div className="rounded-lg bg-[#f7f7f7] px-3 py-3"><p className="text-[23px] font-semibold tracking-[-0.03em] text-[#222222] tabular-nums">{value}</p></div></div>; }
function Status({ value }: { value: string }) { const active = ["Active", "Applied"].includes(value); const muted = ["Reverted", "Inactive", "Expired", "Used up"].includes(value); return <span className={`inline-flex rounded-full px-2 py-1 text-[12px] font-medium ${active ? "bg-[#E8F7EF] text-[#287A4F]" : muted ? "bg-[#F1F1F1] text-[#777]" : "bg-[#FFF4E5] text-[#A76512]"}`}>{value}</span>; }
function DetailLine({ label, value }: { label: string; value: string }) { return <div className="flex items-center justify-between gap-4 border-b border-[#F0F0F0] py-3 text-[12px]"><span className="text-[#888]">{label}</span><span className="text-right font-medium text-[#444]">{value}</span></div>; }

const dropdownBase = "absolute z-[80] mt-1 max-h-64 overflow-y-auto rounded-lg border border-[#E7E7E7] bg-white p-1 shadow-[0_8px_28px_rgba(0,0,0,0.12)]";
type DropdownOption = { value: string; label: string };
function BrandDropdown({ value, onChange, options, widthClass = "w-full", compact = false }: { value: string; onChange: (value: string) => void; options: DropdownOption[]; widthClass?: string; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{top:number;left:number;width:number}>({top:0,left:0,width:0});
  const ref = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const current = options.find((option) => option.value === value) ?? options[0];
  const updatePosition = () => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    const width = rect.width;
    setMenuPos({top:rect.bottom+4,left:Math.max(8,Math.min(rect.left,window.innerWidth-width-8)),width});
  };
  useEffect(() => {
    if (!open) return;
    updatePosition();
    const handle = (event: MouseEvent) => { if (!ref.current?.contains(event.target as Node) && !menuRef.current?.contains(event.target as Node)) setOpen(false); };
    const key = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("resize", updatePosition); window.addEventListener("scroll", updatePosition, true);
    document.addEventListener("mousedown", handle); document.addEventListener("keydown", key);
    return () => { window.removeEventListener("resize", updatePosition); window.removeEventListener("scroll", updatePosition, true); document.removeEventListener("mousedown", handle); document.removeEventListener("keydown", key); };
  }, [open]);
  return <div ref={ref} className={`relative ${widthClass} shrink-0`}>
    <button type="button" aria-haspopup="listbox" aria-expanded={open} onClick={() => { if (!open) updatePosition(); setOpen((state) => !state); }} className={`flex ${compact ? "h-full min-h-10" : "h-9"} w-full items-center justify-between gap-2 rounded-lg border border-[#E5E5E5] ${compact ? "border-l-0 rounded-l-none bg-[#FFF5F1] px-3 text-[#F75221]" : "bg-white px-3 text-[#444]"} text-[12px] font-medium outline-none transition hover:border-[#F75221]`}>
      <span className="truncate">{current?.label ?? "Select"}</span><ChevronDown size={14} className={`shrink-0 text-[#888] transition ${open ? "rotate-180" : ""}`}/>
    </button>
    {open && typeof document !== "undefined" && createPortal(<div ref={menuRef} role="listbox" style={{position:"fixed",top:menuPos.top,left:menuPos.left,width:menuPos.width}} className={`${dropdownBase} z-[9999]`}>
      {options.map((option) => <button key={option.value} type="button" role="option" aria-selected={option.value === value} onClick={() => { onChange(option.value); setOpen(false); }} className={`flex w-full items-center justify-between rounded-md px-3 py-2.5 text-left text-[12px] transition ${option.value === value ? "bg-[#FFF0EB] font-medium text-[#F75221]" : "text-[#444] hover:bg-[#F7F7F7]"}`}><span>{option.label}</span>{option.value === value && <span className="ml-2 h-1.5 w-1.5 rounded-full bg-[#F75221]"/>}</button>)}
    </div>, document.body)}
  </div>;
}

function composeLocalDateTime(date: Date, hour: string, minute: string) {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate(), Number(hour), Number(minute));
  return `${next.getFullYear()}-${String(next.getMonth()+1).padStart(2,"0")}-${String(next.getDate()).padStart(2,"0")}T${String(next.getHours()).padStart(2,"0")}:${String(next.getMinutes()).padStart(2,"0")}`;
}
function localDateTime(value: string) {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Date(parsed.getTime() - parsed.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function BrandDateTimePicker({ value, onChange, placeholder, align = "left" }: { value: string; onChange: (value: string) => void; placeholder: string; align?: "left" | "right" }) {
  const [open, setOpen] = useState(false);
  const [calendarPos, setCalendarPos] = useState<{top:number;left:number}>({top:0,left:0});
  const ref = useRef<HTMLDivElement>(null);
  const calendarRef = useRef<HTMLDivElement>(null);
  const initial = value ? new Date(value) : new Date();
  const [month, setMonth] = useState(new Date(initial.getFullYear(), initial.getMonth(), 1));
  const [hour] = useState(String(initial.getHours()).padStart(2, "0"));
  const [minute] = useState(String(initial.getMinutes()).padStart(2, "0"));

  useEffect(() => {
    if (value) {
      const dateValue = new Date(value);
      setMonth(new Date(dateValue.getFullYear(), dateValue.getMonth(), 1));
    }
  }, [value]);

  const updatePosition = () => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;

    const width = Math.min(320, window.innerWidth - 48);
    const calendarHeight = calendarRef.current?.getBoundingClientRect().height ?? 340;
    const left = align === "right"
      ? Math.max(8, Math.min(rect.right - width, window.innerWidth - width - 8))
      : Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
    const top = Math.max(8, rect.top - calendarHeight - 8);

    setCalendarPos({ top, left });
  };

  useEffect(() => {
    if (!open) return;

    // Wait for the portal calendar to render so its actual height can be measured.
    const frame = requestAnimationFrame(updatePosition);

    const outside = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node) && !calendarRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    document.addEventListener("mousedown", outside);
    document.addEventListener("keydown", key);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
      document.removeEventListener("mousedown", outside);
      document.removeEventListener("keydown", key);
    };
  }, [open, align]);

  const selected = value ? new Date(value) : null;
  const startOffset = (new Date(month.getFullYear(), month.getMonth(), 1).getDay() + 6) % 7;
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const dateLabel = selected && !Number.isNaN(selected.getTime()) ? selected.toLocaleDateString("en-NG", {day:"numeric", month:"short", year:"numeric"}) : "";
  const commit = (day: number) => {
    const date = new Date(month.getFullYear(), month.getMonth(), day, Number(hour), Number(minute));
    onChange(composeLocalDateTime(date, hour, minute));
    setOpen(false);
  };

  return <div ref={ref} className="relative">
    <button type="button" onClick={() => { if (!open) updatePosition(); setOpen((state) => !state); }} className={`${inputClass} flex items-center justify-between gap-2 text-left transition hover:border-[#F75221]`}>
      <span className={`truncate ${value ? "text-[#444]" : "text-[#999]"}`}>{dateLabel || placeholder}</span>
      <CalendarDays size={15} className="shrink-0 text-[#F75221]"/>
    </button>
    {open && typeof document !== "undefined" && createPortal(
      <div ref={calendarRef} style={{position:"fixed",top:calendarPos.top,left:calendarPos.left,width:Math.min(320,window.innerWidth-48)}} className="z-[9999] rounded-xl border border-[#E7E7E7] bg-white p-3 shadow-[0_12px_36px_rgba(0,0,0,0.16)]">
        <div className="mb-3 flex items-center justify-between">
          <button type="button" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth()-1, 1))} className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#EAEAEA] text-[#555] hover:border-[#F75221] hover:bg-[#FFF0EB] hover:text-[#F75221]" aria-label="Previous month"><ChevronLeft size={15}/></button>
          <p className="text-[13px] font-semibold text-[#333]">{month.toLocaleString("en-NG", {month:"long",year:"numeric"})}</p>
          <button type="button" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth()+1, 1))} className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#EAEAEA] text-[#555] hover:border-[#F75221] hover:bg-[#FFF0EB] hover:text-[#F75221]" aria-label="Next month"><ChevronRight size={15}/></button>
        </div>
        <div className="mb-1 grid grid-cols-7 text-center text-[11px] font-medium text-[#888]">{["Mo","Tu","We","Th","Fr","Sa","Su"].map((day) => <span key={day} className="py-1">{day}</span>)}</div>
        <div className="grid grid-cols-7 gap-1">
          {Array.from({length: startOffset}, (_, index) => <span key={`blank-${index}`}/>)}
          {Array.from({length: days}, (_, index) => {
            const day = index+1;
            const isSelected = selected && selected.getFullYear() === month.getFullYear() && selected.getMonth() === month.getMonth() && selected.getDate() === day;
            return <button key={day} type="button" onClick={() => commit(day)} className={`flex h-8 items-center justify-center rounded-md text-[12px] transition ${isSelected ? "bg-[#F75221] font-semibold text-white" : "text-[#444] hover:bg-[#FFF0EB] hover:text-[#F75221]"}`}>{day}</button>;
          })}
        </div>
        {value && <button type="button" onClick={() => { onChange(""); setOpen(false); }} className="mt-3 border-t border-[#EEEEEE] pt-3 text-[12px] font-medium text-[#F75221] hover:underline">Clear date</button>}
      </div>,
      document.body
    )}
  </div>;
}
