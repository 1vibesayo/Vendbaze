
"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  ChevronDown,
  Plus,
  Store,
} from "lucide-react";
import {
  selectStore,
  setStoreMaintenanceMode,
} from "./store-switcher-actions";

type StoreOption = {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  maintenance_mode: boolean;
};

type StoreSwitcherProps = {
  stores: StoreOption[];
  selectedStoreId: string | null;
};

export default function StoreSwitcher({
  stores,
  selectedStoreId,
}: StoreSwitcherProps) {
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  const selectedStore =
    stores.find((store) => store.id === selectedStoreId) ?? null;

  function handleSelectStore(storeId: string) {
    if (storeId === selectedStoreId) {
      setOpen(false);
      return;
    }

    setErrorMessage("");

    startTransition(async () => {
      const result = await selectStore(storeId);

      if (result.error) {
        setErrorMessage(result.error);
        return;
      }

      setOpen(false);
      router.refresh();
    });
  }

  function handleMaintenanceToggle() {
    if (!selectedStore) return;

    const nextValue = !selectedStore.maintenance_mode;

    setErrorMessage("");

    startTransition(async () => {
      const result = await setStoreMaintenanceMode(
        selectedStore.id,
        nextValue
      );

      if (result.error) {
        setErrorMessage(result.error);
        return;
      }

      router.refresh();
    });
  }

  return (
    <div className="relative border-t border-[#eeeeee] p-4">
      {open && (
        <button
          type="button"
          aria-label="Close store switcher"
          className="fixed inset-0 z-40 cursor-default"
          onClick={() => setOpen(false)}
        />
      )}

      {open && (
        <div className="absolute bottom-[calc(100%-8px)] left-4 right-4 z-50 overflow-hidden rounded-xl border border-[#eaeaea] bg-white shadow-[0_8px_30px_rgba(0,0,0,0.10)]">
          <div className="border-b border-[#eeeeee] px-4 py-3">
            <p className="text-[12px] font-semibold text-[#777777]">
              SWITCH STORE
            </p>
          </div>

          <div className="max-h-[220px] overflow-y-auto p-2">
            {stores.map((store) => {
              const isSelected = store.id === selectedStoreId;

              return (
                <button
                  key={store.id}
                  type="button"
                  disabled={isPending}
                  onClick={() => handleSelectStore(store.id)}
                  className={`flex h-[46px] w-full items-center gap-2.5 rounded-lg px-2.5 text-left transition ${
                    isSelected
                      ? "bg-[#fff3ef]"
                      : "hover:bg-[#f8f8f8]"
                  }`}
                >
                  {store.logo_url ? (
                    <Image
                      src={store.logo_url}
                      alt=""
                      width={30}
                      height={30}
                      unoptimized
                      className="h-[30px] w-[30px] shrink-0 rounded-lg object-cover"
                    />
                  ) : (
                    <span className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-lg bg-[#fff3ef] text-[#F75221]">
                      <Store size={15} />
                    </span>
                  )}

                  <span className="min-w-0 flex-1 truncate text-[12px] font-medium text-[#333333]">
                    {store.name}
                  </span>

                  {isSelected && (
                    <Check
                      size={16}
                      className="shrink-0 text-[#F75221]"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="border-t border-[#eeeeee] p-2">
            <Link
              href="/dashboard/stores/new"
              onClick={() => setOpen(false)}
              className="flex h-[41px] items-center gap-2 rounded-lg px-2.5 text-[12px] font-semibold text-[#F75221] transition hover:bg-[#fff3ef]"
            >
              <Plus size={17} />
              Add new store
            </Link>
          </div>

          {selectedStore && (
            <div className="border-t border-[#eeeeee] p-3">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[12px] font-semibold text-[#333333]">
                    Maintenance mode
                  </p>
                  <p className="mt-1 text-[12px] text-[#999999]">
                    Temporarily hide your storefront
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={selectedStore.maintenance_mode}
                  aria-label="Toggle maintenance mode"
                  disabled={isPending}
                  onClick={handleMaintenanceToggle}
                  className={`relative h-[22px] w-[40px] shrink-0 rounded-full transition disabled:opacity-50 ${
                    selectedStore.maintenance_mode
                      ? "bg-[#F75221]"
                      : "bg-[#d5d5d5]"
                  }`}
                >
                  <span
                    className={`absolute top-[3px] h-4 w-4 rounded-full bg-white shadow-sm transition-all ${
                      selectedStore.maintenance_mode
                        ? "left-[21px]"
                        : "left-[3px]"
                    }`}
                  />
                </button>
              </div>
            </div>
          )}

          {errorMessage && (
            <p className="border-t border-[#eeeeee] px-3 py-2 text-[12px] text-[#d94841]">
              {errorMessage}
            </p>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={() => {
          setErrorMessage("");
          setOpen((previous) => !previous);
        }}
        className="flex h-[48px] w-full items-center gap-2.5 rounded-lg px-2 transition hover:bg-[#f7f7f7]"
      >
        {selectedStore?.logo_url ? (
          <Image
            src={selectedStore.logo_url}
            alt=""
            width={36}
            height={36}
            unoptimized
            className="h-9 w-9 shrink-0 rounded-lg object-cover"
          />
        ) : (
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#fff3ef] text-[#F75221]">
            <Store size={18} />
          </span>
        )}

        <span className="min-w-0 flex-1 text-left">
          <span className="block truncate text-[12px] font-semibold text-[#333333]">
            {selectedStore?.name ?? "Select a store"}
          </span>

          <span className="mt-0.5 block truncate text-[12px] text-[#999999]">
            {selectedStore?.slug ?? "No store selected"}
          </span>
        </span>

        <ChevronDown
          size={17}
          className={`shrink-0 text-[#888888] transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>
    </div>
  );
}
