"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";

export const settingsInputClass =
  "h-[38px] w-full rounded-lg border border-[#dedede] bg-white px-3 text-[12px] text-[#262626] outline-none placeholder:text-[#a3a3a3] focus:border-[#f75221]";
export const settingsLabelClass = "mb-1.5 block text-[12px] font-medium text-[#444444]";

export function SettingsHeader({ title, description }: { title: string; description: string }) {
  return (
    <div className="mb-7">
      <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-[#171717]">{title}</h1>
      <p className="mt-1.5 max-w-[680px] text-[12px] leading-6 text-[#777777]">{description}</p>
    </div>
  );
}

export function SettingsSelect({
  value,
  options,
  onChange,
  placeholder = "Select an option",
  disabled = false,
}: {
  value: string;
  options: { label: string; value: string; description?: string }[];
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
  } | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const selected = options.find((option) => option.value === value);

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      const target = event.target as Node;
      if (root.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    function onViewportChange(event?: Event) {
      if (event?.target && menuRef.current?.contains(event.target as Node)) return;
      if (open) setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onViewportChange);
    window.addEventListener("scroll", onViewportChange, true);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onViewportChange);
      window.removeEventListener("scroll", onViewportChange, true);
    };
  }, [open]);

  function toggleMenu() {
    if (open) {
      setOpen(false);
      return;
    }
    const rect = root.current?.getBoundingClientRect();
    if (!rect) return;
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const placeAbove = spaceBelow < 190 && spaceAbove > spaceBelow;
    const maxHeight = Math.max(120, Math.min(260, placeAbove ? spaceAbove - 6 : spaceBelow - 6));
    setMenuPosition({
      top: placeAbove ? Math.max(8, rect.top - maxHeight - 6) : rect.bottom + 6,
      left: Math.max(8, Math.min(rect.left, window.innerWidth - rect.width - 8)),
      width: rect.width,
      maxHeight,
    });
    setOpen(true);
  }

  return (
    <div ref={root} className="relative w-full">
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={toggleMenu}
        className="flex h-[38px] w-full items-center justify-between gap-3 rounded-lg border border-[#dedede] bg-white px-3 text-left text-[12px] text-[#333333] outline-none transition hover:border-[#c9c9c9] disabled:cursor-not-allowed disabled:bg-[#f8f8f8]"
      >
        <span className={selected ? "truncate" : "truncate text-[#a3a3a3]"}>{selected?.label ?? placeholder}</span>
        <ChevronDown size={15} className={`shrink-0 text-[#777777] transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && menuPosition && typeof document !== "undefined" && createPortal(
        <div
          ref={menuRef}
          role="listbox"
          style={{
            position: "fixed",
            top: menuPosition.top,
            left: menuPosition.left,
            width: menuPosition.width,
            maxHeight: menuPosition.maxHeight,
          }}
          className="z-[9999] overflow-y-auto rounded-xl border border-[#e8e8e8] bg-white p-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.16)]"
        >
          {options.map((option) => {
            const active = option.value === value;
            return (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => { onChange(option.value); setOpen(false); }}
                className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left transition ${active ? "bg-[#fff1ec] text-[#f75221]" : "text-[#333333] hover:bg-[#f7f7f7]"}`}
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-[12px] font-medium">{option.label}</span>
                  {option.description && <span className="mt-0.5 block text-[12px] leading-4 text-[#888888]">{option.description}</span>}
                </span>
                {active && <Check size={15} className="shrink-0" />}
              </button>
            );
          })}
        </div>,
        document.body
      )}
    </div>
  );
}

export function SettingsNotice({ message, error = false }: { message: string; error?: boolean }) {
  if (!message) return null;
  return <div role={error ? "alert" : "status"} className={`mb-5 rounded-lg border px-3.5 py-3 text-[12px] leading-5 ${error ? "border-[#f2caca] bg-[#fff3f3] text-[#9b3030]" : "border-[#cdebd9] bg-[#effaf3] text-[#246b43]"}`}>{message}</div>;
}

export function SettingsCard({ title, description, children, action }: { title: string; description?: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-[#eaeaea] bg-white">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#eeeeee] px-5 py-4 sm:px-6">
        <div>
          <h2 className="text-[14px] font-semibold text-[#222222]">{title}</h2>
          {description && <p className="mt-1 text-[12px] leading-5 text-[#777777]">{description}</p>}
        </div>
        {action}
      </div>
      <div className="px-5 py-5 sm:px-6">{children}</div>
    </section>
  );
}
