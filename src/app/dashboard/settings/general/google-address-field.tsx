"use client";

import { useEffect, useRef, useState } from "react";
import { MapPin, LoaderCircle } from "lucide-react";

type AddressSuggestion = {
  placeId: string;
  text: string;
};

type Props = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
};

export default function GoogleAddressField({
  label,
  value,
  onChange,
  placeholder = "Start typing an address",
}: Props) {
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [isSelecting, setIsSelecting] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState(value);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [hasUserTyped, setHasUserTyped] = useState(false);
  const sessionTokenRef = useRef<string | null>(null);

  function getSessionToken() {
    if (!sessionTokenRef.current) {
      sessionTokenRef.current = crypto.randomUUID();
    }
    return sessionTokenRef.current;
  }

  useEffect(() => {
    setQuery(value);
  }, [value]);

  useEffect(() => {
    const trimmedQuery = query.trim();
    if (!hasUserTyped || trimmedQuery.length < 3) {
      setSuggestions([]);
      setIsOpen(false);
      setIsSearching(false);
      return;
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setIsSearching(true);
      setError("");

      try {
        const response = await fetch("/api/google-places/autocomplete", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ input: trimmedQuery, sessionToken: getSessionToken() }),
          signal: controller.signal,
        });

        const result = (await response.json()) as {
          suggestions?: AddressSuggestion[];
          error?: string;
        };

        if (!response.ok) {
          throw new Error(result.error || "Unable to search addresses.");
        }

        setSuggestions(result.suggestions ?? []);
        setIsOpen((result.suggestions ?? []).length > 0);
      } catch (fetchError) {
        if (!controller.signal.aborted) {
          setSuggestions([]);
          setIsOpen(false);
          setError(
            fetchError instanceof Error
              ? fetchError.message
              : "Unable to search addresses."
          );
        }
      } finally {
        if (!controller.signal.aborted) setIsSearching(false);
      }
    }, 300);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [query, hasUserTyped]);

  useEffect(() => {
    function onOutsideClick(event: MouseEvent) {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    function onEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setIsOpen(false);
    }

    document.addEventListener("mousedown", onOutsideClick);
    document.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("mousedown", onOutsideClick);
      document.removeEventListener("keydown", onEscape);
    };
  }, []);

  async function selectSuggestion(suggestion: AddressSuggestion) {
    setIsSelecting(true);
    setError("");

    try {
      const response = await fetch("/api/google-places/autocomplete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ placeId: suggestion.placeId, sessionToken: getSessionToken() }),
      });

      const result = (await response.json()) as {
        address?: string;
        error?: string;
      };

      if (!response.ok || !result.address) {
        throw new Error(result.error || "Unable to load the selected address.");
      }

      setHasUserTyped(false);
      sessionTokenRef.current = crypto.randomUUID();
      setQuery(result.address);
      onChange(result.address);
      setSuggestions([]);
      setIsOpen(false);
    } catch (selectError) {
      setError(
        selectError instanceof Error
          ? selectError.message
          : "Unable to select this address."
      );
    } finally {
      setIsSelecting(false);
    }
  }

  return (
    <div ref={wrapperRef} className="relative">
      <label className="mb-1.5 block text-[12px] font-medium text-[#333333]">
        {label}
      </label>

      <div className="relative">
        <MapPin
          size={16}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#888888]"
        />
        <input
          type="text"
          value={query}
          autoComplete="off"
          onFocus={() => {
            if (suggestions.length) setIsOpen(true);
          }}
          onChange={(event) => {
            const nextValue = event.target.value;
            setQuery(nextValue);
            setHasUserTyped(true);
            onChange(nextValue);
            setError("");
          }}
          placeholder={placeholder}
          aria-expanded={isOpen}
          aria-autocomplete="list"
          className="h-[41px] w-full rounded-lg border border-[#dedede] bg-white pl-9 pr-10 text-[12px] font-normal text-[#171717] outline-none transition-colors placeholder:text-[12px] placeholder:text-[#999999] focus:border-[#F75221]"
        />
        {(isSearching || isSelecting) && (
          <LoaderCircle
            size={16}
            className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-[#777777]"
          />
        )}
      </div>

      {isOpen && suggestions.length > 0 && (
        <div
          role="listbox"
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-[70] max-h-[280px] overflow-y-auto rounded-lg border border-[#eeeeee] bg-white p-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.1)]"
        >
          {suggestions.map((suggestion) => (
            <button
              key={suggestion.placeId}
              type="button"
              role="option"
              aria-selected="false"
              disabled={isSelecting}
              onClick={() => void selectSuggestion(suggestion)}
              className="flex min-h-[44px] w-full items-start gap-2.5 rounded-md px-3 py-2.5 text-left text-[12px] text-[#333333] transition-colors hover:bg-[#FFF1EC] disabled:opacity-60"
            >
              <MapPin size={16} className="mt-0.5 shrink-0 text-[#F75221]" />
              <span className="min-w-0 flex-1 leading-5">{suggestion.text}</span>
            </button>
          ))}
        </div>
      )}

      {error && (
        <p className="mt-1.5 text-[12px] text-[#B02D3E]">{error}</p>
      )}
      {!error && query.trim().length > 0 && query.trim().length < 3 && (
        <p className="mt-1.5 text-[12px] text-[#888888]">
          Enter at least 3 characters to search Google Maps.
        </p>
      )}
    </div>
  );
}
