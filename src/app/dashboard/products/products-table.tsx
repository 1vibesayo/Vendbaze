
"use client";

import Image from "next/image";
import Link from "next/link";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import {
  ChevronDown,
  Copy,
  Download,
  Grid2X2,
  ImageIcon,
  List,
  ListFilter,
  MoreVertical,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";

import {
  bulkDeleteProducts,
  bulkUpdateProducts,
} from "./bulk-actions";
import { deleteProduct } from "./actions";
import { duplicateProduct } from "./duplicate-action";

export type ProductRow = {
  id: string;
  name: string;
  product_type: "physical" | "digital";
  price: number | string;
  sale_price: number | string | null;
  status: "draft" | "active" | "archived";
  stock_quantity: number | null;
  track_inventory: boolean;
  image_urls: string[] | null;
  created_at: string;
  category_id: string | null;
  tags: string[] | null;
};

export type ProductCategory = {
  id: string;
  name: string;
};

type ProductsTableProps = {
  products: ProductRow[];
  categories: ProductCategory[];
  currency: string;
};

type StatusFilter = "all" | "active" | "draft" | "archived";
type ProductTypeFilter = "all" | "physical" | "digital";
type StockFilter = "all" | "in_stock" | "low_stock" | "out_of_stock";

function formatPrice(value: number | string | null, currency: string) {
  const amount = Number(value ?? 0);

  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString()}`;
  }
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function StatusBadge({ status }: { status: ProductRow["status"] }) {
  const styles = {
    active: "bg-[#E1FAED] text-[#218653]",
    draft: "bg-[#F1F2F3] text-[#555555]",
    archived: "bg-[#FFF0E9] text-[#C65B2B]",
  };

  const labels = {
    active: "Published",
    draft: "Draft",
    archived: "Archived",
  };

  return (
    <span
      className={`inline-flex h-[29px] items-center gap-2 rounded-lg px-3 text-[13px] font-medium ${styles[status]}`}
    >
      <span className="h-[7px] w-[7px] rounded-full bg-current" />
      {labels[status]}
    </span>
  );
}

function StockBadge({ product }: { product: ProductRow }) {
  if (product.product_type === "digital" || !product.track_inventory) {
    return <span className="text-[13px] text-[#888888]">Not tracked</span>;
  }

  const quantity = Math.max(0, Number(product.stock_quantity ?? 0));

  if (quantity === 0) {
    return (
      <span className="text-[13px] font-normal text-[#D92D20]">
        Out of stock
      </span>
    );
  }

  if (quantity <= 10) {
    return (
      <span className="text-[13px] font-normal tabular-nums text-[#D92D20]">
        {quantity.toLocaleString()}
      </span>
    );
  }

  return (
    <span className="text-[13px] font-normal tabular-nums text-[#555555]">
      {quantity.toLocaleString()}
    </span>
  );
}

function ProductThumbnail({ product }: { product: ProductRow }) {
  const imageUrl = product.image_urls?.[0];

  return (
    <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#eeeeee] bg-[#F7F7F7] text-[#aaaaaa]">
      {imageUrl ? (
        <Image
          src={imageUrl}
          alt={product.name}
          fill
          unoptimized
          sizes="40px"
          className="object-cover"
        />
      ) : product.product_type === "digital" ? (
        <Download size={17} />
      ) : (
        <ImageIcon size={17} />
      )}
    </div>
  );
}

function downloadCsv(products: ProductRow[], currency: string) {
  const escapeCsv = (value: unknown) => {
    const text = String(value ?? "");
    return `"${text.replace(/"/g, '""')}"`;
  };

  const rows = [
    [
      "Product ID",
      "Product Name",
      "Product Type",
      "Price",
      "Sale Price",
      "Stock",
      "Status",
      "Created At",
    ],
    ...products.map((product) => [
      product.id,
      product.name,
      product.product_type,
      product.price,
      product.sale_price ?? "",
      product.product_type === "digital" || !product.track_inventory
        ? "Not tracked"
        : product.stock_quantity ?? 0,
      product.status,
      formatDate(product.created_at),
    ]),
  ];

  const csv = [
    `Currency: ${formatPrice(0, currency).replace(/[\d\s.,]/g, "")}`,
    "",
    ...rows.map((row) => row.map(escapeCsv).join(",")),
  ].join("\n");

  const blob = new Blob(["\uFEFF", csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `vendbaze-products-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function CustomDropdown({
  value,
  options,
  onChange,
  disabled = false,
}: {
  value: string;
  options: { label: string; value: string }[];
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((option) => option.value === value);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((current) => !current)}
        className={`flex h-9 w-full items-center justify-between gap-3 rounded-lg border border-[#dedede] bg-white px-4 text-left text-[13px] text-[#333333] transition hover:border-[#bbbbbb] disabled:cursor-not-allowed disabled:bg-[#f7f7f7] disabled:text-[#999999] ${
          open ? "border-[#F75221]" : ""
        }`}
      >
        <span className="truncate">
          {selectedOption?.label ?? "Select an option"}
        </span>
        <ChevronDown
          size={15}
          className={`shrink-0 text-[#777777] transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 top-[42px] z-[80] max-h-[220px] w-full overflow-y-auto rounded-lg border border-[#e8e8e8] bg-white p-1 shadow-[0_8px_25px_rgba(0,0,0,0.10)]">
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => {
                onChange(option.value);
                setOpen(false);
              }}
              className={`flex min-h-9 w-full items-center justify-between rounded-md px-3 py-2 text-left text-[13px] transition ${
                value === option.value
                  ? "bg-[#FFF0EB] font-medium text-[#F75221]"
                  : "text-[#444444] hover:bg-[#f7f7f7]"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function ProductActionsMenu({
  product,
  onDelete,
  onDuplicate,
  disabled,
}: {
  product: ProductRow;
  onDelete: () => void;
  onDuplicate: () => void;
  disabled: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  function toggleMenu() {
    if (open) {
      setOpen(false);
      return;
    }

    const rect = triggerRef.current?.getBoundingClientRect();

    if (!rect) return;

    const menuWidth = 190;
    const menuHeight = 142;
    const gap = 6;

    let top = rect.bottom + gap;

    if (top + menuHeight > window.innerHeight - 8) {
      top = rect.top - menuHeight - gap;
    }

    const left = Math.max(
      8,
      Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8)
    );

    setPosition({ top, left });
    setOpen(true);
  }

  useEffect(() => {
    if (!open) return;

    function handleOutsideClick(event: MouseEvent) {
      const target = event.target as Node;

      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }

      setOpen(false);
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    function handleViewportChange() {
      setOpen(false);
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    window.addEventListener("resize", handleViewportChange);
    window.addEventListener("scroll", handleViewportChange, true);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("scroll", handleViewportChange, true);
    };
  }, [open]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={toggleMenu}
        aria-label={`Actions for ${product.name}`}
        aria-expanded={open}
        className="flex h-9 w-9 items-center justify-center rounded-lg text-[#777777] transition hover:bg-[#FFF0EB] hover:text-[#F75221] disabled:opacity-50"
      >
        <MoreVertical size={18} />
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            style={{
              position: "fixed",
              top: position.top,
              left: position.left,
            }}
            className="z-[9999] w-[190px] rounded-xl border border-[#e8e8e8] bg-white p-1.5 shadow-[0_8px_30px_rgba(0,0,0,0.14)]"
          >
            <Link
              href={`/dashboard/products/${product.id}/edit`}
              onClick={() => setOpen(false)}
              className="flex h-10 items-center gap-3 rounded-lg px-3 text-[13px] text-[#444444] transition hover:bg-[#f7f7f7]"
            >
              <Pencil size={15} className="text-[#777777]" />
              Edit product
            </Link>

            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                setOpen(false);
                onDuplicate();
              }}
              className="flex h-10 w-full items-center gap-3 rounded-lg px-3 text-left text-[13px] text-[#444444] transition hover:bg-[#f7f7f7] disabled:opacity-50"
            >
              <Copy size={15} className="text-[#777777]" />
              Duplicate product
            </button>

            <div className="my-1 border-t border-[#eeeeee]" />

            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                setOpen(false);
                onDelete();
              }}
              className="flex h-10 w-full items-center gap-3 rounded-lg px-3 text-left text-[13px] text-[#C0392B] transition hover:bg-[#FFF3F1] disabled:opacity-50"
            >
              <Trash2 size={15} />
              Delete product
            </button>
          </div>,
          document.body
        )}
    </>
  );
}

export default function ProductsTable({
  products,
  categories,
  currency,
}: ProductsTableProps) {
  const router = useRouter();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [productTypeFilter, setProductTypeFilter] =
    useState<ProductTypeFilter>("all");
  const [stockFilter, setStockFilter] = useState<StockFilter>("all");
  const [filterOpen, setFilterOpen] = useState(false);
  const [view, setView] = useState<"list" | "grid">("list");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editOpen, setEditOpen] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [isPending, startTransition] = useTransition();

  const filterContainerRef = useRef<HTMLDivElement>(null);

  const [editCategory, setEditCategory] = useState("");
  const [editTags, setEditTags] = useState("");
  const [editStatus, setEditStatus] = useState("");
  const [editPrice, setEditPrice] = useState("");

  const [applyCategory, setApplyCategory] = useState(false);
  const [applyTags, setApplyTags] = useState(false);
  const [applyStatus, setApplyStatus] = useState(false);
  const [applyPrice, setApplyPrice] = useState(false);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        filterContainerRef.current &&
        !filterContainerRef.current.contains(event.target as Node)
      ) {
        setFilterOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setFilterOpen(false);
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return products.filter((product) => {
      const matchesSearch =
        !query || product.name.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "all" || product.status === statusFilter;

      const matchesType =
        productTypeFilter === "all" ||
        product.product_type === productTypeFilter;

      let matchesStock = true;

      if (stockFilter !== "all") {
        if (product.product_type === "digital" || !product.track_inventory) {
          matchesStock = false;
        } else {
          const quantity = Math.max(0, Number(product.stock_quantity ?? 0));

          if (stockFilter === "in_stock") matchesStock = quantity > 10;
          if (stockFilter === "low_stock") {
            matchesStock = quantity > 0 && quantity <= 10;
          }
          if (stockFilter === "out_of_stock") matchesStock = quantity === 0;
        }
      }

      return matchesSearch && matchesStatus && matchesType && matchesStock;
    });
  }, [products, search, statusFilter, productTypeFilter, stockFilter]);

  const selectedProducts = products.filter((product) =>
    selectedIds.includes(product.id)
  );

  const allVisibleSelected =
    filteredProducts.length > 0 &&
    filteredProducts.every((product) => selectedIds.includes(product.id));

  const inventoryValue = products.reduce((total, product) => {
    if (product.product_type !== "physical" || !product.track_inventory) {
      return total;
    }

    const regularPrice = Number(product.price ?? 0);
    const salePrice =
      product.sale_price !== null && product.sale_price !== ""
        ? Number(product.sale_price)
        : NaN;

    const unitPrice = Number.isFinite(salePrice)
      ? salePrice
      : regularPrice;

    const quantity = Number(product.stock_quantity ?? 0);

    if (
      !Number.isFinite(unitPrice) ||
      !Number.isFinite(quantity) ||
      unitPrice < 0 ||
      quantity < 0
    ) {
      return total;
    }

    return total + unitPrice * quantity;
  }, 0);

  const digitalProductCount = products.filter(
    (product) => product.product_type === "digital"
  ).length;

  const orderCount = 0;

  function toggleProduct(id: string) {
    setSelectedIds((current) =>
      current.includes(id)
        ? current.filter((selectedId) => selectedId !== id)
        : [...current, id]
    );
  }

  function toggleAllVisible() {
    if (allVisibleSelected) {
      const visibleIds = new Set(filteredProducts.map((product) => product.id));
      setSelectedIds((current) =>
        current.filter((id) => !visibleIds.has(id))
      );
    } else {
      setSelectedIds((current) => [
        ...new Set([
          ...current,
          ...filteredProducts.map((product) => product.id),
        ]),
      ]);
    }
  }

  function clearSelection() {
    setSelectedIds([]);
  }

  function handleExportSelected() {
    if (!selectedProducts.length) return;
    downloadCsv(selectedProducts, currency);
  }

  function handleExportAll() {
    downloadCsv(filteredProducts, currency);
  }

  function openBulkEdit() {
    setEditCategory("");
    setEditTags("");
    setEditStatus("");
    setEditPrice("");
    setApplyCategory(false);
    setApplyTags(false);
    setApplyStatus(false);
    setApplyPrice(false);
    setEditOpen(true);
  }

  function handleBulkUpdate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const updates: {
      category_id?: string | null;
      tags?: string[];
      status?: "draft" | "active" | "archived";
      price?: number;
    } = {};

    if (applyCategory) updates.category_id = editCategory || null;

    if (applyTags) {
      updates.tags = editTags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean);
    }

    if (applyStatus) {
      if (!editStatus) {
        setFeedback("Choose a status to apply.");
        return;
      }

      updates.status = editStatus as "draft" | "active" | "archived";
    }

    if (applyPrice) {
      const price = Number(editPrice);

      if (!editPrice.trim() || !Number.isFinite(price) || price < 0) {
        setFeedback("Enter a valid price.");
        return;
      }

      updates.price = price;
    }

    if (!Object.keys(updates).length) {
      setFeedback("Select at least one field to update.");
      return;
    }

    startTransition(async () => {
      const result = await bulkUpdateProducts(selectedIds, updates);

      if (!result.success) {
        setFeedback(result.error || "Unable to update products.");
        return;
      }

      setEditOpen(false);
      setSelectedIds([]);
      setFeedback("Selected products updated successfully.");
      router.refresh();
    });
  }

  function handleBulkDelete() {
    if (!selectedIds.length) return;

    const confirmed = window.confirm(
      `Are you sure you want to permanently delete ${selectedIds.length} selected product${selectedIds.length === 1 ? "" : "s"}? This will also remove their uploaded files.`
    );

    if (!confirmed) return;

    startTransition(async () => {
      const result = await bulkDeleteProducts(selectedIds);

      if (!result.success) {
        setFeedback(result.error || "Unable to delete products.");
        return;
      }

      setSelectedIds([]);
      setFeedback("Selected products deleted successfully.");
      router.refresh();
    });
  }

  function handleDeleteProduct(product: ProductRow) {
    const confirmed = window.confirm(
      `Are you sure you want to permanently delete "${product.name}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    startTransition(async () => {
      await deleteProduct(product.id);
    });
  }

  function handleDuplicateProduct(product: ProductRow) {
    startTransition(async () => {
      const result = await duplicateProduct(product.id);

      if (!result.success) {
        setFeedback(result.error || "Unable to duplicate this product.");
        return;
      }

      setFeedback(`"${product.name}" was duplicated successfully.`);
      router.refresh();
    });
  }

  const summaryCards = [
    {
      label: "Total products",
      value: products.length.toLocaleString(),
    },
    {
      label: "Digital products",
      value: digitalProductCount.toLocaleString(),
    },
    {
      label: "Inventory value",
      value: formatPrice(inventoryValue, currency),
    },
    {
      label: "Orders",
      value: orderCount.toLocaleString(),
    },
  ];

  return (
    <div className="w-full pb-24">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-[#171717]">
            Products
          </h1>
          <p className="mt-1 text-[13px] text-[#777777]">
            Manage the products available in your storefront.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportAll}
            className="inline-flex h-9 w-fit items-center justify-center gap-2 rounded-lg border border-[#dedede] bg-white px-4 text-[13px] font-medium text-[#333333] transition hover:bg-[#f8f8f8]"
          >
            <Download size={15} />
            Export
          </button>

          <Link
            href="/dashboard/products/new"
            className="inline-flex h-9 w-fit items-center justify-center gap-2 rounded-lg bg-[#F75221] px-5 text-[13px] font-medium text-white transition hover:bg-[#e8491c]"
          >
            <Plus size={16} />
            Add product
          </Link>
        </div>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {summaryCards.map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-[#EAEAEA] bg-white p-1"
          >
            <div className="rounded-lg bg-white px-3 pb-2 pt-3">
              <p className="text-[13px] font-semibold text-[#555555]">
                {card.label}
              </p>
            </div>

            <div className="rounded-lg bg-[#F3F3F3] px-3 py-3">
              <p className="text-[23px] font-semibold tracking-[-0.03em] text-[#222222] tabular-nums">
                {card.value}
              </p>
            </div>
          </div>
        ))}
      </div>

      {feedback && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-[#EAEAEA] bg-white px-4 py-3 text-[13px] text-[#444444]">
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback("")}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#777777] hover:bg-[#f5f5f5]"
            aria-label="Dismiss message"
          >
            <X size={15} />
          </button>
        </div>
      )}

      <div className="overflow-visible rounded-xl border border-[#EAEAEA] bg-white">
        <div className="flex flex-col gap-3 border-b border-[#eeeeee] p-4 xl:flex-row xl:items-center xl:justify-between">
  {/* Search and filter row */}
  <div className="flex w-full items-center gap-2 xl:w-auto">
    <div className="relative min-w-0 flex-1 sm:w-[260px] sm:flex-none">
      <Search
        size={16}
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#999999]"
      />
      <input
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Search by product name"
        className="h-9 w-full rounded-lg border border-[#dedede] bg-white pl-9 pr-3 text-[13px] text-[#333333] outline-none placeholder:text-[13px] placeholder:text-[#aaaaaa] focus:border-[#F75221]"
      />
    </div>

    <div ref={filterContainerRef} className="relative z-20 shrink-0">
      <button
        type="button"
        onClick={() => setFilterOpen((open) => !open)}
        className={`inline-flex h-9 items-center justify-center gap-2 rounded-lg border px-3 text-[13px] font-medium transition ${
          filterOpen ||
          productTypeFilter !== "all" ||
          stockFilter !== "all"
            ? "border-[#F75221] bg-[#FFF8F5] text-[#F75221]"
            : "border-[#dedede] bg-white text-[#444444] hover:bg-[#f8f8f8]"
        }`}
      >
        <ListFilter size={15} />
        Filter
        <ChevronDown
          size={13}
          className={`transition-transform ${
            filterOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {filterOpen && (
        <div className="absolute left-0 top-11 z-[60] w-[250px] rounded-xl border border-[#e8e8e8] bg-white p-4 shadow-[0_8px_30px_rgba(0,0,0,0.10)]">
          <div className="mb-3">
            <label className="mb-1.5 block text-[13px] font-medium text-[#333333]">
              Product type
            </label>
            <CustomDropdown
              value={productTypeFilter}
              onChange={(value) =>
                setProductTypeFilter(value as ProductTypeFilter)
              }
              options={[
                { value: "all", label: "All types" },
                { value: "physical", label: "Physical" },
                { value: "digital", label: "Digital" },
              ]}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[13px] font-medium text-[#333333]">
              Stock status
            </label>
            <CustomDropdown
              value={stockFilter}
              onChange={(value) => setStockFilter(value as StockFilter)}
              options={[
                { value: "all", label: "All stock levels" },
                { value: "in_stock", label: "In stock" },
                { value: "low_stock", label: "Low stock" },
                { value: "out_of_stock", label: "Out of stock" },
              ]}
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setProductTypeFilter("all");
              setStockFilter("all");
            }}
            className="mt-3 text-[13px] font-medium text-[#F75221] hover:underline"
          >
            Clear filters
          </button>
        </div>
      )}
    </div>
  </div>

  {/* View controls and status tabs */}
  <div className="flex w-full items-center justify-between gap-3 xl:w-auto xl:justify-end">
    {/* Grid/List switcher: extreme left */}
    <div className="flex h-9 shrink-0 items-center overflow-hidden rounded-lg border border-[#E5E5E5] bg-white">
      <button
        type="button"
        onClick={() => setView("grid")}
        aria-label="Grid view"
        aria-pressed={view === "grid"}
        className={`flex h-9 w-10 items-center justify-center transition ${
          view === "grid"
            ? "text-[#222222]"
            : "text-[#aaaaaa] hover:bg-[#f8f8f8] hover:text-[#555555]"
        }`}
      >
        <Grid2X2 size={17} strokeWidth={view === "grid" ? 2.7 : 1.7} />
      </button>

      <div className="h-5 w-px bg-[#E5E5E5]" />

      <button
        type="button"
        onClick={() => setView("list")}
        aria-label="List view"
        aria-pressed={view === "list"}
        className={`flex h-9 w-10 items-center justify-center transition ${
          view === "list"
            ? "text-[#222222]"
            : "text-[#aaaaaa] hover:bg-[#f8f8f8] hover:text-[#555555]"
        }`}
      >
        <List size={18} strokeWidth={view === "list" ? 2.7 : 1.7} />
      </button>
    </div>

    {/* Status tabs: extreme right, content-width */}
    <div className="flex w-fit max-w-[calc(100%-92px)] shrink-0 items-center gap-1 overflow-x-auto rounded-lg bg-[#F7F7F7] p-1">
      {(
        [
          ["all", "All"],
          ["active", "Active"],
          ["draft", "Drafts"],
          ["archived", "Archived"],
        ] as const
      ).map(([value, label]) => (
        <button
          key={value}
          type="button"
          onClick={() => setStatusFilter(value)}
          className={`h-8 shrink-0 rounded-md px-3 text-[13px] font-medium transition ${
            statusFilter === value
              ? "bg-white text-[#222222] shadow-sm"
              : "text-[#666666] hover:text-[#222222]"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  </div>
</div>

        {filteredProducts.length === 0 ? (
          <div className="flex min-h-[300px] flex-col items-center justify-center px-5 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#FFF0EB] text-[#F75221]">
              <Package size={23} />
            </div>

            <h3 className="text-[16px] font-semibold text-[#222222]">
              {products.length === 0
                ? "No products yet"
                : "No matching products"}
            </h3>

            <p className="mt-2 max-w-[340px] text-[13px] leading-6 text-[#777777]">
              {products.length === 0
                ? "Add your first physical or digital product to start building your storefront catalogue."
                : "Try changing your search or filters to find what you are looking for."}
            </p>

            {products.length === 0 && (
              <Link
                href="/dashboard/products/new"
                className="mt-5 inline-flex h-9 items-center gap-2 rounded-lg bg-[#F75221] px-5 text-[13px] font-medium text-white hover:bg-[#e8491c]"
              >
                <Plus size={15} />
                Add your first product
              </Link>
            )}
          </div>
        ) : view === "list" ? (
          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead>
                <tr className="h-11 border-b border-[#eeeeee] bg-white text-[13px] font-medium text-[#555555]">
                  <th className="w-12 px-4">
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={toggleAllVisible}
                      aria-label="Select all visible products"
                      className="h-4 w-4 cursor-pointer rounded accent-[#F75221]"
                    />
                  </th>
                  <th className="px-3 font-medium">Product name</th>
                  <th className="px-3 font-medium">Price</th>
                  <th className="px-3 font-medium">Stock</th>
                  <th className="px-3 font-medium">Status</th>
                  <th className="w-14 px-3" />
                </tr>
              </thead>

              <tbody>
                {filteredProducts.map((product) => {
                  const selected = selectedIds.includes(product.id);

                  return (
                    <tr
                      key={product.id}
                      className={`h-[60px] border-b border-[#eeeeee] transition last:border-b-0 ${
                        selected ? "bg-[#FFF9F6]" : "hover:bg-[#FCFCFC]"
                      }`}
                    >
                      <td className="px-4">
                        <input
                          type="checkbox"
                          checked={selected}
                          onChange={() => toggleProduct(product.id)}
                          aria-label={`Select ${product.name}`}
                          className="h-4 w-4 cursor-pointer rounded accent-[#F75221]"
                        />
                      </td>

                      <td className="px-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <ProductThumbnail product={product} />
                          <div className="min-w-0">
                            <p className="max-w-[280px] truncate text-[13px] font-medium text-[#292929]">
                              {product.name}
                            </p>
                            <p className="mt-0.5 text-[13px] capitalize text-[#888888]">
                              {product.product_type} product
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-3">
                        <p className="text-[13px] font-semibold text-[#292929]">
                          {formatPrice(
                            product.sale_price ?? product.price,
                            currency
                          )}
                        </p>
                        {product.sale_price !== null && (
                          <p className="mt-0.5 text-[13px] text-[#888888] line-through">
                            {formatPrice(product.price, currency)}
                          </p>
                        )}
                      </td>

                      <td className="px-3">
                        <StockBadge product={product} />
                      </td>

                      <td className="px-3">
                        <StatusBadge status={product.status} />
                      </td>

                      <td className="px-3">
                        <ProductActionsMenu
                          product={product}
                          onDelete={() => handleDeleteProduct(product)}
                          onDuplicate={() => handleDuplicateProduct(product)}
                          disabled={isPending}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredProducts.map((product) => {
              const selected = selectedIds.includes(product.id);

              return (
                <div
                  key={product.id}
                  className={`rounded-xl border p-4 transition ${
                    selected
                      ? "border-[#F75221] bg-[#FFF9F6]"
                      : "border-[#eeeeee] bg-white hover:border-[#d5d5d5]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => toggleProduct(product.id)}
                      aria-label={`Select ${product.name}`}
                      className="mt-1 h-4 w-4 cursor-pointer rounded accent-[#F75221]"
                    />

                    <ProductActionsMenu
                      product={product}
                      onDelete={() => handleDeleteProduct(product)}
                      onDuplicate={() => handleDuplicateProduct(product)}
                      disabled={isPending}
                    />
                  </div>

                  <div className="mt-3 flex items-center gap-3">
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-[#eeeeee] bg-[#F7F7F7]">
                      {product.image_urls?.[0] ? (
                        <Image
                          src={product.image_urls[0]}
                          alt={product.name}
                          fill
                          unoptimized
                          sizes="56px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-[#aaaaaa]">
                          {product.product_type === "digital" ? (
                            <Download size={20} />
                          ) : (
                            <ImageIcon size={20} />
                          )}
                        </div>
                      )}
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-medium text-[#292929]">
                        {product.name}
                      </p>
                      <p className="mt-1 text-[13px] capitalize text-[#888888]">
                        {product.product_type} product
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[14px] font-semibold text-[#292929]">
                        {formatPrice(
                          product.sale_price ?? product.price,
                          currency
                        )}
                      </p>
                      {product.sale_price !== null && (
                        <p className="text-[13px] text-[#888888] line-through">
                          {formatPrice(product.price, currency)}
                        </p>
                      )}
                    </div>
                    <StatusBadge status={product.status} />
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-[#eeeeee] pt-3">
                    <span className="text-[13px] text-[#888888]">Stock</span>
                    <StockBadge product={product} />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex flex-col gap-2 border-t border-[#eeeeee] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[13px] text-[#777777]">
            Showing {filteredProducts.length} of {products.length} products
          </p>
          <p className="text-[13px] text-[#999999]">
            {selectedIds.length > 0
              ? `${selectedIds.length} selected`
              : "Select products to perform bulk actions"}
          </p>
        </div>
      </div>

      {selectedIds.length > 0 && (
        <div className="fixed bottom-6 left-1/2 z-40 flex max-w-[calc(100vw-24px)] -translate-x-1/2 items-center gap-2 overflow-x-auto rounded-xl border border-[#E6E6E6] bg-white px-3 py-2 shadow-[0_8px_30px_rgba(0,0,0,0.14)]">
          <span className="shrink-0 whitespace-nowrap text-[13px] font-semibold text-[#333333]">
            {selectedIds.length} Selected
          </span>

          <div className="mx-1 h-6 w-px shrink-0 bg-[#eeeeee]" />

          <button
            type="button"
            onClick={handleExportSelected}
            disabled={isPending}
            className="inline-flex h-9 shrink-0 items-center gap-2 rounded-lg border border-[#dedede] px-3 text-[13px] font-medium text-[#444444] transition hover:bg-[#f8f8f8] disabled:opacity-50"
          >
            <Download size={15} />
            Export
          </button>

          <button
            type="button"
            onClick={openBulkEdit}
            disabled={isPending}
            className="inline-flex h-9 shrink-0 items-center gap-2 rounded-lg border border-[#dedede] px-3 text-[13px] font-medium text-[#444444] transition hover:bg-[#f8f8f8] disabled:opacity-50"
          >
            <Pencil size={14} />
            Edit Info
          </button>

          <button
            type="button"
            onClick={handleBulkDelete}
            disabled={isPending}
            className="inline-flex h-9 shrink-0 items-center gap-2 rounded-lg border border-[#dedede] px-3 text-[13px] font-medium text-[#444444] transition hover:border-[#F2CACA] hover:bg-[#FFF4F4] hover:text-[#B42318] disabled:opacity-50"
          >
            <Trash2 size={15} />
            Delete
          </button>

          <button
            type="button"
            onClick={clearSelection}
            disabled={isPending}
            aria-label="Clear selection"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#777777] transition hover:bg-[#f5f5f5]"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {editOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="bulk-edit-title"
            className="my-auto w-full max-w-[480px] rounded-2xl border border-[#eeeeee] bg-white p-5 shadow-[0_16px_50px_rgba(0,0,0,0.18)]"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="bulk-edit-title"
                  className="text-[17px] font-semibold text-[#222222]"
                >
                  Edit selected products
                </h2>
                <p className="mt-1 text-[13px] text-[#888888]">
                  Choose which information to apply to {selectedIds.length}{" "}
                  selected products.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setEditOpen(false)}
                disabled={isPending}
                aria-label="Close bulk edit"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#777777] hover:bg-[#f5f5f5]"
              >
                <X size={17} />
              </button>
            </div>

            <form onSubmit={handleBulkUpdate} className="mt-5 space-y-4">
              <div className="rounded-xl border border-[#eeeeee] p-3">
                <label className="flex cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    checked={applyCategory}
                    onChange={(event) => setApplyCategory(event.target.checked)}
                    className="h-4 w-4 accent-[#F75221]"
                  />
                  <span className="text-[13px] font-medium text-[#333333]">
                    Update category
                  </span>
                </label>

                <div className="mt-3">
                  <CustomDropdown
                    value={editCategory}
                    onChange={setEditCategory}
                    disabled={!applyCategory}
                    options={[
                      { value: "", label: "No category" },
                      ...categories.map((category) => ({
                        value: category.id,
                        label: category.name,
                      })),
                    ]}
                  />
                </div>
              </div>

              <div className="rounded-xl border border-[#eeeeee] p-3">
                <label className="flex cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    checked={applyTags}
                    onChange={(event) => setApplyTags(event.target.checked)}
                    className="h-4 w-4 accent-[#F75221]"
                  />
                  <span className="text-[13px] font-medium text-[#333333]">
                    Replace tags
                  </span>
                </label>

                <input
                  value={editTags}
                  onChange={(event) => setEditTags(event.target.value)}
                  disabled={!applyTags}
                  placeholder="e.g. fashion, summer, accessories"
                  className="mt-3 h-9 w-full rounded-lg border border-[#dedede] bg-white px-4 text-[13px] outline-none placeholder:text-[#aaaaaa] focus:border-[#F75221] disabled:bg-[#f7f7f7]"
                />
                <p className="mt-1.5 text-[13px] text-[#999999]">
                  Separate tags with commas. This replaces existing tags.
                </p>
              </div>

              <div className="rounded-xl border border-[#eeeeee] p-3">
                <label className="flex cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    checked={applyStatus}
                    onChange={(event) => setApplyStatus(event.target.checked)}
                    className="h-4 w-4 accent-[#F75221]"
                  />
                  <span className="text-[13px] font-medium text-[#333333]">
                    Update status
                  </span>
                </label>

                <div className="mt-3">
                  <CustomDropdown
                    value={editStatus}
                    onChange={setEditStatus}
                    disabled={!applyStatus}
                    options={[
                      { value: "", label: "Choose status" },
                      { value: "active", label: "Published" },
                      { value: "draft", label: "Draft" },
                      { value: "archived", label: "Archived" },
                    ]}
                  />
                </div>
              </div>

              <div className="rounded-xl border border-[#eeeeee] p-3">
                <label className="flex cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    checked={applyPrice}
                    onChange={(event) => setApplyPrice(event.target.checked)}
                    className="h-4 w-4 accent-[#F75221]"
                  />
                  <span className="text-[13px] font-medium text-[#333333]">
                    Update price
                  </span>
                </label>

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={editPrice}
                  onChange={(event) => setEditPrice(event.target.value)}
                  disabled={!applyPrice}
                  placeholder="Enter price"
                  className="mt-3 h-9 w-full rounded-lg border border-[#dedede] bg-white px-4 text-[13px] outline-none placeholder:text-[#aaaaaa] focus:border-[#F75221] disabled:bg-[#f7f7f7]"
                />
                <p className="mt-1.5 text-[13px] text-[#999999]">
                  This updates the regular price. Existing sale prices are kept
                  if they remain lower than the new price.
                </p>
              </div>

              <div className="flex justify-end gap-2 border-t border-[#eeeeee] pt-4">
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  disabled={isPending}
                  className="inline-flex h-9 items-center justify-center rounded-lg border border-[#dedede] px-4 text-[13px] font-medium text-[#444444] hover:bg-[#f8f8f8]"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-[#F75221] px-5 text-[13px] font-medium text-white transition hover:bg-[#e8491c] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isPending ? "Saving..." : "Save changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
