"use client";

import { useEffect, useMemo, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft, ArrowUpRight, ChevronDown, ChevronUp, FileText,
  MessageCircle, Paperclip, Plus, Search, Send, X, BookOpen, HelpCircle,
  Clock3, CheckCircle2, AlertCircle, Image as ImageIcon,
} from "lucide-react";
import { createSupportTicket, replyToSupportTicket } from "./actions";
import { supportArticles, supportFaqs, type SupportArticle } from "./support-content";

export type SupportAttachment = {
  id: string;
  ticket_id: string;
  message_id: string;
  file_name: string;
  mime_type: string;
  file_size: number;
  storage_path: string;
  url: string | null;
};

export type SupportMessage = {
  id: string;
  ticket_id: string;
  sender_id: string | null;
  sender_type: "merchant" | "support";
  message: string;
  created_at: string;
  attachments?: SupportAttachment[];
};

export type SupportTicket = {
  id: string;
  ticket_number: number;
  subject: string;
  category: string;
  status: string;
  priority: string;
  created_at: string;
  updated_at: string;
  last_message_at: string;
  store_id: string | null;
};

type SupportClientProps = {
  initialTickets: SupportTicket[];
  initialMessages: SupportMessage[];
  merchantName: string;
};

const CATEGORY_LABELS: Record<string, string> = {
  store_setup: "Store setup", products: "Products", orders: "Orders",
  store_design: "Storefront / design", billing: "Payments & billing",
  domains: "Domains", account: "Account", technical: "Technical issue",
  vendtag: "VendTag", other: "Other",
};
const STATUS_LABELS: Record<string, string> = {
  open: "Open", in_progress: "In progress", awaiting_reply: "Awaiting your reply",
  resolved: "Resolved", closed: "Closed",
};
const STATUS_STYLES: Record<string, string> = {
  open: "bg-[#FFF0E9] text-[#C84A20]",
  in_progress: "bg-[#EAF2FF] text-[#3568B7]",
  awaiting_reply: "bg-[#FFF6DF] text-[#966800]",
  resolved: "bg-[#E1FAED] text-[#218653]",
  closed: "bg-[#F1F1F1] text-[#777777]",
};
const SUPPORT_CATEGORIES = [
  ["store_setup", "Store setup"], ["products", "Products"], ["orders", "Orders"],
  ["store_design", "Storefront / design"], ["billing", "Payments & billing"],
  ["domains", "Domains"], ["account", "Account"], ["technical", "Bug / technical issue"],
  ["vendtag", "VendTag"], ["other", "Other"],
];
const MAX_ATTACHMENTS = 5;
const MAX_ATTACHMENT_SIZE = 10 * 1024 * 1024;
const ACCEPTED_ATTACHMENTS = ".jpg,.jpeg,.png,.webp,.gif,.pdf,.txt,.zip";

function formatDate(value: string, includeTime = false) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-NG", includeTime
    ? { day: "2-digit", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }
    : { day: "2-digit", month: "short", year: "numeric" }).format(date);
}
function formatRelative(value: string) {
  const date = new Date(value);
  const now = Date.now();
  const diff = Math.max(0, now - date.getTime());
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(value);
}
function humanFileSize(size: number) {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}
function statusLabel(status: string) {
  return STATUS_LABELS[status] ?? status.replace(/_/g, " ");
}
function articleIcon(category: string) {
  if (category === "Products") return "products";
  if (category === "Orders") return "orders";
  if (category === "Store design") return "design";
  return "article";
}

export default function SupportClient({ initialTickets, initialMessages, merchantName }: SupportClientProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [createCategory, setCreateCategory] = useState("");
  const [faqCollapsed, setFaqCollapsed] = useState(false);
  const [articlesCollapsed, setArticlesCollapsed] = useState(false);
  const [faqSearch, setFaqSearch] = useState("");
  const [expandedFaq, setExpandedFaq] = useState<string | null>(null);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [isNewTicketOpen, setIsNewTicketOpen] = useState(false);
  const [selectedArticle, setSelectedArticle] = useState<SupportArticle | null>(null);
  const [toast, setToast] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();
  const createFormRef = useRef<HTMLFormElement | null>(null);
  const replyFormRef = useRef<HTMLFormElement | null>(null);

  const tickets = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return [...initialTickets]
      .filter((ticket) => statusFilter === "all" || ticket.status === statusFilter)
      .filter((ticket) => !needle || ticket.subject.toLowerCase().includes(needle) || String(ticket.ticket_number).includes(needle) || `vb-${ticket.ticket_number}`.includes(needle))
      .sort((a, b) => new Date(b.last_message_at).getTime() - new Date(a.last_message_at).getTime());
  }, [initialTickets, search, statusFilter]);

  const selectedTicket = initialTickets.find((ticket) => ticket.id === selectedTicketId) ?? null;
  const selectedMessages = selectedTicketId
    ? initialMessages.filter((message) => message.ticket_id === selectedTicketId).sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
    : [];
  const faqCategories = useMemo(() => Array.from(new Set(supportFaqs.map((faq) => faq.category))), []);
  const filteredFaqs = supportFaqs.filter((faq) => {
    const q = faqSearch.trim().toLowerCase();
    return !q || faq.question.toLowerCase().includes(q) || faq.answer.toLowerCase().includes(q) || faq.category.toLowerCase().includes(q);
  });

  function showToast(kind: "success" | "error", text: string) {
    setToast({ kind, text });
    window.setTimeout(() => setToast(null), 4500);
  }

  function validateFiles(files: FileList | null) {
    if (!files) return "";
    if (files.length > MAX_ATTACHMENTS) return `Attach up to ${MAX_ATTACHMENTS} files.`;
    for (const file of Array.from(files)) {
      if (file.size > MAX_ATTACHMENT_SIZE) return `${file.name} exceeds the 10 MB file limit.`;
      const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif", "application/pdf", "text/plain", "application/zip"];
      if (!allowed.includes(file.type)) return `${file.name} is not a supported file type.`;
    }
    return "";
  }

  function submitNewTicket(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = createFormRef.current;
    if (!form) return;
    if (!createCategory) {
      showToast("error", "Please select a ticket category.");
      return;
    }
    const fileInput = form.elements.namedItem("attachments") as HTMLInputElement | null;
    const fileError = validateFiles(fileInput?.files ?? null);
    if (fileError) { showToast("error", fileError); return; }
    const formData = new FormData(form);
    startTransition(async () => {
      const result = await createSupportTicket(formData);
      if (!result.success) { showToast("error", result.error ?? "Unable to create ticket."); return; }
      form.reset();
      setCreateCategory("");
      setIsNewTicketOpen(false);
      setSelectedTicketId(result.ticketId ?? null);
      showToast("success", `Ticket #VB-${result.ticketNumber} created successfully.`);
      router.refresh();
    });
  }

  function submitReply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedTicketId || !replyFormRef.current) return;
    const fileInput = replyFormRef.current.elements.namedItem("attachments") as HTMLInputElement | null;
    const fileError = validateFiles(fileInput?.files ?? null);
    if (fileError) { showToast("error", fileError); return; }
    const formData = new FormData(replyFormRef.current);
    formData.set("ticketId", selectedTicketId);
    startTransition(async () => {
      const result = await replyToSupportTicket(formData);
      if (!result.success) { showToast("error", result.error ?? "Unable to send reply."); return; }
      replyFormRef.current?.reset();
      showToast("success", "Your reply has been sent.");
      router.refresh();
    });
  }

  const bothBottomCollapsed = faqCollapsed && articlesCollapsed;

  return (
    <div className="flex min-h-[calc(100dvh-116px)] flex-col gap-5 pb-2">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-[#171717]">Support</h1>
          <p className="mt-1 max-w-[560px] text-[12px] leading-5 text-[#777777]">Get help with your store, account, or any issue you encounter.</p>
        </div>
        <button type="button" onClick={() => setIsNewTicketOpen(true)} className="inline-flex h-[36px] items-center gap-2 rounded-lg bg-[#F75221] px-3.5 text-[12px] font-semibold text-white transition hover:bg-[#E84618]">
          <Plus size={15} strokeWidth={2.2} /> New ticket
        </button>
      </header>

      <section className={`flex min-h-[340px] flex-1 flex-col overflow-hidden rounded-xl border border-[#EAEAEA] bg-white ${bothBottomCollapsed ? "min-h-[420px]" : ""}`} aria-label="Support tickets">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEEEEE] px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5">
            <h2 className="text-[13px] font-semibold text-[#222222]">Support tickets</h2>
            <span className="rounded-full bg-[#F5F5F5] px-2 py-0.5 text-[12px] font-medium text-[#777777]">{initialTickets.length}</span>
          </div>
          <div className="flex w-full items-center gap-2 sm:w-auto sm:flex-1 sm:justify-end">
            <label className="flex h-[36px] min-w-0 flex-1 items-center gap-2 rounded-lg border border-[#E8E8E8] px-3 sm:max-w-[320px]">
              <Search size={15} className="shrink-0 text-[#929292]" />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search tickets..." className="min-w-0 flex-1 bg-transparent text-[12px] text-[#222] outline-none placeholder:text-[#A0A0A0]" aria-label="Search tickets" />
            </label>
            <BrandDropdown
              value={statusFilter}
              onChange={setStatusFilter}
              options={[{ value: "all", label: "All tickets" }, ...Object.entries(STATUS_LABELS).map(([value, label]) => ({ value, label }))]}
              ariaLabel="Filter tickets by status"
              className="w-[164px] shrink-0"
            />
          </div>
        </div>
        <div className={`flex-1 overflow-auto ${bothBottomCollapsed ? "min-h-[320px]" : ""}`}>
          <table className="w-full min-w-[680px] border-collapse text-left">
            <thead className="sticky top-0 z-[1] bg-[#FAFAFA]">
              <tr className="border-b border-[#EEEEEE] text-[12px] font-medium uppercase tracking-[0.05em] text-[#8A8A8A]">
                <th className="px-4 py-3 font-medium sm:px-5">Ticket</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Last updated</th>
                <th className="w-8 px-3 py-3" />
              </tr>
            </thead>
            <tbody>
              {tickets.map((ticket) => (
                <tr key={ticket.id} onClick={() => setSelectedTicketId(ticket.id)} className="group cursor-pointer border-b border-[#F0F0F0] last:border-b-0 hover:bg-[#FCFCFC]">
                  <td className="px-4 py-3.5 sm:px-5">
                    <div className="max-w-[380px] truncate text-[12px] font-medium text-[#242424] group-hover:text-[#F75221]">{ticket.subject}</div>
                    <div className="mt-1 text-[12px] text-[#929292]">#VB-{ticket.ticket_number}</div>
                  </td>
                  <td className="px-4 py-3.5 text-[12px] text-[#656565]">{CATEGORY_LABELS[ticket.category] ?? ticket.category}</td>
                  <td className="px-4 py-3.5"><span className={`inline-flex whitespace-nowrap rounded-full px-2 py-1 text-[12px] font-medium ${STATUS_STYLES[ticket.status] ?? STATUS_STYLES.open}`}>{statusLabel(ticket.status)}</span></td>
                  <td className="px-4 py-3.5 text-[12px] text-[#777777]" title={formatDate(ticket.last_message_at, true)}>{formatRelative(ticket.last_message_at)}</td>
                  <td className="px-3 py-3.5 text-[#A1A1A1]"><ArrowUpRight size={14} className="transition group-hover:text-[#F75221]" /></td>
                </tr>
              ))}
              {tickets.length === 0 && (
                <tr><td colSpan={5} className="px-6 py-14 text-center">
                  <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#FFF0EB] text-[#F75221]"><MessageCircle size={19}/></div>
                  <p className="mt-3 text-[12px] font-semibold text-[#333333]">{initialTickets.length === 0 ? "No support tickets yet" : "No tickets match your search"}</p>
                  <p className="mx-auto mt-1 max-w-[320px] text-[12px] leading-5 text-[#888888]">{initialTickets.length === 0 ? "Create a ticket and our team will help you resolve your issue." : "Try a different keyword or change the status filter."}</p>
                  {initialTickets.length === 0 && <button type="button" onClick={() => setIsNewTicketOpen(true)} className="mt-3 text-[12px] font-semibold text-[#F75221] hover:underline">Create your first ticket</button>}
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-2">
        <section className={`flex min-h-0 flex-col overflow-hidden rounded-xl border border-[#EAEAEA] bg-white ${faqCollapsed ? "h-[52px]" : "h-[414px]"}`}>
          <button type="button" onClick={() => setFaqCollapsed((value) => !value)} aria-expanded={!faqCollapsed} className="flex min-h-[52px] w-full shrink-0 items-center justify-between gap-3 px-4 text-left sm:px-5">
            <span className="flex items-center gap-2 text-[13px] font-semibold text-[#222222]"><HelpCircle size={16} className="text-[#F75221]"/> Frequently asked questions <span className="rounded-full bg-[#F5F5F5] px-2 py-0.5 text-[12px] font-medium text-[#777777]">{supportFaqs.length}</span></span>
            {faqCollapsed ? <ChevronUp size={17} className="text-[#777777]"/> : <ChevronDown size={17} className="text-[#777777]"/>}
          </button>
          {!faqCollapsed && <div className="flex min-h-0 flex-1 flex-col border-t border-[#EEEEEE]">
            <div className="shrink-0 px-4 py-3 sm:px-5">
              <label className="flex h-[34px] items-center gap-2 rounded-lg border border-[#EAEAEA] px-3"><Search size={14} className="text-[#999999]"/><input value={faqSearch} onChange={(event) => setFaqSearch(event.target.value)} placeholder="Search FAQs" className="min-w-0 flex-1 bg-transparent text-[12px] outline-none placeholder:text-[#999999]"/></label>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-3 sm:px-5">
              {faqCategories.map((category) => {
                const categoryItems = filteredFaqs.filter((faq) => faq.category === category);
                if (!categoryItems.length) return null;
                return <div key={category} className="mb-3 last:mb-0">
                  <p className="mb-1.5 text-[12px] font-semibold uppercase tracking-[0.06em] text-[#999999]">{category}</p>
                  {categoryItems.map((faq) => <div key={faq.id} className="border-b border-[#F0F0F0] last:border-b-0">
                    <button type="button" onClick={() => setExpandedFaq((current) => current === faq.id ? null : faq.id)} className="flex w-full items-center justify-between gap-3 py-2.5 text-left text-[12px] font-medium text-[#333333] hover:text-[#F75221]">
                      <span>{faq.question}</span>{expandedFaq === faq.id ? <ChevronUp size={14} className="shrink-0 text-[#999999]"/> : <ChevronDown size={14} className="shrink-0 text-[#999999]"/>}
                    </button>
                    {expandedFaq === faq.id && <p className="pb-3 pr-3 text-[12px] leading-[1.7] text-[#777777]">{faq.answer}</p>}
                  </div>)}
                </div>;
              })}
              {filteredFaqs.length === 0 && <p className="py-8 text-center text-[12px] text-[#888888]">No FAQs found for that search.</p>}
            </div>
          </div>}
        </section>

        <section className={`flex min-h-0 flex-col overflow-hidden rounded-xl border border-[#EAEAEA] bg-white ${articlesCollapsed ? "h-[52px]" : "h-[414px]"}`}>
          <button type="button" onClick={() => setArticlesCollapsed((value) => !value)} aria-expanded={!articlesCollapsed} className="flex min-h-[52px] w-full shrink-0 items-center justify-between gap-3 px-4 text-left sm:px-5">
            <span className="flex items-center gap-2 text-[13px] font-semibold text-[#222222]"><BookOpen size={16} className="text-[#F75221]"/> Tutorial articles <span className="rounded-full bg-[#F5F5F5] px-2 py-0.5 text-[12px] font-medium text-[#777777]">{supportArticles.length}</span></span>
            {articlesCollapsed ? <ChevronUp size={17} className="text-[#777777]"/> : <ChevronDown size={17} className="text-[#777777]"/>}
          </button>
          {!articlesCollapsed && <div className="min-h-0 flex-1 overflow-y-auto border-t border-[#EEEEEE]">
            <div className="p-3 sm:p-4">
              {supportArticles.map((article) => <button key={article.id} type="button" onClick={() => setSelectedArticle(article)} className="flex w-full items-start gap-3 rounded-lg px-2.5 py-3 text-left transition hover:bg-[#FAFAFA]">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FFF1EC] text-[#F75221]">
                  {articleIcon(article.category) === "orders" ? <MessageCircle size={16}/> : articleIcon(article.category) === "products" ? <ImageIcon size={16}/> : <FileText size={16}/>}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[12px] font-semibold text-[#303030]">{article.title}</span>
                  <span className="mt-1 block line-clamp-2 text-[12px] leading-[1.6] text-[#888888]">{article.summary}</span>
                  <span className="mt-1.5 flex items-center gap-1.5 text-[12px] text-[#999999]"><Clock3 size={11}/>{article.readMinutes} min read <span className="mx-0.5">·</span>{article.category}</span>
                </span>
                <ArrowUpRight size={14} className="mt-1 shrink-0 text-[#A1A1A1]"/>
              </button>)}
            </div>
          </div>}
        </section>
      </div>


      {/* Create-ticket drawer */}
      <DrawerOverlay open={isNewTicketOpen} onClose={() => setIsNewTicketOpen(false)}>
        <section role="dialog" aria-modal="true" aria-label="Create support ticket" className="absolute inset-y-0 right-0 flex w-full flex-col bg-white shadow-2xl sm:max-w-[520px]">
          <div className="flex h-[64px] shrink-0 items-center justify-between border-b border-[#EEEEEE] px-5">
            <div className="flex items-center gap-3"><button type="button" onClick={() => setIsNewTicketOpen(false)} className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-[#F5F5F5] sm:hidden" aria-label="Close"><ArrowLeft size={17}/></button><h2 className="text-[15px] font-semibold text-[#222222]">Create support ticket</h2></div>
            <button type="button" onClick={() => setIsNewTicketOpen(false)} className="hidden h-8 w-8 items-center justify-center rounded-lg text-[#777777] hover:bg-[#F5F5F5] sm:flex" aria-label="Close"><X size={17}/></button>
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-5">
            <p className="mb-5 text-[12px] leading-5 text-[#777777]">Tell us what you need help with. Include details and screenshots so we can assist you faster.</p>
            <form ref={createFormRef} onSubmit={submitNewTicket} className="space-y-4">
              <div><label htmlFor="support-subject" className="mb-1.5 block text-[12px] font-medium text-[#333333]">Subject <span className="text-[#F75221]">*</span></label><input id="support-subject" name="subject" required minLength={3} maxLength={160} placeholder="Briefly describe the issue" className="h-[38px] w-full rounded-lg border border-[#E6E6E6] px-3 text-[12px] outline-none focus:border-[#F75221]"/></div>
              <div><label htmlFor="support-category" className="mb-1.5 block text-[12px] font-medium text-[#333333]">Category <span className="text-[#F75221]">*</span></label><BrandDropdown
                name="category"
                value={createCategory}
                onChange={setCreateCategory}
                options={SUPPORT_CATEGORIES.map(([value, label]) => ({ value, label }))}
                placeholder="Select a category"
                required
                ariaLabel="Ticket category"
                className="w-full"
              /></div>
              <div><label htmlFor="support-message" className="mb-1.5 block text-[12px] font-medium text-[#333333]">Message <span className="text-[#F75221]">*</span></label><textarea id="support-message" name="message" required maxLength={10000} rows={6} placeholder="Describe the issue, what you were trying to do, and what happened..." className="w-full resize-y rounded-lg border border-[#E6E6E6] px-3 py-2.5 text-[12px] leading-5 outline-none focus:border-[#F75221]"/></div>
              <div><label htmlFor="support-files" className="mb-1.5 block text-[12px] font-medium text-[#333333]">Attachments <span className="font-normal text-[#999999]">(optional)</span></label><input id="support-files" name="attachments" type="file" multiple accept={ACCEPTED_ATTACHMENTS} className="block w-full text-[12px] text-[#777777] file:mr-3 file:rounded-md file:border-0 file:bg-[#F5F5F5] file:px-3 file:py-2 file:text-[12px] file:font-medium file:text-[#444444] hover:file:bg-[#EEEEEE]"/><p className="mt-1.5 text-[12px] text-[#999999]">Up to 5 files, 10 MB each. Images, PDF, text and ZIP files.</p></div>
              <div className="rounded-lg bg-[#FAFAFA] p-3 text-[12px] leading-5 text-[#777777]">Please don't attach passwords, private keys, or payment card details.</div>
            </form>
          </div>
          <div className="flex shrink-0 gap-2 border-t border-[#EEEEEE] px-5 py-4"><button type="button" onClick={() => setIsNewTicketOpen(false)} className="h-[36px] flex-1 rounded-lg border border-[#E6E6E6] text-[12px] font-medium text-[#555555] hover:bg-[#FAFAFA]">Cancel</button><button type="button" onClick={() => createFormRef.current?.requestSubmit()} disabled={isPending} className="h-[36px] flex-1 rounded-lg bg-[#F75221] text-[12px] font-semibold text-white hover:bg-[#E84618] disabled:cursor-not-allowed disabled:opacity-60">{isPending ? "Submitting..." : "Submit ticket"}</button></div>
        </section>
      </DrawerOverlay>

      {/* Ticket conversation drawer */}
      <DrawerOverlay open={Boolean(selectedTicket)} onClose={() => setSelectedTicketId(null)}>
        {selectedTicket && <section role="dialog" aria-modal="true" aria-label={`Ticket VB-${selectedTicket.ticket_number}`} className="absolute inset-y-0 right-0 flex w-full flex-col bg-white shadow-2xl sm:max-w-[520px]">
          <div className="flex h-[64px] shrink-0 items-center justify-between border-b border-[#EEEEEE] px-4 sm:px-5">
            <div className="flex min-w-0 items-center gap-2.5"><button type="button" onClick={() => setSelectedTicketId(null)} className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-[#F5F5F5] sm:hidden" aria-label="Close ticket"><ArrowLeft size={17}/></button><div className="min-w-0"><h2 className="truncate text-[14px] font-semibold text-[#222222]">{selectedTicket.subject}</h2><p className="mt-0.5 text-[12px] text-[#999999]">Ticket #VB-{selectedTicket.ticket_number}</p></div></div>
            <button type="button" onClick={() => setSelectedTicketId(null)} className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#777777] hover:bg-[#F5F5F5] sm:flex" aria-label="Close ticket"><X size={17}/></button>
          </div>
          <div className="shrink-0 border-b border-[#EEEEEE] px-5 py-3">
            <div className="flex flex-wrap items-center gap-2"><span className={`rounded-full px-2 py-1 text-[12px] font-medium ${STATUS_STYLES[selectedTicket.status] ?? STATUS_STYLES.open}`}>{statusLabel(selectedTicket.status)}</span><span className="rounded-full bg-[#F5F5F5] px-2 py-1 text-[12px] text-[#777777]">{CATEGORY_LABELS[selectedTicket.category] ?? selectedTicket.category}</span></div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-[#999999]"><span>Created {formatDate(selectedTicket.created_at)}</span><span>Updated {formatDate(selectedTicket.last_message_at, true)}</span></div>
          </div>
          <div className="flex-1 overflow-y-auto bg-[#FAFAFA] px-4 py-4 sm:px-5">
            {selectedMessages.length === 0 && <div className="py-8 text-center text-[12px] text-[#888888]">No messages in this ticket yet.</div>}
            {selectedMessages.map((message, index) => {
              const isSupport = message.sender_type === "support";
              return <div key={message.id} className={`mb-4 flex ${isSupport ? "justify-start" : "justify-end"}`}>
                <div className={`max-w-[88%] rounded-xl border px-3.5 py-3 ${isSupport ? "border-[#E8E8E8] bg-white" : "border-[#FBD2C4] bg-[#FFF4EF]"}`}>
                  <div className="mb-1.5 flex items-center gap-2"><span className="text-[12px] font-semibold text-[#444444]">{isSupport ? "Vendbaze Support" : index === 0 ? merchantName : "You"}</span><span className="text-[12px] text-[#999999]">{formatDate(message.created_at, true)}</span></div>
                  <p className="whitespace-pre-wrap break-words text-[12px] leading-[1.7] text-[#555555]">{message.message}</p>
                  {!!message.attachments?.length && <div className="mt-2 space-y-1.5">{message.attachments.map((attachment) => <a key={attachment.id} href={attachment.url ?? undefined} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-lg border border-[#EAEAEA] bg-white px-2.5 py-2 text-[12px] text-[#555555] hover:border-[#F75221]">
                    {attachment.mime_type.startsWith("image/") ? <ImageIcon size={14} className="text-[#F75221]"/> : <FileText size={14} className="text-[#F75221]"/>}<span className="min-w-0 flex-1 truncate">{attachment.file_name}</span><span className="shrink-0 text-[#999999]">{humanFileSize(attachment.file_size)}</span>
                  </a>)}</div>}
                </div>
              </div>;
            })}
            {selectedTicket.status === "closed" && <div className="mx-auto my-2 max-w-sm rounded-lg border border-[#E5E5E5] bg-white p-3 text-center text-[12px] leading-5 text-[#888888]">This ticket is closed. If you still need help, create a new ticket.</div>}
          </div>
          <div className="shrink-0 border-t border-[#EEEEEE] bg-white px-4 py-3 sm:px-5">
            {selectedTicket.status !== "closed" ? <form ref={replyFormRef} onSubmit={submitReply} className="space-y-2.5">
              <textarea name="message" rows={3} maxLength={10000} placeholder="Write a reply..." className="w-full resize-none rounded-lg border border-[#E5E5E5] px-3 py-2.5 text-[12px] leading-5 outline-none focus:border-[#F75221]"/>
              <div className="flex items-center justify-between gap-2"><label className="flex min-w-0 cursor-pointer items-center gap-1.5 text-[12px] text-[#777777] hover:text-[#F75221]"><Paperclip size={14}/><span>Attach files</span><input name="attachments" type="file" multiple accept={ACCEPTED_ATTACHMENTS} className="sr-only"/></label><button type="submit" disabled={isPending} className="inline-flex h-[34px] items-center gap-1.5 rounded-lg bg-[#F75221] px-3 text-[12px] font-semibold text-white hover:bg-[#E84618] disabled:opacity-60"><Send size={13}/>{isPending ? "Sending..." : "Send reply"}</button></div>
              <p className="text-[9px] text-[#A0A0A0]">Up to 5 attachments, 10 MB each.</p>
            </form> : null}
          </div>
        </section>}
      </DrawerOverlay>


      {/* Tutorial reader */}
      <DrawerOverlay open={Boolean(selectedArticle)} onClose={() => setSelectedArticle(null)}>
        {selectedArticle && <section role="dialog" aria-modal="true" aria-label={selectedArticle.title} className="absolute inset-y-0 right-0 flex w-full flex-col bg-white shadow-2xl sm:max-w-[680px]">
          <div className="flex h-[64px] shrink-0 items-center justify-between border-b border-[#EEEEEE] px-5"><button type="button" onClick={() => setSelectedArticle(null)} className="inline-flex items-center gap-2 text-[12px] font-medium text-[#777777] hover:text-[#F75221]"><ArrowLeft size={15}/> Back to Support</button><button type="button" onClick={() => setSelectedArticle(null)} className="flex h-8 w-8 items-center justify-center rounded-lg text-[#777777] hover:bg-[#F5F5F5]" aria-label="Close article"><X size={16}/></button></div>
          <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-8">
            <div className="mb-4 flex flex-wrap items-center gap-2"><span className="rounded-full bg-[#FFF0EB] px-2 py-1 text-[12px] font-medium text-[#C84A20]">{selectedArticle.category}</span><span className="inline-flex items-center gap-1 text-[12px] text-[#999999]"><Clock3 size={12}/>{selectedArticle.readMinutes} min read</span></div>
            <h2 className="text-[22px] font-semibold leading-tight tracking-[-0.02em] text-[#222222]">{selectedArticle.title}</h2><p className="mt-2 text-[12px] leading-6 text-[#777777]">{selectedArticle.summary}</p>
            <div className="mt-6 space-y-6">{selectedArticle.sections.map((section, index) => <article key={`${selectedArticle.id}-${index}`}><h3 className="mb-2 text-[14px] font-semibold text-[#333333]">{section.heading}</h3>{(section.paragraphs ?? []).map((paragraph, pIndex) => <p key={pIndex} className="mb-2 text-[12px] leading-[1.85] text-[#666666]">{paragraph}</p>)}{section.steps && <ol className="mt-2 space-y-2 pl-4 text-[12px] leading-[1.8] text-[#666666]">{section.steps.map((step, stepIndex) => <li key={stepIndex} className="list-decimal pl-1">{step}</li>)}</ol>}{section.note && <div className="mt-3 rounded-lg border border-[#F3E3D9] bg-[#FFF8F4] px-3 py-2.5 text-[12px] leading-[1.8] text-[#8A624F]">{section.note}</div>}</article>)}</div>
            <div className="mt-8 rounded-xl border border-[#EAEAEA] p-4"><p className="text-[12px] font-semibold text-[#333333]">Still need help?</p><p className="mt-1 text-[12px] leading-5 text-[#888888]">Create a support ticket and include any details that can help us understand the issue.</p><button type="button" onClick={() => { setSelectedArticle(null); setIsNewTicketOpen(true); }} className="mt-3 inline-flex h-[34px] items-center gap-1.5 rounded-lg bg-[#F75221] px-3 text-[12px] font-semibold text-white hover:bg-[#E84618]">Create support ticket <ArrowUpRight size={13}/></button></div>
          </div>
        </section>}
      </DrawerOverlay>

      {toast && <div className={`fixed right-4 top-[72px] z-[150] flex max-w-[calc(100vw-32px)] items-center gap-2 rounded-lg px-3 py-2.5 text-[12px] shadow-lg ${toast.kind === "success" ? "bg-[#E1FAED] text-[#155A39]" : "bg-[#FFEBEB] text-[#8D2525]"}`} role="status"><span>{toast.kind === "success" ? <CheckCircle2 size={15}/> : <AlertCircle size={15}/>}</span><span>{toast.text}</span></div>}
    </div>
  );
}

type BrandDropdownOption = { value: string; label: string };

function BrandDropdown({
  value,
  onChange,
  options,
  placeholder,
  ariaLabel,
  className = "",
  name,
  required = false,
}: {
  value: string;
  onChange: (value: string) => void;
  options: BrandDropdownOption[];
  placeholder?: string;
  ariaLabel: string;
  className?: string;
  name?: string;
  required?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value);

  return (
    <div className={`relative ${className}`} onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
    }}>
      {name && <input type="hidden" name={name} value={value} required={required} />}
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={(event) => {
          if (event.key === "Escape") { event.stopPropagation(); setOpen(false); }
          if (event.key === "ArrowDown") { event.preventDefault(); setOpen(true); }
        }}
        className="flex h-[36px] w-full items-center justify-between gap-2 rounded-lg border border-[#E8E8E8] bg-white px-3 text-left text-[12px] text-[#444444] outline-none transition hover:border-[#D5D5D5] focus:border-[#F75221]"
      >
        <span className={selected ? "truncate" : "truncate text-[#999999]"}>{selected?.label ?? placeholder ?? "Select an option"}</span>
        <ChevronDown size={14} className={`shrink-0 text-[#888888] transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div role="listbox" aria-label={ariaLabel} className="absolute left-0 top-[calc(100%+6px)] z-[130] max-h-[240px] w-full overflow-y-auto rounded-lg border border-[#E8E8E8] bg-white p-1 shadow-[0_8px_24px_rgba(0,0,0,0.12)]">
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              role="option"
              aria-selected={value === option.value}
              onClick={() => { onChange(option.value); setOpen(false); }}
              className={`flex min-h-[34px] w-full items-center justify-between rounded-md px-2.5 text-left text-[12px] transition hover:bg-[#FFF3EE] hover:text-[#F75221] ${value === option.value ? "bg-[#FFF0E9] font-medium text-[#F75221]" : "text-[#444444]"}`}
            >
              {option.label}
              {value === option.value && <span className="text-[#F75221]">✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function DrawerOverlay({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  return <div className={`fixed inset-0 z-[110] ${open ? "pointer-events-auto" : "pointer-events-none"}`} aria-hidden={!open}>
    <button type="button" aria-label="Close panel" tabIndex={open ? 0 : -1} onClick={onClose} className={`absolute inset-0 bg-black/35 transition-opacity ${open ? "opacity-100" : "opacity-0"}`}/>
    <div className={`absolute inset-y-0 right-0 w-full transition-transform duration-300 ease-out ${open ? "translate-x-0" : "translate-x-full"}`}>{children}</div>
  </div>;
}
