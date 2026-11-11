
"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MoreVertical, Settings, Trash2 } from "lucide-react";
import { deleteStore } from "./actions";

type StoreCardMenuProps = {
  storeId: string;
};

export default function StoreCardMenu({
  storeId,
}: StoreCardMenuProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function handleDelete() {
    const confirmed = window.confirm(
      "Are you sure you want to delete this store? This action cannot be undone."
    );

    if (!confirmed) return;

    setError("");

    startTransition(async () => {
      const result = await deleteStore(storeId);

      if (result?.error) {
        setError(result.error);
        setIsOpen(false);
        return;
      }

      setIsOpen(false);
      router.refresh();
    });
  }

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={() => {
          setIsOpen((previous) => !previous);
          setError("");
        }}
        disabled={isPending}
        aria-label="Store options"
        aria-expanded={isOpen}
        className="flex h-[36px] w-[36px] items-center justify-center rounded-lg border border-[#eaeaea] text-[#777777] transition hover:bg-[#fafafa] hover:text-[#333333] disabled:opacity-50"
      >
        <MoreVertical size={18} strokeWidth={1.8} />
      </button>

      {isOpen && (
        <>
          <button
            type="button"
            aria-label="Close store menu"
            className="fixed inset-0 z-20 cursor-default"
            onClick={() => setIsOpen(false)}
          />

          <div className="absolute right-0 top-[42px] z-30 w-[180px] rounded-xl border border-[#eeeeee] bg-white p-1.5 shadow-[0_8px_30px_rgba(0,0,0,0.09)]">
            <Link
              href={`/dashboard/stores/${storeId}/settings`}
              onClick={() => setIsOpen(false)}
              className="flex h-[41px] items-center gap-2.5 rounded-lg px-3 text-[12px] font-medium text-[#444444] transition hover:bg-[#f7f7f7]"
            >
              <Settings size={15} strokeWidth={1.8} />
              Manage store
            </Link>

            <button
              type="button"
              onClick={handleDelete}
              disabled={isPending}
              className="flex h-[41px] w-full items-center gap-2.5 rounded-lg px-3 text-left text-[12px] font-medium text-[#d94841] transition hover:bg-[#fff5f4] disabled:opacity-50"
            >
              <Trash2 size={15} strokeWidth={1.8} />
              {isPending ? "Deleting..." : "Delete store"}
            </button>
          </div>
        </>
      )}

      {error && (
        <div className="absolute right-0 top-[42px] z-40 w-[220px] rounded-lg border border-[#f5d5d2] bg-white p-3 shadow-lg">
          <p className="text-[12px] leading-5 text-[#c3443b]">
            {error}
          </p>
        </div>
      )}
    </div>
  );
}
