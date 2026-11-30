
"use client";

import { useState } from "react";
import {
  ArrowRight,
  Check,
  CreditCard,
  MoreHorizontal,
  Package,
  Pencil,
  Radio,
  Smartphone,
  Tag,
  Watch,
  X,
  Zap,
} from "lucide-react";
import VendTagRequestModal from "./vendtag-request-modal";

type VendTag = {
  id: string;
  name: string;
  product: "VendTag Band" | "VendTag Card" | "VendTag Key";
  reference: string;
  status: "Active" | "Deactivated";
  destinationType: string;
  destinationLabel: string;
  destinationUrl: string;
  activatedAt: string;
};

const initialTags: VendTag[] = [
  {
    id: "demo-vendtag-1",
    name: "My Business VendTag",
    product: "VendTag Band",
    reference: "VT-••••-4821",
    status: "Active",
    destinationType: "storefront",
    destinationLabel: "Store homepage",
    destinationUrl: "https://yourstore.vendbaze.com",
    activatedAt: "Recently activated",
  },
];

const destinationOptions = [
  {
    value: "storefront",
    label: "Store homepage",
    url: "https://yourstore.vendbaze.com",
  },
  {
    value: "products",
    label: "All products",
    url: "https://yourstore.vendbaze.com/products",
  },
  {
    value: "whatsapp",
    label: "WhatsApp",
    url: "https://wa.me/2348000000000",
  },
];

function TagArtwork({ product }: { product: VendTag["product"] }) {
  if (product === "VendTag Card") {
    return (
      <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-2xl bg-[#f5f1ee]">
        <div className="absolute h-44 w-44 rounded-full bg-white/80 blur-2xl" />
        <div className="relative flex aspect-[1.58/1] w-[76%] rotate-[-8deg] flex-col justify-between rounded-2xl border border-[#e9e9e9] bg-white p-5 shadow-[0_22px_45px_rgba(0,0,0,0.16)]">
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-lg bg-[#f75221]" />
            <span className="text-[12px] font-bold tracking-tight text-[#242424]">
              vendbaze
            </span>
          </div>
          <div className="flex items-end justify-between">
            <div className="space-y-1.5">
              <div className="h-1.5 w-20 rounded-full bg-[#303030]" />
              <div className="h-1 w-12 rounded-full bg-[#dedede]" />
            </div>
            <Radio size={24} strokeWidth={1.5} className="text-[#777777]" />
          </div>
        </div>
      </div>
    );
  }

  if (product === "VendTag Key") {
    return (
      <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-2xl bg-[#f5f1ee]">
        <div className="absolute h-44 w-44 rounded-full bg-white/80 blur-2xl" />
        <div className="relative flex rotate-[-8deg] flex-col items-center">
          <div className="h-12 w-12 rounded-full border-[8px] border-[#333333] bg-transparent shadow-sm" />
          <div className="-mt-1 flex h-[104px] w-[82px] items-center justify-center rounded-[22px] border border-[#454545] bg-gradient-to-br from-[#414141] to-[#171717] shadow-[0_18px_32px_rgba(0,0,0,0.22)]">
            <Radio size={29} strokeWidth={1.5} className="text-white/85" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-2xl bg-[#f5f1ee]">
      <div className="absolute h-44 w-44 rounded-full bg-white/80 blur-2xl" />
      <div className="relative flex h-[190px] w-[126px] rotate-[28deg] items-center justify-center rounded-[68px] border-[17px] border-[#242424] bg-transparent shadow-[0_20px_35px_rgba(0,0,0,0.2)]">
        <div className="flex h-[58px] w-[58px] items-center justify-center rounded-full border border-white/10 bg-gradient-to-br from-[#444444] to-[#252525]">
          <Radio size={23} strokeWidth={1.5} className="text-white/75" />
        </div>
      </div>
      <div className="absolute bottom-4 right-4 rounded-full border border-white/70 bg-white/80 px-3 py-1.5 text-[12px] font-medium text-[#666666] backdrop-blur">
        NFC enabled
      </div>
    </div>
  );
}

function ModalShell({
  title,
  description,
  onClose,
  children,
}: {
  title: string;
  description: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-[440px] overflow-hidden rounded-2xl border border-[#eeeeee] bg-white shadow-[0_24px_80px_rgba(0,0,0,0.2)]">
        <div className="flex items-start justify-between border-b border-[#eeeeee] px-5 py-4">
          <div className="space-y-1">
            <h3 className="text-[16px] font-semibold text-[#202020]">
              {title}
            </h3>
            <p className="text-[12px] leading-5 text-[#858585]">
              {description}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#777777] transition hover:bg-[#f5f5f5] hover:text-[#222222]"
          >
            <X size={17} />
          </button>
        </div>
        <div className="space-y-4 p-5">{children}</div>
      </div>
    </div>
  );
}

export default function MyVendTagClient() {
  const [tags, setTags] = useState<VendTag[]>(initialTags);
  const [isRequestOpen, setIsRequestOpen] = useState(false);
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [editingTag, setEditingTag] = useState<VendTag | null>(null);
  const [renamingTag, setRenamingTag] = useState<VendTag | null>(null);
  const [nameDraft, setNameDraft] = useState("");
  const [destinationDraft, setDestinationDraft] = useState("storefront");
  const [notice, setNotice] = useState("");

  const activeTags = tags.filter((tag) => tag.status === "Active");

  const selectedDestination = destinationOptions.find(
    (option) => option.value === destinationDraft,
  );

  function saveTagName() {
    if (!renamingTag || !nameDraft.trim()) return;

    setTags((current) =>
      current.map((tag) =>
        tag.id === renamingTag.id
          ? { ...tag, name: nameDraft.trim() }
          : tag,
      ),
    );

    setRenamingTag(null);
    setNotice("VendTag name updated.");
  }

  function saveDestination() {
    if (!editingTag || !selectedDestination) return;

    setTags((current) =>
      current.map((tag) =>
        tag.id === editingTag.id
          ? {
              ...tag,
              destinationType: selectedDestination.value,
              destinationLabel: selectedDestination.label,
              destinationUrl: selectedDestination.url,
            }
          : tag,
      ),
    );

    setEditingTag(null);
    setNotice("Destination updated.");
  }

  function toggleTagStatus(tag: VendTag) {
    setTags((current) =>
      current.map((item) =>
        item.id === tag.id
          ? {
              ...item,
              status:
                item.status === "Active" ? "Deactivated" : "Active",
            }
          : item,
      ),
    );

    setActiveMenu(null);

    setNotice(
      tag.status === "Active"
        ? "VendTag deactivated in this preview."
        : "VendTag reactivated in this preview.",
    );
  }

  return (
    <>
      <main className="min-h-dvh">
        <div className="mx-auto max-w-[1180px] space-y-7">

          {/* Page heading */}
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div className="space-y-1">
              <h1 className="text-[22px] font-semibold tracking-[-0.7px] text-[#202020]">
                My VendTag
              </h1>
              <p className="text-[12px] leading-6 text-[#858585]">
                Manage your NFC tags, update where they take customers and keep
                your business one tap away.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsRequestOpen(true)}
              className="inline-flex h-10 w-fit items-center justify-center gap-2 rounded-lg bg-[#f75221] px-5 text-[12px] font-semibold text-white transition hover:bg-[#e84618]"
            >
              <Zap size={15} />
              Request another VendTag
            </button>
          </div>

          {/* Hero */}
          <section className="relative overflow-hidden rounded-2xl border border-[#f0e6e1] bg-[#fff8f4]">
            <div className="grid items-center gap-5 px-5 py-6 sm:px-8 sm:py-8 lg:grid-cols-[1fr_0.9fr] lg:px-10">
              <div className="relative z-10 max-w-[520px] space-y-4">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#f2d6ca] bg-white/75 px-3 py-1.5 text-[12px] font-medium text-[#a94a2b]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#2c9868]" />
                  {activeTags.length} active{" "}
                  {activeTags.length === 1 ? "VendTag" : "VendTags"}
                </div>

                <div className="space-y-2">
                  <h2 className="max-w-[470px] text-[30px] font-semibold leading-[1.13] tracking-[-1.2px] text-[#171717] sm:text-[38px]">
                    Your business,
                    <br />
                    one tap away.
                  </h2>
                  <p className="max-w-[440px] text-[12px] leading-6 text-[#77716e] sm:text-[14px]">
                    Your VendTag is ready to connect customers to your business.
                    Manage its destination or request another tag for a new
                    touchpoint.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#f0e2dc] bg-white/75 px-3 py-2 text-[12px] text-[#555555]">
                    <Radio size={14} className="text-[#f75221]" />
                    NFC enabled
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#f0e2dc] bg-white/75 px-3 py-2 text-[12px] text-[#555555]">
                    <Smartphone size={14} className="text-[#f75221]" />
                    Tap to connect
                  </span>
                </div>
              </div>

              <div className="relative mx-auto h-[230px] w-full max-w-[390px] sm:h-[270px]">
                <div className="absolute inset-8 rounded-full bg-[#f7dfd3] blur-3xl" />

                <div className="absolute left-[7%] top-[25%] h-[145px] w-[110px] rotate-[-18deg] rounded-2xl border border-white/80 bg-white/65 shadow-[0_15px_35px_rgba(0,0,0,0.07)]" />

                <div className="absolute left-1/2 top-[8%] z-10 h-[175px] w-[116px] -translate-x-1/2 rotate-[13deg] rounded-[62px] border-[15px] border-[#242424] shadow-[0_22px_40px_rgba(0,0,0,0.2)]">
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/10 bg-[#343434]">
                      <Radio size={21} className="text-white/75" />
                    </div>
                  </div>
                </div>

                <div className="absolute bottom-[7%] right-[6%] flex h-[90px] w-[90px] rotate-[12deg] items-center justify-center rounded-2xl border border-white/80 bg-white/75 shadow-[0_15px_35px_rgba(0,0,0,0.07)]">
                  <Zap size={27} className="text-[#f75221]" />
                </div>
              </div>
            </div>
          </section>

          {/* Tag management */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="space-y-1">
                <h2 className="text-[17px] font-semibold tracking-[-0.3px] text-[#202020]">
                  Your tags
                </h2>
                <p className="text-[12px] leading-5 text-[#858585]">
                  Each VendTag has its own destination and can be managed
                  independently.
                </p>
              </div>

              <span className="shrink-0 text-[12px] text-[#999999]">
                {tags.length} {tags.length === 1 ? "tag" : "tags"}
              </span>
            </div>

            {tags.map((tag) => (
              <article
                key={tag.id}
                className="overflow-visible rounded-2xl border border-[#eeeeee] bg-white"
              >
                <div className="grid gap-0 md:grid-cols-[230px_1fr]">

                  {/* Product artwork */}
                  <div className="h-[205px] p-3 md:h-full">
                    <TagArtwork product={tag.product} />
                  </div>

                  <div className="min-w-0 space-y-4 p-4 sm:p-5">

                    {/* Tag heading and actions */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="truncate text-[15px] font-semibold text-[#222222]">
                            {tag.name}
                          </h3>

                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium ${
                              tag.status === "Active"
                                ? "bg-[#eaf8f0] text-[#267b50]"
                                : "bg-[#f7f7f7] text-[#777777]"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                tag.status === "Active"
                                  ? "bg-[#2c9868]"
                                  : "bg-[#999999]"
                              }`}
                            />
                            {tag.status}
                          </span>
                        </div>

                        <p className="text-[12px] text-[#888888]">
                          {tag.product} <span className="px-1">·</span>{" "}
                          {tag.reference}
                        </p>
                      </div>

                      <div className="relative shrink-0">
                        <button
                          type="button"
                          aria-label="VendTag actions"
                          onClick={() =>
                            setActiveMenu(
                              activeMenu === tag.id ? null : tag.id,
                            )
                          }
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-[#777777] transition hover:bg-[#f5f5f5]"
                        >
                          <MoreHorizontal size={19} />
                        </button>

                        {activeMenu === tag.id && (
                          <div className="absolute right-0 top-10 z-20 w-[190px] rounded-xl border border-[#eaeaea] bg-white p-1.5 shadow-[0_12px_35px_rgba(0,0,0,0.12)]">
                            <button
                              type="button"
                              onClick={() => {
                                setRenamingTag(tag);
                                setNameDraft(tag.name);
                                setActiveMenu(null);
                              }}
                              className="flex h-9 w-full items-center gap-2 rounded-lg px-3 text-left text-[12px] text-[#444444] hover:bg-[#f7f7f7]"
                            >
                              <Pencil size={14} />
                              Rename tag
                            </button>

                            <button
                              type="button"
                              onClick={() => toggleTagStatus(tag)}
                              className="flex h-9 w-full items-center gap-2 rounded-lg px-3 text-left text-[12px] text-[#444444] hover:bg-[#f7f7f7]"
                            >
                              {tag.status === "Active" ? (
                                <>
                                  <X size={14} />
                                  Deactivate tag
                                </>
                              ) : (
                                <>
                                  <Check size={14} />
                                  Reactivate tag
                                </>
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Tag information */}
                    <div className="grid gap-3 rounded-xl bg-[#fafafa] p-3 sm:grid-cols-2">
                      <div className="space-y-1">
                        <p className="text-[12px] font-medium text-[#999999]">
                          TAG REFERENCE
                        </p>
                        <p className="text-[12px] font-medium text-[#333333]">
                          {tag.reference}
                        </p>
                      </div>

                      <div className="space-y-1">
                        <p className="text-[12px] font-medium text-[#999999]">
                          ACTIVATION
                        </p>
                        <p className="text-[12px] font-medium text-[#333333]">
                          {tag.activatedAt}
                        </p>
                      </div>
                    </div>

                    {/* Destination */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[12px] font-medium text-[#777777]">
                          CURRENT DESTINATION
                        </p>

                        <button
                          type="button"
                          disabled={tag.status !== "Active"}
                          onClick={() => {
                            setEditingTag(tag);
                            setDestinationDraft(tag.destinationType);
                          }}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[12px] font-semibold text-[#f75221] transition hover:bg-[#fff1ec] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Pencil size={13} />
                          Change
                        </button>
                      </div>

                      <div className="min-w-0 rounded-xl border border-[#eeeeee] px-3 py-2.5">
                        <p className="text-[12px] font-medium text-[#333333]">
                          {tag.destinationLabel}
                        </p>
                        <p className="mt-1 break-all text-[12px] leading-5 text-[#888888]">
                          {tag.destinationUrl}
                        </p>
                      </div>
                    </div>

                    {/* Footer actions */}
                    <div className="flex flex-wrap items-center gap-2 border-t border-[#eeeeee] pt-3">
                      <button
                        type="button"
                        disabled={tag.status !== "Active"}
                        onClick={() => {
                          setEditingTag(tag);
                          setDestinationDraft(tag.destinationType);
                        }}
                        className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-[#f75221] px-4 text-[12px] font-semibold text-white transition hover:bg-[#e84618] disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        Manage destination
                        <ArrowRight size={14} />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setRenamingTag(tag);
                          setNameDraft(tag.name);
                        }}
                        className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-[#e8e8e8] px-4 text-[12px] font-semibold text-[#555555] transition hover:bg-[#f8f8f8]"
                      >
                        <Pencil size={13} />
                        Rename
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}

            {/* Add another tag */}
            <button
              type="button"
              onClick={() => setIsRequestOpen(true)}
              className="flex w-full items-center justify-between gap-4 rounded-2xl border border-dashed border-[#e6c9bd] bg-[#fffaf7] px-4 py-4 text-left transition hover:border-[#f75221] hover:bg-[#fff6f1] sm:px-5"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#fff0e9] text-[#f75221]">
                  <Tag size={18} />
                </div>

                <div className="space-y-0.5">
                  <p className="text-[12px] font-semibold text-[#292929]">
                    Add another VendTag
                  </p>
                  <p className="text-[12px] leading-5 text-[#888888]">
                    Get another tag for a different product, event or
                    touchpoint.
                  </p>
                </div>
              </div>

              <ArrowRight size={17} className="shrink-0 text-[#f75221]" />
            </button>
          </section>

          {/* Bottom CTA */}
          <section className="flex flex-col items-start justify-between gap-3 rounded-2xl bg-[#202020] px-5 py-5 sm:flex-row sm:items-center sm:px-7">
            <div className="space-y-1">
              <h2 className="text-[15px] font-semibold text-white">
                One business. More ways to connect.
              </h2>
              <p className="text-[12px] leading-5 text-white/60">
                Give each VendTag its own destination and reach customers at
                every touchpoint.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsRequestOpen(true)}
              className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#f75221] px-4 text-[12px] font-semibold text-white transition hover:bg-[#e84618]"
            >
              Request another
              <ArrowRight size={14} />
            </button>
          </section>
        </div>
      </main>

      {/* Toast */}
      {notice && (
        <div className="fixed right-5 top-5 z-[120] flex items-center gap-2 rounded-xl border border-[#d7f4e8] bg-[#e1faed] px-4 py-3 text-[12px] font-medium text-[#032311] shadow-lg">
          <Check size={15} className="text-[#2c9868]" />
          {notice}

          <button
            type="button"
            onClick={() => setNotice("")}
            aria-label="Dismiss notification"
            className="ml-2 text-[#47735b]"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Rename modal */}
      {renamingTag && (
        <ModalShell
          title="Rename VendTag"
          description="Give this tag a name that helps you identify where you use it."
          onClose={() => setRenamingTag(null)}
        >
          <div className="space-y-2">
            <label
              htmlFor="vendtag-name"
              className="text-[12px] font-medium text-[#555555]"
            >
              Tag name
            </label>

            <input
              id="vendtag-name"
              value={nameDraft}
              onChange={(event) => setNameDraft(event.target.value)}
              maxLength={50}
              className="h-10 w-full rounded-lg border border-[#e5e5e5] px-3 text-[12px] text-[#222222] outline-none transition placeholder:text-[#aaaaaa] focus:border-[#f75221]"
              placeholder="e.g. Store counter tag"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setRenamingTag(null)}
              className="h-9 rounded-lg border border-[#e8e8e8] px-4 text-[12px] font-semibold text-[#555555] hover:bg-[#f8f8f8]"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={saveTagName}
              disabled={!nameDraft.trim()}
              className="h-9 rounded-lg bg-[#f75221] px-4 text-[12px] font-semibold text-white hover:bg-[#e84618] disabled:opacity-50"
            >
              Save name
            </button>
          </div>
        </ModalShell>
      )}

      {/* Change destination modal */}
      {editingTag && (
        <ModalShell
          title="Change destination"
          description="Choose where this VendTag should take customers when they tap it."
          onClose={() => setEditingTag(null)}
        >
          <div className="space-y-2">
            <label className="text-[12px] font-medium text-[#555555]">
              Destination
            </label>

            <div className="space-y-2">
              {destinationOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setDestinationDraft(option.value)}
                  className={`flex w-full items-center justify-between rounded-xl border px-3 py-3 text-left transition ${
                    destinationDraft === option.value
                      ? "border-[#f75221] bg-[#fff7f3]"
                      : "border-[#eaeaea] hover:border-[#d8d8d8]"
                  }`}
                >
                  <span className="text-[12px] font-medium text-[#333333]">
                    {option.label}
                  </span>

                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                      destinationDraft === option.value
                        ? "border-[#f75221] bg-[#f75221] text-white"
                        : "border-[#d5d5d5] text-transparent"
                    }`}
                  >
                    <Check size={12} />
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[12px] font-medium text-[#555555]">
              Destination URL
            </label>

            <div className="min-h-10 rounded-lg border border-[#e7e7e7] bg-[#fafafa] px-3 py-2.5 text-[12px] leading-5 text-[#666666]">
              <span className="break-all">
                {selectedDestination?.url ?? "Select a destination"}
              </span>
            </div>

            <p className="text-[12px] leading-5 text-[#999999]">
              This URL is generated from your store settings and cannot be
              edited here.
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setEditingTag(null)}
              className="h-9 rounded-lg border border-[#e8e8e8] px-4 text-[12px] font-semibold text-[#555555] hover:bg-[#f8f8f8]"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={saveDestination}
              disabled={!selectedDestination}
              className="h-9 rounded-lg bg-[#f75221] px-4 text-[12px] font-semibold text-white hover:bg-[#e84618] disabled:opacity-50"
            >
              Save destination
            </button>
          </div>
        </ModalShell>
      )}

      {/* Existing request flow */}
      <VendTagRequestModal
        open={isRequestOpen}
        onClose={() => setIsRequestOpen(false)}
      />
    </>
  );
}
