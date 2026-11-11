
"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import {
  Check,
  CheckCircle2,
  CircleAlert,
  Globe,
  LoaderCircle,
} from "lucide-react";
import { createClient } from "../../../../supabase/client";
import { createStore, type CreateStoreState } from "./actions";

const initialState: CreateStoreState = {};

type SlugStatus = "idle" | "checking" | "available" | "unavailable";

type SlugCheck = {
  slug: string;
  status: SlugStatus;
} | null;

function generateSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 63);
}

const slugPattern = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

export default function CreateStoreForm() {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [slugCheck, setSlugCheck] = useState<SlugCheck>(null);

  const [state, formAction, isPending] = useActionState(
    createStore,
    initialState
  );

  useEffect(() => {
    if (!slug || !slugPattern.test(slug)) {
      return;
    }

    let cancelled = false;

    const timeout = window.setTimeout(async () => {
      if (cancelled) return;

      const supabase = createClient();

      const { data, error } = await supabase.rpc(
        "is_store_slug_available",
        {
          requested_slug: slug,
        }
      );

      if (cancelled) return;

      if (error) {
        setSlugCheck({
          slug,
          status: "idle",
        });
        return;
      }

      setSlugCheck({
        slug,
        status: data ? "available" : "unavailable",
      });
    }, 500);

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [slug]);

  const slugStatus: SlugStatus = !slug
    ? "idle"
    : !slugPattern.test(slug)
      ? "unavailable"
      : slugCheck?.slug === slug
        ? slugCheck.status
        : "checking";

  const canSubmit =
    name.trim().length >= 2 &&
    name.trim().length <= 80 &&
    slugStatus === "available" &&
    !isPending;

  if (state.store) {
    return (
      <div className="mx-auto max-w-[560px] pt-5 pb-5">
        <div className="rounded-2xl border border-[#eaeaea] bg-white p-7 text-center sm:p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#eaf8f0] text-[#24965c]">
            <CheckCircle2 size={27} />
          </div>

          <h1 className="mt-5 text-[23px] font-bold tracking-tight text-[#171717]">
            Your store is ready!
          </h1>

          <p className="mt-2 text-[12px] leading-6 text-[#888]">
            {state.store.name} has been successfully created. You can now
            continue setting up your storefront.
          </p>

          <div className="mt-6 rounded-xl border border-[#eeeeee] bg-[#fafafa] p-4">
            <p className="text-[12px] font-medium text-[#999]">
              YOUR STOREFRONT ADDRESS
            </p>

            <p className="mt-2 break-all text-[13px] font-semibold text-[#333]">
              {state.store.slug}.vendbaze.com
            </p>

            <span className="mt-2 inline-flex items-center gap-1 text-[12px] text-[#999]">
              <CircleAlert size={14} />
              Your store is currently a draft.
            </span>
          </div>

          <Link
            href="/dashboard"
            className="mt-7 flex h-[41px] w-fit items-center justify-center rounded-lg bg-[#F75221] px-5 text-[12px] font-semibold text-white transition hover:bg-[#e84619]"
          >
            Return to dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[720px]">
      <div className="mt-1">
        <h1 className="text-[25px] font-bold tracking-[-0.04em] text-[#171717] sm:text-[30px]">
          Create your storefront
        </h1>

        <p className="mt-2 max-w-[720px] text-[12px] leading-6 text-[#888]">
          Give your business a home online. Start with a store name and a
          unique address your customers can easily remember.
        </p>
      </div>

      <form action={formAction} className="mt-5 space-y-6">
        <section className="rounded-2xl border border-[#eaeaea] bg-white p-5 sm:p-7">
          <div>
            <h2 className="text-[16px] font-bold text-[#222]">
              Store information
            </h2>

            <p className="mt-1 text-[12px] text-[#999]">
              You can update your store details later.
            </p>
          </div>

          <div className="mt-5">
            <label
              htmlFor="store-name"
              className="mb-1.5 block text-[12px] font-medium text-[#333333]"
            >
              Store name
            </label>

            <input
              id="store-name"
              name="name"
              type="text"
              required
              minLength={2}
              maxLength={80}
              autoComplete="organization"
              placeholder="e.g. The Style House"
              value={name}
              onChange={(event) => {
                const value = event.target.value;
                setName(value);

                if (!slugEdited) {
                  setSlug(generateSlug(value));
                }
              }}
              className="h-[41px] w-full rounded-lg border border-[#dedede] bg-white px-4 text-[12px] font-normal text-[#333333] outline-none transition placeholder:text-[12px] placeholder:font-normal placeholder:text-[#999999] focus:border-[#F75221]"
            />

            <p className="mt-2 text-[12px] text-[#999]">
              Use the name customers will recognise your business by.
            </p>
          </div>

          <div className="mt-5">
            <label
              htmlFor="store-slug"
              className="mb-1.5 block text-[12px] font-medium text-[#333333]"
            >
              Storefront URL
            </label>

            <div className="flex h-[41px] overflow-hidden rounded-lg border border-[#dedede] focus-within:border-[#F75221]">
              <div className="flex shrink-0 items-center border-r border-[#dedede] bg-[#fafafa] px-3 text-[12px] text-[#999] sm:px-4">
                <Globe size={14} className="mr-2" />
                https://
              </div>

              <input
                id="store-slug"
                name="slug"
                type="text"
                required
                maxLength={63}
                autoComplete="off"
                spellCheck={false}
                value={slug}
                onChange={(event) => {
                  setSlugEdited(true);
                  setSlug(generateSlug(event.target.value));
                }}
                className="min-w-0 flex-1 px-2 text-[12px] font-normal text-[#333333] outline-none sm:px-3"
                aria-describedby="slug-status"
              />

              <div className="flex shrink-0 items-center border-l border-[#dedede] bg-[#fafafa] px-2 text-[12px] text-[#999] sm:px-3">
                .vendbaze.com
              </div>
            </div>

            <div
              id="slug-status"
              className="mt-3 flex min-h-5 items-center gap-2"
            >
              {slugStatus === "checking" && (
                <>
                  <LoaderCircle
                    size={14}
                    className="animate-spin text-[#888]"
                  />
                  <span className="text-[12px] text-[#888]">
                    Checking availability...
                  </span>
                </>
              )}

              {slugStatus === "available" && (
                <>
                  <Check size={14} className="text-[#24965c]" />
                  <span className="text-[12px] font-medium text-[#24965c]">
                    This storefront URL is available.
                  </span>
                </>
              )}

              {slugStatus === "unavailable" && (
                <>
                  <CircleAlert size={14} className="text-[#e34c43]" />
                  <span className="text-[12px] text-[#e34c43]">
                    This URL is invalid or unavailable. Try another.
                  </span>
                </>
              )}

              {slugStatus === "idle" && (
                <span className="text-[12px] text-[#aaa]">
                  Use lowercase letters, numbers and hyphens.
                </span>
              )}
            </div>
          </div>
        </section>

        {state.error && (
          <div className="flex items-start gap-2 rounded-lg border border-[#f5d5d2] bg-[#fff7f6] p-4">
            <CircleAlert
              size={16}
              className="mt-0.5 shrink-0 text-[#e34c43]"
            />
            <p className="text-[12px] leading-5 text-[#c3443b]">
              {state.error}
            </p>
          </div>
        )}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[12px] leading-5 text-[#aaa]">
            Your store will be created as a draft.
          </p>

          <button
            type="submit"
            disabled={!canSubmit}
            className="flex h-[41px] w-fit items-center justify-center gap-2 rounded-lg bg-[#F75221] px-5 text-[12px] font-semibold text-white transition hover:bg-[#e84619] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isPending ? (
              <>
                <LoaderCircle size={15} className="animate-spin" />
                Creating store...
              </>
            ) : (
              "Create storefront"
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
