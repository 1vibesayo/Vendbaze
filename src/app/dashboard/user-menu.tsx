
"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, UserRound, LogOut } from "lucide-react";
import { createClient } from "../../supabase/client";

type UserMenuProps = {
  initials: string;
  avatarUrl?: string | null;
};

export default function UserMenu({
  initials,
  avatarUrl,
}: UserMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const router = useRouter();
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (event.target instanceof Node && !menuRef.current?.contains(event.target)) setIsOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  async function handleLogout() {
    setIsLoggingOut(true);

    const supabase = createClient();
    const { error } = await supabase.auth.signOut();

    if (error) {
      setIsLoggingOut(false);
      return;
    }

    router.replace("/login");
    router.refresh();
  }

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        aria-label="Open account menu"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((current) => !current)}
        className="flex h-[41px] w-fit items-center gap-2 rounded-lg px-1.5 transition hover:bg-[#fafafa]"
      >
        <span className="relative flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-[#fff0e9] text-[12px] font-bold text-[#f75221]">
          {avatarUrl ? (
            <Image
              src={avatarUrl}
              alt="Profile picture"
              fill
              unoptimized
              sizes="32px"
              className="object-cover"
            />
          ) : (
            initials || "M"
          )}
        </span>

        <ChevronDown
          size={15}
          className={`text-[#777] transition-transform ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full z-50 mt-2 w-[190px] rounded-xl border border-[#eeeeee] bg-white p-1.5 shadow-lg">
          <Link
            href="/dashboard/settings/profile"
            onClick={() => setIsOpen(false)}
            className="flex h-[41px] items-center gap-3 rounded-lg px-3 text-[12px] font-medium text-[#444] transition hover:bg-[#f8f8f8]"
          >
            <UserRound size={16} strokeWidth={1.8} />
            My profile
          </Link>

          <div className="my-1 border-t border-[#eeeeee]" />

          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="flex h-[41px] w-full items-center gap-3 rounded-lg px-3 text-left text-[12px] font-medium text-[#e04436] transition hover:bg-[#fff4f2] disabled:opacity-50"
          >
            <LogOut size={16} strokeWidth={1.8} />
            {isLoggingOut ? "Logging out..." : "Log out"}
          </button>
        </div>
      )}
    </div>
  );
}
