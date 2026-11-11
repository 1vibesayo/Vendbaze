
"use client";

import { useActionState, useState } from "react";
import { Check, LoaderCircle, Save } from "lucide-react";
import { updateStore, type UpdateStoreState } from "../../actions";

type StoreSettingsFormProps = {
  storeId: string;
  initialName: string;
  initialSlug: string;
  initialDescription: string;
};

const initialState: UpdateStoreState = {};

export default function StoreSettingsForm({
  storeId,
  initialName,
  initialSlug,
  initialDescription,
}: StoreSettingsFormProps) {
  const updateStoreWithId = updateStore.bind(null, storeId);

  const [state, formAction, isPending] = useActionState(
    updateStoreWithId,
    initialState
  );

  const [slug, setSlug] = useState(initialSlug);

  return (
    <form action={formAction} className="pt-5">
      {/* Store name */}
      <div>
        <label
          htmlFor="name"
          className="mb-1.5 block text-[12px] font-medium text-[#333333]"
        >
          Store name
        </label>

        <input
          id="name"
          name="name"
          type="text"
          required
          minLength={2}
          maxLength={80}
          defaultValue={initialName}
          placeholder="Enter your store name"
          className="h-[41px] w-full rounded-lg border border-[#dedede] bg-white px-4 text-[12px] font-normal text-[#333333] outline-none transition placeholder:text-[12px] placeholder:text-[#aaaaaa] focus:border-[#F75221]"
        />
      </div>

      {/* Store URL */}
      <div className="mt-5">
        <label
          htmlFor="slug"
          className="mb-1.5 block text-[12px] font-medium text-[#333333]"
        >
          Store URL
        </label>

        <div className="flex h-[41px] w-full items-center overflow-hidden rounded-lg border border-[#dedede] bg-white focus-within:border-[#F75221]">
          <input
            id="slug"
            name="slug"
            type="text"
            required
            maxLength={63}
            value={slug}
            onChange={(event) =>
              setSlug(
                event.target.value
                  .toLowerCase()
                  .replace(/[^a-z0-9-]/g, "")
              )
            }
            placeholder="your-store"
            className="h-full min-w-0 flex-1 bg-transparent px-4 text-[12px] font-normal text-[#333333] outline-none placeholder:text-[12px] placeholder:text-[#aaaaaa]"
          />

          <span className="shrink-0 border-l border-[#eeeeee] bg-[#fafafa] px-3 py-3 text-[12px] text-[#888888]">
            .vendbaze.com
          </span>
        </div>

        <p className="mt-2 text-[12px] leading-5 text-[#999999]">
          Use lowercase letters, numbers and hyphens. This address must be
          unique.
        </p>
      </div>

      {/* Description */}
      <div className="mt-5">
        <label
          htmlFor="description"
          className="mb-1.5 block text-[12px] font-medium text-[#333333]"
        >
          Store description
        </label>

        <textarea
          id="description"
          name="description"
          rows={4}
          maxLength={500}
          defaultValue={initialDescription}
          placeholder="Tell customers what your store is about..."
          className="w-full resize-y rounded-lg border border-[#dedede] bg-white px-4 py-3 text-[12px] font-normal leading-5 text-[#333333] outline-none transition placeholder:text-[12px] placeholder:text-[#aaaaaa] focus:border-[#F75221]"
        />

        <p className="mt-2 text-[12px] text-[#999999]">
          Maximum 500 characters.
        </p>
      </div>

      {/* Feedback */}
      {state.error && (
        <div className="mt-5 rounded-lg border border-[#f5d5d2] bg-[#fff7f6] px-4 py-3">
          <p className="text-[12px] leading-5 text-[#c3443b]">
            {state.error}
          </p>
        </div>
      )}

      {state.success && (
        <div className="mt-5 flex items-center gap-2 rounded-lg border border-[#d8f0e1] bg-[#f0faf4] px-4 py-3">
          <Check size={16} className="shrink-0 text-[#24965c]" />
          <p className="text-[12px] font-medium text-[#24965c]">
            Your store settings have been saved successfully.
          </p>
        </div>
      )}

      {/* Save button */}
      <div className="mt-6 flex items-center justify-end border-t border-[#eeeeee] pt-5">
        <button
          type="submit"
          disabled={isPending}
          className="flex h-[41px] w-fit items-center justify-center gap-2 rounded-lg bg-[#F75221] px-5 text-[12px] font-semibold text-white transition hover:bg-[#e84619] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? (
            <>
              <LoaderCircle size={15} className="animate-spin" />
              Saving changes...
            </>
          ) : (
            <>
              <Save size={15} />
              Save changes
            </>
          )}
        </button>
      </div>
    </form>
  );
}
