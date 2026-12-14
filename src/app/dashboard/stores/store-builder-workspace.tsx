
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type {
  InputHTMLAttributes,
  ReactNode,
  TextareaHTMLAttributes,
} from "react";
import {
  Check,
  ChevronDown,
  Eye,
  Monitor,
  Smartphone,
  Tablet,
  Upload,
} from "lucide-react";

import type { StorefrontConfig } from "../../../lib/storefront/config";
import { normalizeStorefrontConfig } from "../../../lib/storefront/config";
import { removeStoreIcon, uploadStoreIcon, uploadStoreLogo } from "../settings/general/actions";

type Socials = {
  facebook: string | null;
  instagram: string | null;
  x: string | null;
  snapchat: string | null;
  tiktok: string | null;
};

type Props = {
  store: {
    id: string;
    name: string;
    slug: string;
    logoUrl: string | null;
    iconUrl: string | null;
    status: string;
    description: string | null;
    tagline: string | null;
    currency: string;
  };
  socials: Socials;
  initialConfig: unknown;
  initialTheme: "default" | "editorial";
  designExists: boolean;
};

type Viewport = "desktop" | "tablet" | "mobile";

type SelectOption = {
  label: string;
  value: string;
  previewFont?: string;
};

type SelectProps = {
  value: string | number;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
};

const widths: Record<Viewport, number> = {
  desktop: 1440,
  tablet: 768,
  mobile: 390,
};

const fonts = [
  "Plus Jakarta Sans",
  "Inter",
  "DM Sans",
  "Manrope",
  "Lato",
  "Poppins",
  "Roboto",
  "Playfair Display",
];

const colorPalette = [
  "#F75221", "#E84618", "#FF7A45", "#FFB199", "#171717",
  "#333333", "#555555", "#888888", "#FFFFFF", "#F5F5F5",
  "#E5E5E5", "#D4D4D4", "#2563EB", "#0D9488", "#16A34A",
  "#7C3AED", "#DB2777", "#CA8A04", "#92400E", "#1E3A8A",
];

const socialLabels: Record<keyof Socials, string> = {
  facebook: "Facebook",
  instagram: "Instagram",
  x: "X",
  snapchat: "Snapchat",
  tiktok: "TikTok",
};

function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="grid gap-1.5 text-[12px] font-medium text-[#444]">
      {label}
      {children}
    </label>
  );
}

function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`h-9 w-full rounded-md border border-[#e5e5e5] bg-white px-3 text-[12px] text-[#222] outline-none transition-colors placeholder:text-[#aaa] hover:border-[#ccc] focus:border-[#F75221] focus:ring-2 focus:ring-[#F75221]/10 ${props.className ?? ""}`}
    />
  );
}

function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={`min-h-20 w-full rounded-md border border-[#e5e5e5] bg-white p-3 text-[12px] text-[#222] outline-none transition-colors placeholder:text-[#aaa] hover:border-[#ccc] focus:border-[#F75221] focus:ring-2 focus:ring-[#F75221]/10 ${props.className ?? ""}`}
    />
  );
}

function Select({
  value,
  onChange,
  options,
  placeholder = "Select an option",
}: SelectProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selected = options.find(
    (option) => option.value === String(value)
  );

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className={`flex h-9 w-full items-center justify-between gap-3 rounded-md border bg-white px-3 text-left text-[12px] outline-none transition-all ${
          open
            ? "border-[#F75221] ring-2 ring-[#F75221]/10"
            : "border-[#e5e5e5] hover:border-[#ccc]"
        }`}
      >
        <span className={selected ? "truncate text-[#222]" : "truncate text-[#999]"}>
          {selected?.label ?? placeholder}
        </span>

        <ChevronDown
          size={15}
          className={`shrink-0 text-[#888] transition-transform ${
            open ? "rotate-180 text-[#F75221]" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute left-0 top-[calc(100%+6px)] z-[60] max-h-60 w-full overflow-y-auto rounded-lg border border-[#e8e8e8] bg-white p-1.5 shadow-[0_8px_28px_rgba(0,0,0,0.10)]"
        >
          {options.map((option) => {
            const isSelected = option.value === String(value);

            return (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
                className={`flex min-h-9 w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-left text-[12px] transition-colors ${
                  isSelected
                    ? "bg-[#FFF0EB] font-semibold text-[#F75221]"
                    : "text-[#444] hover:bg-[#f7f7f7]"
                }`}
              >
                <span className="min-w-0 truncate">{option.label}</span>

                <span
                  className="ml-auto shrink-0 text-[19px] leading-none text-[#777]"
                  style={option.previewFont ? { fontFamily: option.previewFont } : undefined}
                >
                  {option.previewFont ? "Aa" : null}
                </span>

                {isSelected && (
                  <Check size={14} className="shrink-0 text-[#F75221]" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ColorPicker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [hexValue, setHexValue] = useState(value);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setHexValue(value);
  }, [value]);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  function applyHex(input: string) {
    const normalized = input.startsWith("#") ? input : `#${input}`;

    if (/^#[0-9A-Fa-f]{6}$/.test(normalized)) {
      onChange(normalized.toUpperCase());
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label={`Choose ${label.toLowerCase()}`}
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className={`flex h-9 w-full items-center gap-2 rounded-md border bg-white px-2.5 transition-all ${
          open
            ? "border-[#F75221] ring-2 ring-[#F75221]/10"
            : "border-[#e5e5e5] hover:border-[#ccc]"
        }`}
      >
        <span
          className="h-5 w-5 shrink-0 rounded border border-black/10 shadow-sm"
          style={{ backgroundColor: value }}
        />

        <span className="flex-1 text-left text-[12px] uppercase text-[#444]">
          {value}
        </span>

        <ChevronDown
          size={14}
          className={`text-[#888] transition-transform ${
            open ? "rotate-180 text-[#F75221]" : ""
          }`}
        />
      </button>

      {open && (
        <div className="absolute right-0 top-[calc(100%+7px)] z-[70] w-[250px] max-w-[calc(100vw-40px)] rounded-xl border border-[#e8e8e8] bg-white p-3.5 shadow-[0_10px_32px_rgba(0,0,0,0.12)]">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-[12px] font-semibold text-[#222]">
              {label}
            </span>

            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-[12px] text-[#888] transition-colors hover:text-[#F75221]"
            >
              Done
            </button>
          </div>

          <div className="mb-3 grid grid-cols-5 gap-2">
            {colorPalette.map((color) => {
              const isSelected = value.toUpperCase() === color.toUpperCase();

              return (
                <button
                  key={color}
                  type="button"
                  aria-label={`Choose ${color}`}
                  aria-pressed={isSelected}
                  onClick={() => {
                    onChange(color);
                    setHexValue(color);
                  }}
                  className={`flex h-8 w-full items-center justify-center rounded-md border transition-all ${
                    isSelected
                      ? "border-[#F75221] ring-2 ring-[#F75221]/20"
                      : "border-black/10 hover:scale-105 hover:border-[#aaa]"
                  }`}
                  style={{ backgroundColor: color }}
                >
                  {isSelected && (
                    <Check
                      size={14}
                      className={
                        ["#FFFFFF", "#F5F5F5", "#E5E5E5", "#D4D4D4"].includes(color)
                          ? "text-[#333]"
                          : "text-white"
                      }
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Native custom color picker */}
          <div className="border-t border-[#eee] pt-3">
            <div className="mb-2 flex items-center justify-between">
              <label className="text-[10px] font-semibold uppercase tracking-wide text-[#888]">
                Custom color
              </label>

              <label className="relative flex h-7 cursor-pointer items-center gap-1.5 rounded-md border border-[#e5e5e5] px-2 text-[10px] font-medium text-[#555] transition-colors hover:border-[#F75221] hover:text-[#F75221]">
                <span
                  className="h-3.5 w-3.5 rounded border border-black/10"
                  style={{ backgroundColor: value }}
                />
                Pick color

                <input
                  type="color"
                  value={/^#[0-9A-Fa-f]{6}$/.test(value) ? value : "#F75221"}
                  onChange={(event) => {
                    const color = event.target.value.toUpperCase();
                    onChange(color);
                    setHexValue(color);
                  }}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  aria-label={`Choose custom ${label.toLowerCase()}`}
                />
              </label>
            </div>

            <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wide text-[#888]">
              HEX color
            </label>

            <div className="flex h-9 items-center gap-2 rounded-md border border-[#e5e5e5] px-2.5 focus-within:border-[#F75221] focus-within:ring-2 focus-within:ring-[#F75221]/10">
              <span
                className="h-5 w-5 shrink-0 rounded border border-black/10"
                style={{ backgroundColor: value }}
              />

              <input
                value={hexValue}
                onChange={(event) => {
                  const next = event.target.value.toUpperCase();
                  setHexValue(next);
                  applyHex(next);
                }}
                onBlur={() => setHexValue(value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    applyHex(hexValue);
                    setOpen(false);
                  }
                }}
                maxLength={7}
                spellCheck={false}
                aria-label={`${label} HEX value`}
                className="min-w-0 flex-1 bg-transparent text-[12px] uppercase text-[#333] outline-none"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function MyStoreWorkspace({
  store,
  socials,
  initialConfig,
  initialTheme,
  designExists,
}: Props) {
  const [config, setConfig] = useState<StorefrontConfig>(() =>
    normalizeStorefrontConfig(initialConfig)
  );

  const [storeLogoUrl, setStoreLogoUrl] = useState<string | null>(store.logoUrl);
  const [storeIconUrl, setStoreIconUrl] = useState<string | null>(store.iconUrl);
  const [viewport, setViewport] = useState<Viewport>("desktop");
  const [themeSlug, setThemeSlug] = useState<"default" | "editorial">(
    initialTheme
  );
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  const previewFrame = useRef<HTMLIFrameElement>(null);

  const socialOptions = useMemo(
    () =>
      Object.entries(socials).filter(
        (entry): entry is [keyof Socials, string] => Boolean(entry[1])
      ),
    [socials]
  );

  const update = <K extends keyof StorefrontConfig>(
    section: K,
    patch: Partial<StorefrontConfig[K]>
  ) => {
    setConfig((current) => {
      const updatedSection = Object.assign({}, current[section], patch);

      return {
        ...current,
        [section]: updatedSection,
      } as StorefrontConfig;
    });
  };

  async function publish() {
    if (saving || !designExists) return;

    setSaving(true);
    setNotice("");

    try {
      const response = await fetch("/api/storefront-design", {
        method: "PUT",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          storeId: store.id,
          config,
          publish: true,
          themeSlug,
        }),
      });

      const result = (await response.json()) as {
        error?: string;
        message?: string;
      };

      if (!response.ok) {
        throw new Error(result.error || "Unable to publish your storefront.");
      }

      setNotice(
        result.message || "Your storefront has been published successfully."
      );
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "Something went wrong while publishing."
      );
    } finally {
      setSaving(false);
    }
  }

  async function uploadImage(file: File, target: "logo" | "icon" | "hero") {
    setSaving(true);
    setNotice("");

    try {
      if (target === "logo" || target === "icon") {
        const form = new FormData();
        form.append(target === "logo" ? "logo" : "icon", file);
        const result = target === "logo"
          ? await uploadStoreLogo(store.id, form)
          : await uploadStoreIcon(store.id, form);

        if (!result.success) throw new Error(result.message);

        if (target === "logo") {
          setStoreLogoUrl(result.logoUrl ?? null);
          previewFrame.current?.contentWindow?.location.reload();
          setNotice("Store logo updated across Vendbaze.");
        } else {
          setStoreIconUrl(result.iconUrl ?? null);
          previewFrame.current?.contentWindow?.location.reload();
          setNotice("Store icon updated. It will be used as your storefront favicon.");
        }
      } else {
        const form = new FormData();
        form.append("file", file);
        form.append("storeId", store.id);
        form.append("target", "hero");
        const response = await fetch("/api/storefront-design/upload", {
          method: "POST",
          body: form,
        });
        const result = (await response.json()) as { url?: string; error?: string };
        if (!response.ok || !result.url) {
          throw new Error(result.error || "Image upload failed.");
        }
        update("homepage", { heroImage: result.url });
        setNotice("Image uploaded. Publish your storefront to make it live.");
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Image upload failed.");
    } finally {
      setSaving(false);
    }
  }

  async function clearStoreIcon() {
    setSaving(true);
    setNotice("");
    const result = await removeStoreIcon(store.id);
    setSaving(false);
    if (!result.success) {
      setNotice(result.message);
      return;
    }
    setStoreIconUrl(null);
    previewFrame.current?.contentWindow?.location.reload();
    setNotice("Store icon removed. Your store logo will be used as the favicon.");
  }

  const previewScale =
    viewport === "desktop" ? 0.56 : viewport === "tablet" ? 0.72 : 0.92;

  const previewHeight =
    viewport === "desktop" ? 780 : viewport === "tablet" ? 900 : 1000;

  useEffect(() => {
    const frame = previewFrame.current;
    const frameWindow = frame?.contentWindow;
    const frameDocument = frame?.contentDocument;

    frameWindow?.postMessage(
      {
        type: "VENDBAZE_PREVIEW_CONFIG",
        config,
        themeSlug,
      },
      window.location.origin
    );

    if (!frameDocument?.head || !frameDocument.body) return;

    const fontFamily = config.appearance.fontFamily || "Plus Jakarta Sans";
    const fontId = "vendbaze-preview-selected-font";
    const styleId = "vendbaze-preview-font-override";
    const fontUrl = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(fontFamily).replace(/%20/g, "+")}:wght@400;500;600;700&display=swap`;

    let fontLink = frameDocument.getElementById(fontId) as HTMLLinkElement | null;

    if (!fontLink) {
      fontLink = frameDocument.createElement("link");
      fontLink.id = fontId;
      fontLink.rel = "stylesheet";
      frameDocument.head.appendChild(fontLink);
    }

    if (fontLink.href !== fontUrl) fontLink.href = fontUrl;

    let fontStyle = frameDocument.getElementById(styleId) as HTMLStyleElement | null;

    if (!fontStyle) {
      fontStyle = frameDocument.createElement("style");
      fontStyle.id = styleId;
      frameDocument.head.appendChild(fontStyle);
    }

    fontStyle.textContent = `html, body, body *:not(svg):not(svg *) { font-family: "${fontFamily}", sans-serif !important; }`;
  }, [config, themeSlug]);

  return (
    <div className="flex h-[calc(100dvh-64px)] min-h-0 flex-col overflow-hidden bg-[#fafafa]">
      {/* Workspace header */}
      <div className="relative z-0 flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[#eaeaea] bg-white px-5 py-4">
        <div>
          <h1 className="text-[20px] font-semibold tracking-tight text-[#222]">
            My Store
          </h1>
          <p className="mt-1 text-[12px] text-[#777]">
            Customize how your storefront looks and how customers interact
            with it.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={`https://${store.slug}.vendbaze.com`}
            target="_blank"
            rel="noreferrer"
            className="flex h-9 items-center gap-2 rounded-md border border-[#e5e5e5] px-3 text-[12px] font-medium text-[#444] transition-colors hover:border-[#F75221] hover:text-[#F75221]"
          >
            <Eye size={14} />
            View store
          </a>

          <button
            type="button"
            disabled={saving || !designExists}
            onClick={() => void publish()}
            className="flex h-9 items-center justify-center gap-2 rounded-md bg-[#F75221] px-5 text-[12px] font-semibold text-white transition-colors hover:bg-[#E84618] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "Please wait..." : "Publish"}
          </button>
        </div>
      </div>

      {/* Workspace columns */}
      <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden xl:grid-cols-[320px_minmax(0,1fr)]">
        {/* Scrollable settings panel */}
        <aside className="min-h-0 min-w-0 space-y-7 overflow-y-auto overscroll-contain border-r border-[#eaeaea] bg-white p-5 pb-16">
          {!designExists && (
            <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-[12px] text-amber-900">
              Your storefront design record is missing. Apply the included
              database migration before publishing.
            </div>
          )}

          {/* Appearance */}
          <section className="space-y-4">
            <div>
              <h2 className="text-[14px] font-semibold text-[#222]">
                Storefront appearance
              </h2>
            </div>

            <Field label="Theme">
              <Select
                value={themeSlug}
                onChange={(value) =>
                  setThemeSlug(value as "default" | "editorial")
                }
                options={[
                  { label: "Default", value: "default" },
                  { label: "Editorial", value: "editorial" },
                ]}
              />
            </Field>

            <Field label="Store logo">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-md border border-[#e8e8e8] bg-white">
                  {storeLogoUrl ? (
                    <img src={storeLogoUrl} alt="Store logo" className="h-full w-full object-contain" />
                  ) : (
                    <span className="text-[12px] text-[#999]">No logo</span>
                  )}
                </div>
                <div className="min-w-0">
                  <label className="inline-flex cursor-pointer rounded-md border border-[#e5e5e5] px-3 py-2 text-[12px] font-semibold text-[#444] transition-colors hover:border-[#F75221] hover:text-[#F75221]">
                    Upload logo
                    <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(event) => { const file = event.target.files?.[0]; if (file) void uploadImage(file, "logo"); event.currentTarget.value = ""; }} />
                  </label>
                </div>
              </div>
            </Field>

            <Field label="Store icon *optional">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-md border border-[#e8e8e8] bg-white">
                  {storeIconUrl ? (
                    <img src={storeIconUrl} alt="Store icon" className="h-full w-full object-contain" />
                  ) : storeLogoUrl ? (
                    <img src={storeLogoUrl} alt="Store logo used as favicon" className="h-full w-full object-contain" />
                  ) : (
                    <span className="text-[12px] text-[#999]">No icon</span>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex cursor-pointer rounded-md border border-[#e5e5e5] px-3 py-2 text-[12px] font-semibold text-[#444] transition-colors hover:border-[#F75221] hover:text-[#F75221]">
                      Upload icon
                      <input type="file" accept="image/jpeg,image/png,image/webp,image/x-icon" className="hidden" onChange={(event) => { const file = event.target.files?.[0]; if (file) void uploadImage(file, "icon"); event.currentTarget.value = ""; }} />
                    </label>
                    {storeIconUrl && <button type="button" disabled={saving} onClick={() => void clearStoreIcon()} className="text-[12px] font-medium text-[#b33b3b] hover:text-[#922d2d] disabled:opacity-50">Remove</button>}
                  </div>
                </div>
              </div>
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Primary color">
                <ColorPicker
                  label="Primary color"
                  value={config.appearance.primaryColor}
                  onChange={(value) =>
                    update("appearance", { primaryColor: value })
                  }
                />
              </Field>

              <Field label="Secondary color">
                <ColorPicker
                  label="Secondary color"
                  value={config.appearance.secondaryColor}
                  onChange={(value) =>
                    update("appearance", { secondaryColor: value })
                  }
                />
              </Field>
            </div>

            <Field label="Typography">
              <Select
                value={config.appearance.fontFamily}
                onChange={(value) =>
                  update("appearance", { fontFamily: value })
                }
                options={fonts.map((font) => ({
                  label: font,
                  value: font,
                  previewFont: font,
                }))}
              />
            </Field>
          </section>

          {/* Homepage */}
          <section className="space-y-4 border-t border-[#eee] pt-6">
            <div>
              <h2 className="text-[14px] font-semibold text-[#222]">
                Homepage
              </h2>
            </div>

            <Field label="Hero image">
              <div className="space-y-2">
                {config.homepage.heroImage && (
                  <img
                    src={config.homepage.heroImage}
                    alt="Hero preview"
                    className="h-28 w-full rounded-md object-cover"
                  />
                )}

                <label className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-[#ddd] text-[12px] font-medium text-[#555] transition-colors hover:border-[#F75221] hover:bg-[#fff8f5] hover:text-[#F75221]">
                  <Upload size={14} />
                  Upload hero image
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) void uploadImage(file, "hero");
                      event.currentTarget.value = "";
                    }}
                  />
                </label>
              </div>
            </Field>

            <Field label="Hero heading">
              <TextInput
                value={config.homepage.heroHeading}
                onChange={(event) =>
                  update("homepage", { heroHeading: event.target.value })
                }
              />
            </Field>

            <Field label="Hero description">
              <TextArea
                value={config.homepage.heroDescription}
                onChange={(event) =>
                  update("homepage", { heroDescription: event.target.value })
                }
              />
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label="CTA label">
                <TextInput
                  value={config.homepage.ctaLabel}
                  onChange={(event) =>
                    update("homepage", { ctaLabel: event.target.value })
                  }
                />
              </Field>

              <Field label="CTA link">
                <TextInput
                  value={config.homepage.ctaUrl}
                  onChange={(event) =>
                    update("homepage", { ctaUrl: event.target.value })
                  }
                />
              </Field>
            </div>

            <label className="flex items-center justify-between text-[12px] font-medium text-[#444]">
              <span>Announcement strip</span>

              <button
                type="button"
                role="switch"
                aria-checked={config.homepage.announcementEnabled}
                onClick={() =>
                  update("homepage", {
                    announcementEnabled: !config.homepage.announcementEnabled,
                  })
                }
                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 ${
                  config.homepage.announcementEnabled
                    ? "bg-[#F75221]"
                    : "bg-[#D4D4D4]"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                    config.homepage.announcementEnabled
                      ? "translate-x-4"
                      : "translate-x-0.5"
                  }`}
                />
              </button>
            </label>

            {config.homepage.announcementEnabled && (
              <>
                <Field label="Announcement content">
                  <TextInput
                    value={config.homepage.announcementText}
                    onChange={(event) =>
                      update("homepage", {
                        announcementText: event.target.value,
                      })
                    }
                  />
                </Field>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Strip background">
                    <ColorPicker
                      label="Strip background"
                      value={config.homepage.announcementBackground}
                      onChange={(value) =>
                        update("homepage", {
                          announcementBackground: value,
                        })
                      }
                    />
                  </Field>

                  <Field label="Strip text color">
                    <ColorPicker
                      label="Strip text color"
                      value={config.homepage.announcementColor}
                      onChange={(value) =>
                        update("homepage", {
                          announcementColor: value,
                        })
                      }
                    />
                  </Field>
                </div>
              </>
            )}
          </section>

          {/* Product display */}
          <section className="space-y-4 border-t border-[#eee] pt-6">
            <div>
              <h2 className="text-[14px] font-semibold text-[#222]">
                Product display
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Desktop columns">
                <Select
                  value={config.products.columnsDesktop}
                  onChange={(value) =>
                    update("products", {
                      columnsDesktop: Number(value) as 2 | 3 | 4,
                    })
                  }
                  options={[
                    { label: "2 columns", value: "2" },
                    { label: "3 columns", value: "3" },
                    { label: "4 columns", value: "4" },
                  ]}
                />
              </Field>

              <Field label="Mobile columns">
                <Select
                  value={config.products.columnsMobile}
                  onChange={(value) =>
                    update("products", {
                      columnsMobile: Number(value) as 1 | 2,
                    })
                  }
                  options={[
                    { label: "1 column", value: "1" },
                    { label: "2 columns", value: "2" },
                  ]}
                />
              </Field>
            </div>

            <Field label="Image ratio">
              <Select
                value={config.products.imageRatio}
                onChange={(value) =>
                  update("products", {
                    imageRatio: value as StorefrontConfig["products"]["imageRatio"],
                  })
                }
                options={[
                  { label: "Square", value: "square" },
                  { label: "Portrait", value: "portrait" },
                  { label: "Landscape", value: "landscape" },
                ]}
              />
            </Field>

            <Field label="Default sorting">
              <Select
                value={config.products.sort}
                onChange={(value) =>
                  update("products", {
                    sort: value as StorefrontConfig["products"]["sort"],
                  })
                }
                options={[
                  { label: "Newest first", value: "newest" },
                  { label: "Oldest first", value: "oldest" },
                  { label: "Price: low to high", value: "price_low" },
                  { label: "Price: high to low", value: "price_high" },
                ]}
              />
            </Field>

            <div className="space-y-2">
              {(
                [
                  ["Product name", "showName"],
                  ["Price", "showPrice"],
                  ["Description", "showDescription"],
                ] as const
              ).map(([label, key]) => (
                <label
                  key={key}
                  className="flex items-center gap-2 text-[12px] text-[#555]"
                >
                  <input
                    type="checkbox"
                    checked={config.products[key]}
                    onChange={(event) =>
                      update("products", {
                        [key]: event.target.checked,
                      } as Partial<StorefrontConfig["products"]>)
                    }
                    className="h-4 w-4 accent-[#F75221]"
                  />
                  {label}
                </label>
              ))}
            </div>
          </section>

          {/* Customer interaction */}
          <section className="space-y-4 border-t border-[#eee] pt-6">
            <div>
              <h2 className="text-[14px] font-semibold text-[#222]">
                Customer interaction
              </h2>
            </div>

            <label className="flex items-center justify-between text-[12px] font-medium text-[#444]">
              <span>Enable floating DM widget</span>

              <button
                type="button"
                role="switch"
                aria-checked={config.interaction.enabled}
                onClick={() =>
                  update("interaction", {
                    enabled: !config.interaction.enabled,
                    ...(!config.interaction.enabled &&
                    !socialOptions.some(
                      ([key]) => key === config.interaction.channel
                    ) &&
                    socialOptions[0]
                      ? { channel: socialOptions[0][0] }
                      : {}),
                  })
                }
                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 ${
                  config.interaction.enabled
                    ? "bg-[#F75221]"
                    : "bg-[#D4D4D4]"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                    config.interaction.enabled
                      ? "translate-x-4"
                      : "translate-x-0.5"
                  }`}
                />
              </button>
            </label>

            {config.interaction.enabled && (
              <>
                <Field label="Social account">
                  <Select
                    value={config.interaction.channel}
                    onChange={(value) =>
                      update("interaction", {
                        channel: value as StorefrontConfig["interaction"]["channel"],
                      })
                    }
                    options={
                      socialOptions.length
                        ? socialOptions.map(([key]) => ({
                            label: socialLabels[key],
                            value: key,
                          }))
                        : [
                            {
                              label: "No social accounts configured",
                              value: "instagram",
                            },
                          ]
                    }
                  />
                </Field>

                <Field label="Greeting message">
                  <TextArea
                    value={config.interaction.greeting}
                    onChange={(event) =>
                      update("interaction", {
                        greeting: event.target.value,
                      })
                    }
                  />
                </Field>

                <Field label="Widget position">
                  <Select
                    value={config.interaction.position}
                    onChange={(value) =>
                      update("interaction", {
                        position: value as "left" | "right",
                      })
                    }
                    options={[
                      { label: "Bottom right", value: "right" },
                      { label: "Bottom left", value: "left" },
                    ]}
                  />
                </Field>

                {!socialOptions.length && (
                  <p className="text-[12px] text-amber-700">
                    Add a social profile in Settings → Socials to enable
                    a working contact link.
                  </p>
                )}
              </>
            )}
          </section>
        </aside>

        {/* Desktop-only preview */}

        <section className="relative hidden min-h-0 min-w-0 flex-col overflow-hidden bg-[#f4f4f4] xl:flex">
          <div className="relative flex min-h-0 flex-1 flex-col">
            <div className="relative flex min-h-0 flex-1 justify-center overflow-auto rounded-lg border border-[#dedede] bg-[#e9e9e9] p-3 pb-16">
              <div
                className="relative shrink-0 overflow-hidden bg-white shadow-xl"
                style={{
                  width: widths[viewport] * previewScale,
                  height: previewHeight * previewScale,
                }}
              >
                <iframe
                  ref={previewFrame}
                  title={`${viewport} storefront preview`}
                  src={`/storefront-preview/${encodeURIComponent(store.id)}`}
                  className="origin-top-left border-0 bg-white"
                  style={{
                    width: widths[viewport],
                    height: previewHeight,
                    transform: `scale(${previewScale})`,
                    transformOrigin: "top left",
                  }}
                  onLoad={() => {
                    const frame = previewFrame.current;

                    frame?.contentWindow?.postMessage(
                      {
                        type: "VENDBAZE_PREVIEW_CONFIG",
                        config,
                        themeSlug,
                      },
                      window.location.origin
                    );

                    const frameDocument = frame?.contentDocument;

                    if (!frameDocument?.head || !frameDocument.body) return;

                    const fontFamily =
                      config.appearance.fontFamily || "Plus Jakarta Sans";

                    const fontId = "vendbaze-preview-selected-font";
                    const styleId = "vendbaze-preview-font-override";

                    const fontUrl = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(fontFamily).replace(/%20/g, "+")}:wght@400;500;600;700&display=swap`;

                    let fontLink = frameDocument.getElementById(
                      fontId
                    ) as HTMLLinkElement | null;

                    if (!fontLink) {
                      fontLink = frameDocument.createElement("link");
                      fontLink.id = fontId;
                      fontLink.rel = "stylesheet";
                      frameDocument.head.appendChild(fontLink);
                    }

                    fontLink.href = fontUrl;

                    let fontStyle = frameDocument.getElementById(
                      styleId
                    ) as HTMLStyleElement | null;

                    if (!fontStyle) {
                      fontStyle = frameDocument.createElement("style");
                      fontStyle.id = styleId;
                      frameDocument.head.appendChild(fontStyle);
                    }

                    fontStyle.textContent = `html, body, body *:not(svg):not(svg *) { font-family: "${fontFamily}", sans-serif !important; }`;
                  }}
                />
              </div>

              <div className="absolute bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center rounded-lg bg-black px-1 py-0.5 shadow-xl">
                {(
                  [
                    ["desktop", Monitor],
                    ["tablet", Tablet],
                    ["mobile", Smartphone],
                  ] as const
                ).map(([mode, Icon], index) => (
                  <div key={mode} className="flex items-center">
                    {index > 0 && (
                      <span className="mx-1.5 h-4 w-px bg-white/15" />
                    )}

                    <button
                      type="button"
                      onClick={() => setViewport(mode)}
                      aria-label={`${mode} preview`}
                      aria-pressed={viewport === mode}
                      title={`${mode[0].toUpperCase()}${mode.slice(1)} preview`}
                      className={`flex h-8 w-9 items-center justify-center rounded-md transition-colors ${
                        viewport === mode
                          ? "text-[#F75221]"
                          : "text-white/65 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      <Icon size={17} strokeWidth={1.9} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>

      {notice && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-[100] max-w-sm rounded-lg border border-[#e5e5e5] bg-white px-4 py-3 text-[12px] text-[#333] shadow-lg"
        >
          {notice}
        </div>
      )}
    </div>
  );
}
