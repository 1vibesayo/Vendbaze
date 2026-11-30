"use client";
import { useState } from "react";
import { MessageCircle, X } from "lucide-react";

export default function ContactWidget({ href, greeting, position, color }: { href: string; greeting: string; position: "left" | "right"; color: string }) {
  const [open, setOpen] = useState(false);
  const side = position === "left" ? "left-5" : "right-5";
  return <div className={`fixed bottom-5 z-[70] ${side}`}>
    {open && <div className="mb-3 w-[min(280px,calc(100vw-40px))] rounded-xl border border-[#e8e8e8] bg-white p-4 text-sm text-[#333] shadow-xl"><div className="mb-2 flex items-center justify-between"><strong className="text-[12px]">How can we help?</strong><button type="button" onClick={() => setOpen(false)} aria-label="Close contact message"><X size={15}/></button></div><p className="mb-3 text-[12px] leading-5 text-[#666]">{greeting}</p><a href={href} target="_blank" rel="noreferrer" className="flex h-9 items-center justify-center rounded-md px-3 text-[12px] font-semibold text-white" style={{ backgroundColor: color }}>Start a conversation</a></div>}
    <button type="button" onClick={() => setOpen(value => !value)} aria-label={open ? "Close contact widget" : "Open contact widget"} className="flex h-14 w-14 items-center justify-center rounded-full text-white shadow-xl" style={{ backgroundColor: color }}><MessageCircle size={23}/></button>
  </div>;
}
