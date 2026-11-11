
"use client";

import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { createProduct } from "../actions";
import {
  DIGITAL_FILE_MAX_SIZE,
  DIGITAL_FILE_TYPES,
  PRODUCT_IMAGE_MAX_SIZE,
  PRODUCT_IMAGE_TYPES,
} from "../../../../lib/products/validation";

type ProductType = "physical" | "digital";

type ProductCategory = {
  id: string;
  name: string;
};

type ProductFormProps = {
  categories: ProductCategory[];
  error?: string;
};

type DropdownOption = {
  label: string;
  value: string;
};

type VariantDraft = {
  name: string;
  sku: string;
  price: string;
  sale_price: string;
  stock_quantity: string;
  track_inventory: boolean;
  options: Record<string, string>;
  sort_order: number;
};

const inputClass =
  "h-[36px] w-full min-w-0 rounded-lg border border-[#dedede] bg-white px-4 text-[13px] font-normal text-[#333333] outline-none transition placeholder:text-[13px] placeholder:text-[#aaaaaa] focus:border-[#F75221]";

const labelClass =
  "mb-1.5 block text-[13px] font-medium text-[#333333]";

const textareaClass =
  "min-h-[110px] w-full resize-y rounded-lg border border-[#dedede] bg-white px-4 py-3 text-[13px] text-[#333333] outline-none transition placeholder:text-[13px] placeholder:text-[#aaaaaa] focus:border-[#F75221]";

const sectionClass =
  "rounded-xl border border-[#eeeeee] bg-white p-5";

const sectionTitleClass =
  "text-[15px] font-semibold text-[#222222]";

const mutedTextClass =
  "text-[13px] leading-5 text-[#888888]";

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex h-[36px] w-fit items-center justify-center rounded-lg bg-[#F75221] px-5 text-[13px] font-medium text-white transition hover:bg-[#e8491b] disabled:cursor-not-allowed disabled:opacity-60"
    >
      {pending ? "Saving product..." : "Save product"}
    </button>
  );
}

function CustomDropdown<T extends string>({
  label,
  name,
  value,
  options,
  placeholder,
  onChange,
}: {
  label: string;
  name: string;
  value: T;
  options: DropdownOption[];
  placeholder?: string;
  onChange?: (value: T) => void;
}) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find(
    (option) => option.value === value
  );

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target as Node)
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
  }, []);

  return (
    <div ref={wrapperRef} className="relative min-w-0">
      <label className={labelClass}>{label}</label>
      <input type="hidden" name={name} value={value} />

      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className={`flex h-[36px] w-full items-center justify-between gap-3 rounded-lg border bg-white px-4 text-left text-[13px] outline-none transition ${
          open
            ? "border-[#F75221]"
            : "border-[#dedede] hover:border-[#c8c8c8]"
        }`}
      >
        <span
          className={
            selectedOption
              ? "truncate text-[#333333]"
              : "truncate text-[#aaaaaa]"
          }
        >
          {selectedOption?.label ?? placeholder ?? "Select an option"}
        </span>

        <svg
          className={`h-4 w-4 shrink-0 text-[#777777] transition-transform ${
            open ? "rotate-180" : ""
          }`}
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="m5 7.5 5 5 5-5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 max-h-60 overflow-y-auto rounded-lg border border-[#eeeeee] bg-white p-1.5 shadow-[0_8px_28px_rgba(0,0,0,0.10)]"
        >
          {options.map((option) => {
            const selected = option.value === value;

            return (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => {
                  onChange?.(option.value as T);
                  setOpen(false);
                }}
                className={`flex min-h-[36px] w-full items-center justify-between rounded-md px-3 text-left text-[13px] transition ${
                  selected
                    ? "bg-[#fff1eb] font-medium text-[#F75221]"
                    : "text-[#444444] hover:bg-[#f8f8f8]"
                }`}
              >
                {option.label}

                {selected && (
                  <svg
                    className="h-4 w-4"
                    viewBox="0 0 20 20"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="m4.5 10 3.5 3.5 7.5-7.5"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function DateTimePicker({
  id,
  name,
  label,
}: {
  id: string;
  name: string;
  label: string;
}) {
  const [selectedValue, setSelectedValue] = useState("");
  const [open, setOpen] = useState(false);
  const [hourOpen, setHourOpen] = useState(false);
  const [minuteOpen, setMinuteOpen] = useState(false);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const hourRef = useRef<HTMLDivElement>(null);
  const minuteRef = useRef<HTMLDivElement>(null);

  const [viewMonth, setViewMonth] = useState(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  );

  const [hour, setHour] = useState("09");
  const [minute, setMinute] = useState("00");

  const selectedDate = selectedValue
    ? new Date(
        Number(selectedValue.slice(0, 4)),
        Number(selectedValue.slice(5, 7)) - 1,
        Number(selectedValue.slice(8, 10))
      )
    : null;

  const monthLabel = new Intl.DateTimeFormat("en", {
    month: "long",
    year: "numeric",
  }).format(viewMonth);

  const firstDay = new Date(
    viewMonth.getFullYear(),
    viewMonth.getMonth(),
    1
  ).getDay();

  const daysInMonth = new Date(
    viewMonth.getFullYear(),
    viewMonth.getMonth() + 1,
    0
  ).getDate();

  const calendarDays: (number | null)[] = [
    ...Array.from({ length: firstDay }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];

  while (calendarDays.length % 7 !== 0) {
    calendarDays.push(null);
  }

  function formatValue(
    date: Date,
    nextHour = hour,
    nextMinute = minute
  ) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}T${nextHour}:${nextMinute}`;
  }

  function updateTime(nextHour: string, nextMinute: string) {
    setHour(nextHour);
    setMinute(nextMinute);

    if (selectedDate) {
      setSelectedValue(
        formatValue(selectedDate, nextHour, nextMinute)
      );
    }
  }

  function selectDay(day: number) {
    const date = new Date(
      viewMonth.getFullYear(),
      viewMonth.getMonth(),
      day
    );

    setSelectedValue(formatValue(date));
    setOpen(false);
    setHourOpen(false);
    setMinuteOpen(false);
  }

  function changeMonth(direction: number) {
    setViewMonth(
      new Date(
        viewMonth.getFullYear(),
        viewMonth.getMonth() + direction,
        1
      )
    );
  }

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      const target = event.target as Node;

      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(target)
      ) {
        setOpen(false);
        setHourOpen(false);
        setMinuteOpen(false);
        return;
      }

      if (
        hourOpen &&
        hourRef.current &&
        !hourRef.current.contains(target)
      ) {
        setHourOpen(false);
      }

      if (
        minuteOpen &&
        minuteRef.current &&
        !minuteRef.current.contains(target)
      ) {
        setMinuteOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        setHourOpen(false);
        setMinuteOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [hourOpen, minuteOpen]);

  const displayValue = selectedValue
    ? new Intl.DateTimeFormat("en", {
        dateStyle: "medium",
      }).format(selectedDate!) + ` · ${hour}:${minute}`
    : "Select date and time";

  return (
    <div ref={wrapperRef} className="relative">
      <label className={labelClass} htmlFor={id}>
        {label}
      </label>

      <input type="hidden" name={name} value={selectedValue} />

      <button
        id={id}
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className={`flex h-[36px] w-full items-center justify-between gap-3 rounded-lg border bg-white px-4 text-left text-[13px] transition ${
          open
            ? "border-[#F75221]"
            : "border-[#dedede] hover:border-[#c8c8c8]"
        }`}
      >
        <span
          className={
            selectedValue
              ? "truncate text-[#333333]"
              : "truncate text-[#aaaaaa]"
          }
        >
          {displayValue}
        </span>

        <svg
          className="h-4 w-4 shrink-0 text-[#777777]"
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
        >
          <rect
            x="3"
            y="4.5"
            width="14"
            height="12"
            rx="2"
            stroke="currentColor"
            strokeWidth="1.4"
          />
          <path
            d="M6.5 2.8v3.4M13.5 2.8v3.4M3 8h14"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      </button>

      {open && (
        <div className="absolute left-0 top-[calc(100%+8px)] z-40 w-[min(288px,calc(100vw-40px))] rounded-xl border border-[#eeeeee] bg-white p-3.5 shadow-[0_12px_36px_rgba(0,0,0,0.12)]">
          <div className="mb-3 flex items-center justify-between">
            <button
              type="button"
              onClick={() => changeMonth(-1)}
              aria-label="Previous month"
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#eeeeee] text-[#555555] transition hover:border-[#F75221] hover:bg-[#fff8f5] hover:text-[#F75221]"
            >
              <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none">
                <path
                  d="m12 4-6 6 6 6"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            <p className="text-[13px] font-semibold text-[#222222]">
              {monthLabel}
            </p>

            <button
              type="button"
              onClick={() => changeMonth(1)}
              aria-label="Next month"
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#eeeeee] text-[#555555] transition hover:border-[#F75221] hover:bg-[#fff8f5] hover:text-[#F75221]"
            >
              <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none">
                <path
                  d="m8 4 6 6-6 6"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>

          <div className="mb-1.5 grid grid-cols-7 gap-1">
            {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((day) => (
              <span
                key={day}
                className="py-1 text-center text-[11px] font-medium text-[#999999]"
              >
                {day}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((day, index) => {
              if (day === null) {
                return <span key={`empty-${index}`} className="h-8" />;
              }

              const isSelected =
                selectedDate?.getFullYear() === viewMonth.getFullYear() &&
                selectedDate?.getMonth() === viewMonth.getMonth() &&
                selectedDate?.getDate() === day;

              const today = new Date();
              const isToday =
                today.getFullYear() === viewMonth.getFullYear() &&
                today.getMonth() === viewMonth.getMonth() &&
                today.getDate() === day;

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => selectDay(day)}
                  className={`flex h-8 items-center justify-center rounded-lg text-[12px] transition ${
                    isSelected
                      ? "bg-[#F75221] font-semibold text-white"
                      : isToday
                        ? "border border-[#F75221] font-medium text-[#F75221] hover:bg-[#fff1eb]"
                        : "text-[#444444] hover:bg-[#fff1eb] hover:text-[#F75221]"
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>

          <div className="mt-3 border-t border-[#eeeeee] pt-3">
            <p className="mb-2 text-[12px] font-medium text-[#333333]">
              Time
            </p>

            <div className="grid grid-cols-2 gap-2.5">
              <div ref={hourRef} className="relative">
                <span className="mb-1 block text-[11px] text-[#888888]">
                  Hour
                </span>

                <button
                  type="button"
                  aria-expanded={hourOpen}
                  onClick={() => {
                    setHourOpen((current) => !current);
                    setMinuteOpen(false);
                  }}
                  className="flex h-8 w-full items-center justify-between rounded-lg border border-[#dedede] bg-white px-3 text-[12px] text-[#333333] transition hover:border-[#F75221]"
                >
                  {hour}
                  <span>⌄</span>
                </button>

                {hourOpen && (
                  <div className="absolute bottom-[calc(100%+5px)] left-0 z-50 max-h-36 w-full overflow-y-auto rounded-lg border border-[#eeeeee] bg-white p-1 shadow-[0_8px_24px_rgba(0,0,0,0.12)]">
                    {Array.from({ length: 24 }, (_, index) =>
                      String(index).padStart(2, "0")
                    ).map((value) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => {
                          updateTime(value, minute);
                          setHourOpen(false);
                        }}
                        className={`flex h-7 w-full items-center rounded-md px-3 text-left text-[12px] transition ${
                          hour === value
                            ? "bg-[#fff1eb] font-medium text-[#F75221]"
                            : "text-[#444444] hover:bg-[#f8f8f8]"
                        }`}
                      >
                        {value}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div ref={minuteRef} className="relative">
                <span className="mb-1 block text-[11px] text-[#888888]">
                  Minute
                </span>

                <button
                  type="button"
                  aria-expanded={minuteOpen}
                  onClick={() => {
                    setMinuteOpen((current) => !current);
                    setHourOpen(false);
                  }}
                  className="flex h-8 w-full items-center justify-between rounded-lg border border-[#dedede] bg-white px-3 text-[12px] text-[#333333] transition hover:border-[#F75221]"
                >
                  {minute}
                  <span>⌄</span>
                </button>

                {minuteOpen && (
                  <div className="absolute bottom-[calc(100%+5px)] left-0 z-50 max-h-36 w-full overflow-y-auto rounded-lg border border-[#eeeeee] bg-white p-1 shadow-[0_8px_24px_rgba(0,0,0,0.12)]">
                    {Array.from({ length: 60 }, (_, index) =>
                      String(index).padStart(2, "0")
                    ).map((value) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => {
                          updateTime(hour, value);
                          setMinuteOpen(false);
                        }}
                        className={`flex h-7 w-full items-center rounded-md px-3 text-left text-[12px] transition ${
                          minute === value
                            ? "bg-[#fff1eb] font-medium text-[#F75221]"
                            : "text-[#444444] hover:bg-[#f8f8f8]"
                        }`}
                      >
                        {value}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <p className="mt-2 text-[11px] text-[#999999]">
              24-hour time
            </p>
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-[#eeeeee] pt-2.5">
            <button
              type="button"
              onClick={() => {
                setSelectedValue("");
                setHour("09");
                setMinute("00");
                setViewMonth(
                  new Date(
                    new Date().getFullYear(),
                    new Date().getMonth(),
                    1
                  )
                );
                setHourOpen(false);
                setMinuteOpen(false);
                setOpen(false);
              }}
              className="text-[12px] font-medium text-[#777777] transition hover:text-[#c0392b]"
            >
              Clear date
            </button>

            <button
              type="button"
              onClick={() => {
                setHourOpen(false);
                setMinuteOpen(false);
                setOpen(false);
              }}
              className="inline-flex h-7 items-center justify-center rounded-lg bg-[#F75221] px-3.5 text-[12px] font-medium text-white transition hover:bg-[#e8491b]"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function formatFileSize(size: number) {
  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(0)} KB`;
  }

  return `${(size / (1024 * 1024)).toFixed(2)} MB`;
}

function createEmptyVariant(sortOrder: number): VariantDraft {
  return {
    name: "",
    sku: "",
    price: "",
    sale_price: "",
    stock_quantity: "",
    track_inventory: true,
    options: {},
    sort_order: sortOrder,
  };
}

export default function ProductForm({
  categories,
  error,
}: ProductFormProps) {
  const [productType, setProductType] =
    useState<ProductType>("physical");

  const [trackInventory, setTrackInventory] = useState(true);
  const [allowBackorders, setAllowBackorders] = useState(false);

  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [selectedDigitalFiles, setSelectedDigitalFiles] = useState<File[]>([]);

  const [imageError, setImageError] = useState("");
  const [digitalFileError, setDigitalFileError] = useState("");

  const [saleEnabled, setSaleEnabled] = useState(false);
  const [status, setStatus] = useState("draft");

  const [weightUnit, setWeightUnit] = useState<
    "g" | "kg" | "lb" | "oz"
  >("kg");

  const [variantDrafts, setVariantDrafts] = useState<VariantDraft[]>([]);

  const [categoryId, setCategoryId] = useState("");

  function handleImages(files: FileList | null) {
    const nextFiles = files ? Array.from(files) : [];

    const invalidFile = nextFiles.find(
      (file) =>
        !PRODUCT_IMAGE_TYPES.includes(
          file.type as (typeof PRODUCT_IMAGE_TYPES)[number]
        )
    );

    if (invalidFile) {
      setImageError("One or more images have an unsupported format.");
      return;
    }

    const oversizedFile = nextFiles.find(
      (file) => file.size > PRODUCT_IMAGE_MAX_SIZE
    );

    if (oversizedFile) {
      setImageError("Each image must be 5MB or smaller.");
      return;
    }

    setImageError("");
    setSelectedImages(nextFiles);
  }

  function handleDigitalFiles(files: FileList | null) {
    const nextFiles = files ? Array.from(files) : [];

    const invalidFile = nextFiles.find(
      (file) =>
        !DIGITAL_FILE_TYPES.includes(
          file.type as (typeof DIGITAL_FILE_TYPES)[number]
        )
    );

    if (invalidFile) {
      setDigitalFileError("One or more files have an unsupported format.");
      return;
    }

    const oversizedFile = nextFiles.find(
      (file) => file.size > DIGITAL_FILE_MAX_SIZE
    );

    if (oversizedFile) {
      setDigitalFileError("Each digital file must be 100MB or smaller.");
      return;
    }

    setDigitalFileError("");
    setSelectedDigitalFiles(nextFiles);
  }

  function updateVariant(
    index: number,
    field: keyof VariantDraft,
    value: string | boolean
  ) {
    setVariantDrafts((current) =>
      current.map((variant, variantIndex) =>
        variantIndex === index
          ? { ...variant, [field]: value }
          : variant
      )
    );
  }

  function addVariant() {
    setVariantDrafts((current) => [
      ...current,
      createEmptyVariant(current.length),
    ]);
  }

  function removeVariant(index: number) {
    setVariantDrafts((current) =>
      current
        .filter((_, variantIndex) => variantIndex !== index)
        .map((variant, sortOrder) => ({
          ...variant,
          sort_order: sortOrder,
        }))
    );
  }

  const invalidVariant = variantDrafts.some((variant) => {
    const price = Number(variant.price);
    const salePrice =
      variant.sale_price.trim() === ""
        ? null
        : Number(variant.sale_price);

    return (
      !variant.name.trim() ||
      variant.price.trim() === "" ||
      !Number.isFinite(price) ||
      price < 0 ||
      (salePrice !== null &&
        (!Number.isFinite(salePrice) ||
          salePrice < 0 ||
          salePrice >= price))
    );
  });

  return (
    <div className="w-full space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[20px] font-semibold tracking-[-0.4px] text-[#222222]">
          Add product
        </h1>
      </div>

      {error && (
        <div className="rounded-lg border border-[#f3d6d6] bg-[#fff3f3] px-4 py-3 text-[13px] leading-5 text-[#a52d2d]">
          {error}
        </div>
      )}

      <form action={createProduct} className="space-y-5">
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          {/* LEFT COLUMN */}
          <div className="min-w-0 space-y-5">
            <section className={sectionClass}>
              <h2 className={sectionTitleClass}>Product details</h2>

              <div className="mt-5 space-y-5">
                <div>
                  <label className={labelClass} htmlFor="product-name">
                    Product name
                  </label>
                  <input
                    id="product-name"
                    name="name"
                    required
                    minLength={2}
                    maxLength={150}
                    placeholder="Enter product name"
                    className={inputClass}
                  />
                </div>

                <div>
                  <span className={labelClass}>Product type</span>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {(["physical", "digital"] as const).map((type) => (
                      <button
                        key={type}
                        type="button"
                        role="radio"
                        aria-checked={productType === type}
                        onClick={() => setProductType(type)}
                        className={`flex min-h-[68px] items-start gap-3 rounded-lg border p-3.5 text-left transition ${
                          productType === type
                            ? "border-[#F75221] bg-[#fff8f5]"
                            : "border-[#e5e5e5] hover:border-[#cccccc]"
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                            productType === type
                              ? "border-[#F75221]"
                              : "border-[#c8c8c8]"
                          }`}
                        >
                          {productType === type && (
                            <span className="h-2 w-2 rounded-full bg-[#F75221]" />
                          )}
                        </span>

                        <span>
                          <span className="block text-[13px] font-semibold capitalize text-[#222222]">
                            {type}
                          </span>
                          <span className="mt-1 block text-[13px] leading-5 text-[#777777]">
                            {type === "physical"
                              ? "Products that need packaging and delivery."
                              : "Files customers can download after purchase."}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>

                  <input
                    type="hidden"
                    name="product_type"
                    value={productType}
                  />
                </div>

                <div>
                  <label
                    className={labelClass}
                    htmlFor="product-description"
                  >
                    Description
                  </label>
                  <textarea
                    id="product-description"
                    name="description"
                    rows={5}
                    placeholder="Describe your product"
                    className={textareaClass}
                  />
                </div>

                <CustomDropdown
                  label="Category"
                  name="category_id"
                  value={categoryId}
                  onChange={setCategoryId}
                  options={[
                    { label: "No category", value: "" },
                    ...categories.map((category) => ({
                      label: category.name,
                      value: category.id,
                    })),
                  ]}
                />

                <div>
                  <label className={labelClass} htmlFor="product-tags">
                    Tags
                  </label>
                  <input
                    id="product-tags"
                    name="tags"
                    placeholder="e.g. fashion, new arrival, bestseller"
                    className={inputClass}
                  />
                  <p className="mt-1.5 text-[13px] text-[#999999]">
                    Separate tags with commas.
                  </p>
                </div>
              </div>
            </section>

            <section className={sectionClass}>
              <h2 className={sectionTitleClass}>Media</h2>
              <p className={`mt-1 ${mutedTextClass}`}>
                Add clear product images for your storefront and listings.
              </p>

              {selectedImages.length > 0 && (
                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {selectedImages.map((file, index) => (
                    <div
                      key={`${file.name}-${index}`}
                      className="overflow-hidden rounded-lg border border-[#eeeeee] bg-white"
                    >
                      <div className="relative aspect-square bg-[#fafafa]">
                        <img
                          src={URL.createObjectURL(file)}
                          alt={file.name}
                          className="h-full w-full object-cover"
                        />

                        {index === 0 && (
                          <span className="absolute left-2 top-2 rounded-md bg-[#F75221] px-2 py-1 text-[12px] font-medium text-white">
                            Featured
                          </span>
                        )}

                        <button
                          type="button"
                          aria-label={`Remove ${file.name}`}
                          onClick={() =>
                            setSelectedImages((current) =>
                              current.filter((_, i) => i !== index)
                            )
                          }
                          className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#555555] shadow-sm transition hover:bg-[#fff0eb] hover:text-[#F75221]"
                        >
                          <svg
                            viewBox="0 0 20 20"
                            className="h-4 w-4"
                            fill="none"
                            aria-hidden="true"
                          >
                            <path
                              d="m5 5 10 10M15 5 5 15"
                              stroke="currentColor"
                              strokeWidth="1.7"
                              strokeLinecap="round"
                            />
                          </svg>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {selectedImages.length > 0 && (
                <p className="mt-2 text-[13px] text-[#999999]">
                  The first image is displayed as the featured image on your
                  storefront and in product listings.
                </p>
              )}

              <div className="mt-5">
                <label className={labelClass} htmlFor="product-images">
                  {selectedImages.length > 0
                    ? "Add more images"
                    : "Upload product images"}
                </label>

                <input
                  id="product-images"
                  type="file"
                  name="images"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  multiple={productType === "physical"}
                  onChange={(event) => handleImages(event.target.files)}
                  className="block w-full text-[13px] text-[#666666] file:mr-3 file:h-[36px] file:rounded-lg file:border-0 file:bg-[#fff0eb] file:px-4 file:text-[13px] file:font-medium file:text-[#F75221] hover:file:bg-[#ffe6dc]"
                />

                {selectedImages.length > 0 && (
                  <p className="mt-2 text-[13px] text-[#666666]">
                    {selectedImages.length} image(s) selected
                  </p>
                )}

                {imageError && (
                  <p className="mt-2 text-[13px] text-[#c0392b]">
                    {imageError}
                  </p>
                )}

                <p className="mt-2 text-[13px] text-[#999999]">
                  JPEG, PNG, WebP or AVIF. Maximum 5MB per image.
                </p>
              </div>
            </section>

            {productType === "digital" && (
              <section className={sectionClass}>
                <h2 className={sectionTitleClass}>Digital files</h2>
                <p className={`mt-1 ${mutedTextClass}`}>
                  Customers will receive access to these files after purchase.
                </p>

                <div className="mt-5">
                  <label className={labelClass} htmlFor="digital-files">
                    Upload digital files
                  </label>

                  <input
                    id="digital-files"
                    type="file"
                    name="digital_files"
                    multiple
                    required
                    accept=".pdf,.zip,.epub,.mp3,.m4a,.wav,.mp4,.webm,.docx,.pptx"
                    onChange={(event) =>
                      handleDigitalFiles(event.target.files)
                    }
                    className="block w-full text-[13px] text-[#666666] file:mr-3 file:h-[36px] file:rounded-lg file:border-0 file:bg-[#fff0eb] file:px-4 file:text-[13px] file:font-medium file:text-[#F75221] hover:file:bg-[#ffe6dc]"
                  />

                  {selectedDigitalFiles.length > 0 && (
                    <div className="mt-3 space-y-2">
                      {selectedDigitalFiles.map((file, index) => (
                        <div
                          key={`${file.name}-${index}`}
                          className="flex items-center justify-between gap-3 rounded-lg border border-[#eeeeee] px-3 py-3"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-medium text-[#333333]">
                              {file.name}
                            </p>
                            <p className="mt-1 text-[13px] text-[#999999]">
                              {formatFileSize(file.size)}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              setSelectedDigitalFiles((current) =>
                                current.filter((_, i) => i !== index)
                              )
                            }
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#999999] transition hover:bg-[#fff0eb] hover:text-[#F75221]"
                            aria-label={`Remove ${file.name}`}
                          >
                            <svg
                              viewBox="0 0 20 20"
                              className="h-4 w-4"
                              fill="none"
                              aria-hidden="true"
                            >
                              <path
                                d="m5 5 10 10M15 5 5 15"
                                stroke="currentColor"
                                strokeWidth="1.7"
                                strokeLinecap="round"
                              />
                            </svg>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {digitalFileError && (
                    <p className="mt-2 text-[13px] text-[#c0392b]">
                      {digitalFileError}
                    </p>
                  )}

                  <p className="mt-2 text-[13px] text-[#999999]">
                    PDF, ZIP, EPUB, audio, video and supported document
                    formats. Maximum 100MB per file.
                  </p>
                </div>

                <div className="mt-5">
                  <label
                    className={labelClass}
                    htmlFor="download-instructions"
                  >
                    Download instructions
                  </label>

                  <textarea
                    id="download-instructions"
                    name="download_instructions"
                    rows={4}
                    placeholder="Tell customers how to access or use their digital product."
                    className={textareaClass}
                  />

                  <p className="mt-1.5 text-[13px] text-[#999999]">
                    These instructions are separate from your product
                    description.
                  </p>
                </div>
              </section>
            )}

            {productType === "physical" && (
              <section className={sectionClass}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className={sectionTitleClass}>Product variants</h2>
                    <p className={`mt-1 ${mutedTextClass}`}>
                      Create different versions of this product with their
                      own prices, SKUs and stock.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={addVariant}
                    className="inline-flex h-[36px] w-fit shrink-0 items-center justify-center gap-2 rounded-lg border border-[#dedede] px-4 text-[13px] font-medium text-[#444444] transition hover:border-[#F75221] hover:bg-[#fff8f5] hover:text-[#F75221]"
                  >
                    <svg
                      viewBox="0 0 20 20"
                      className="h-4 w-4"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M10 4v12M4 10h12"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                      />
                    </svg>
                    Add variant
                  </button>
                </div>

                <input
                  type="hidden"
                  name="variants"
                  value={JSON.stringify(variantDrafts)}
                />

                {variantDrafts.length === 0 ? (
                  <div className="mt-5 rounded-lg border border-dashed border-[#dedede] bg-[#fcfcfc] px-4 py-8 text-center">
                    <p className="text-[13px] font-medium text-[#333333]">
                      No variants added
                    </p>
                    <p className="mt-1 text-[13px] text-[#999999]">
                      Add options like size, colour or material.
                    </p>
                  </div>
                ) : (
                  <div className="mt-5 space-y-4">
                    {variantDrafts.map((variant, index) => (
                      <div
                        key={`new-variant-${index}`}
                        className="rounded-lg border border-[#eeeeee] p-4"
                      >
                        <div className="mb-4 flex items-center justify-between gap-3">
                          <p className="text-[13px] font-semibold text-[#333333]">
                            Variant {index + 1}
                          </p>

                          <button
                            type="button"
                            onClick={() => removeVariant(index)}
                            className="inline-flex h-[30px] items-center gap-1.5 rounded-md px-2 text-[13px] font-medium text-[#c0392b] transition hover:bg-[#fff5f5]"
                          >
                            Remove
                          </button>
                        </div>

                        <div className="space-y-4">
                          <div>
                            <label
                              className={labelClass}
                              htmlFor={`variant-name-${index}`}
                            >
                              Variant name
                            </label>
                            <input
                              id={`variant-name-${index}`}
                              value={variant.name}
                              onChange={(event) =>
                                updateVariant(index, "name", event.target.value)
                              }
                              placeholder="e.g. Large / Black"
                              className={inputClass}
                            />
                          </div>

                          <div>
                            <label
                              className={labelClass}
                              htmlFor={`variant-sku-${index}`}
                            >
                              SKU
                            </label>
                            <input
                              id={`variant-sku-${index}`}
                              value={variant.sku}
                              onChange={(event) =>
                                updateVariant(index, "sku", event.target.value)
                              }
                              placeholder="Optional variant SKU"
                              className={inputClass}
                            />
                          </div>

                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                              <label
                                className={labelClass}
                                htmlFor={`variant-price-${index}`}
                              >
                                Price (₦)
                              </label>
                              <input
                                id={`variant-price-${index}`}
                                type="number"
                                min="0"
                                step="0.01"
                                value={variant.price}
                                onChange={(event) =>
                                  updateVariant(index, "price", event.target.value)
                                }
                                placeholder="0.00"
                                className={inputClass}
                              />
                            </div>

                            <div>
                              <label
                                className={labelClass}
                                htmlFor={`variant-sale-price-${index}`}
                              >
                                Sale price (₦)
                              </label>
                              <input
                                id={`variant-sale-price-${index}`}
                                type="number"
                                min="0"
                                step="0.01"
                                value={variant.sale_price}
                                onChange={(event) =>
                                  updateVariant(
                                    index,
                                    "sale_price",
                                    event.target.value
                                  )
                                }
                                placeholder="Optional"
                                className={inputClass}
                              />
                            </div>
                          </div>

                          <div>
                            <label
                              className={labelClass}
                              htmlFor={`variant-stock-${index}`}
                            >
                              Stock quantity
                            </label>
                            <input
                              id={`variant-stock-${index}`}
                              type="number"
                              min="0"
                              step="1"
                              value={variant.stock_quantity}
                              onChange={(event) =>
                                updateVariant(
                                  index,
                                  "stock_quantity",
                                  event.target.value
                                )
                              }
                              placeholder="Enter available quantity"
                              className={inputClass}
                            />
                          </div>

                          <label className="flex items-center gap-2.5 text-[13px] text-[#444444]">
                            <input
                              type="checkbox"
                              checked={variant.track_inventory}
                              onChange={(event) =>
                                updateVariant(
                                  index,
                                  "track_inventory",
                                  event.target.checked
                                )
                              }
                              className="h-4 w-4 accent-[#F75221]"
                            />
                            Track inventory for this variant
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {invalidVariant && (
                  <p className="mt-3 text-[13px] text-[#c0392b]">
                    Each variant needs a name and valid price. A sale price
                    must be lower than its regular price.
                  </p>
                )}
              </section>
            )}
          </div>

          {/* RIGHT COLUMN */}
          <div className="min-w-0 space-y-5">
            <section className={sectionClass}>
              <h2 className={sectionTitleClass}>Pricing</h2>

              <div className="mt-5 space-y-4">
                <div>
                  <label
                    className={labelClass}
                    htmlFor="product-price"
                  >
                    Regular price (₦)
                  </label>
                  <input
                    id="product-price"
                    name="price"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    placeholder="0.00"
                    className={inputClass}
                  />
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[13px] font-medium text-[#333333]">
                      Schedule a sale
                    </p>
                    <p className="mt-0.5 text-[13px] text-[#999999]">
                      Offer this product at a discounted price.
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={saleEnabled}
                    onClick={() => setSaleEnabled((current) => !current)}
                    className={`relative h-[22px] w-[40px] shrink-0 rounded-full transition ${
                      saleEnabled ? "bg-[#F75221]" : "bg-[#d7d7d7]"
                    }`}
                  >
                    <span
                      className={`absolute top-[3px] h-4 w-4 rounded-full bg-white shadow-sm transition ${
                        saleEnabled ? "left-[21px]" : "left-[3px]"
                      }`}
                    />
                  </button>
                </div>

                {saleEnabled ? (
                  <div className="space-y-4 rounded-lg border border-[#f0e5e0] bg-[#fffaf7] p-4">
                    <div>
                      <label
                        className={labelClass}
                        htmlFor="product-sale-price"
                      >
                        Sale price (₦)
                      </label>
                      <input
                        id="product-sale-price"
                        name="sale_price"
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="Enter discounted price"
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <DateTimePicker
                        id="sale-start-date"
                        name="sale_start_date"
                        label="Sale starts"
                      />
                      <p className="mt-1.5 text-[13px] text-[#999999]">
                        Leave empty to start the sale immediately.
                      </p>
                    </div>

                    <div>
                      <DateTimePicker
                        id="sale-end-date"
                        name="sale_end_date"
                        label="Sale ends"
                      />
                      <p className="mt-1.5 text-[13px] text-[#999999]">
                        Leave empty for no scheduled end date.
                      </p>
                    </div>
                  </div>
                ) : (
                  <>
                    <input type="hidden" name="sale_price" value="" />
                    <input type="hidden" name="sale_start_date" value="" />
                    <input type="hidden" name="sale_end_date" value="" />
                  </>
                )}
              </div>
            </section>

            {productType === "physical" && (
              <section className={sectionClass}>
                <h2 className={sectionTitleClass}>
                  Inventory and shipping
                </h2>

                <div className="mt-5 space-y-5">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-[13px] font-medium text-[#333333]">
                        Track inventory
                      </p>
                      <p className="mt-0.5 text-[13px] text-[#999999]">
                        Keep track of available product stock.
                      </p>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={trackInventory}
                      onClick={() =>
                        setTrackInventory((current) => !current)
                      }
                      className={`relative h-[22px] w-[40px] shrink-0 rounded-full transition ${
                        trackInventory ? "bg-[#F75221]" : "bg-[#d7d7d7]"
                      }`}
                    >
                      <span
                        className={`absolute top-[3px] h-4 w-4 rounded-full bg-white shadow-sm transition ${
                          trackInventory ? "left-[21px]" : "left-[3px]"
                        }`}
                      />
                    </button>
                  </div>

                  <input
                    type="hidden"
                    name="track_inventory"
                    value={String(trackInventory)}
                  />

                  {trackInventory && (
                    <div>
                      <label
                        className={labelClass}
                        htmlFor="stock-quantity"
                      >
                        Stock quantity
                      </label>
                      <input
                        id="stock-quantity"
                        name="stock_quantity"
                        type="number"
                        min="0"
                        step="1"
                        required
                        defaultValue="0"
                        className={inputClass}
                      />
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-[13px] font-medium text-[#333333]">
                        Allow backorders
                      </p>
                      <p className="mt-0.5 text-[13px] text-[#999999]">
                        Let customers order when stock runs out.
                      </p>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={allowBackorders}
                      onClick={() =>
                        setAllowBackorders((current) => !current)
                      }
                      className={`relative h-[22px] w-[40px] shrink-0 rounded-full transition ${
                        allowBackorders ? "bg-[#F75221]" : "bg-[#d7d7d7]"
                      }`}
                    >
                      <span
                        className={`absolute top-[3px] h-4 w-4 rounded-full bg-white shadow-sm transition ${
                          allowBackorders ? "left-[21px]" : "left-[3px]"
                        }`}
                      />
                    </button>
                  </div>

                  <input
                    type="hidden"
                    name="allow_backorders"
                    value={String(allowBackorders)}
                  />

                  <div>
                    <label className={labelClass} htmlFor="product-sku">
                      SKU
                    </label>
                    <input
                      id="product-sku"
                      name="sku"
                      placeholder="Enter product SKU (optional)"
                      className={inputClass}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        className={labelClass}
                        htmlFor="product-weight"
                      >
                        Weight (optional)
                      </label>
                      <input
                        id="product-weight"
                        name="weight"
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="0.00"
                        className={inputClass}
                      />
                    </div>

                    <CustomDropdown
                      label="Weight unit"
                      name="weight_unit"
                      value={weightUnit}
                      onChange={setWeightUnit}
                      options={[
                        { label: "Kilograms (kg)", value: "kg" },
                        { label: "Grams (g)", value: "g" },
                        { label: "Pounds (lb)", value: "lb" },
                        { label: "Ounces (oz)", value: "oz" },
                      ]}
                    />
                  </div>

                  <div className="border-t border-[#eeeeee] pt-5">
                    <h3 className="text-[14px] font-semibold text-[#333333]">
                      Order quantity limits
                    </h3>
                    <p className="mt-1 text-[13px] text-[#999999]">
                      Control how many units a customer can purchase per
                      order.
                    </p>

                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          className={labelClass}
                          htmlFor="minimum-order"
                        >
                          Minimum order
                        </label>
                        <input
                          id="minimum-order"
                          name="minimum_order"
                          type="number"
                          min="1"
                          step="1"
                          defaultValue="1"
                          required
                          className={inputClass}
                        />
                      </div>

                      <div>
                        <label
                          className={labelClass}
                          htmlFor="maximum-order"
                        >
                          Maximum order
                        </label>
                        <input
                          id="maximum-order"
                          name="maximum_order"
                          type="number"
                          min="1"
                          step="1"
                          placeholder="No limit"
                          className={inputClass}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            )}

            <section className={sectionClass}>
              <h2 className={sectionTitleClass}>Product visibility</h2>

              <div className="mt-4">
                <CustomDropdown
                  label="Product status"
                  name="status"
                  value={status}
                  onChange={setStatus}
                  options={[
                    { label: "Draft", value: "draft" },
                    { label: "Active", value: "active" },
                    { label: "Archived", value: "archived" },
                  ]}
                />

                <p className="mt-2 text-[13px] leading-5 text-[#999999]">
                  {status === "active"
                    ? "This product will be published and available to customers."
                    : status === "draft"
                      ? "This product will be saved as a draft and will not be published."
                      : "This product will be archived and unavailable for purchase."}
                </p>
              </div>
            </section>

            {/* FORM ACTIONS */}
            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#eeeeee] pt-5">
              <Link
                href="/dashboard/products"
                className="inline-flex h-[36px] w-fit items-center justify-center rounded-lg border border-[#dedede] px-5 text-[13px] font-medium text-[#555555] transition hover:bg-[#f8f8f8]"
              >
                Discard
              </Link>

              <SubmitButton />
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
