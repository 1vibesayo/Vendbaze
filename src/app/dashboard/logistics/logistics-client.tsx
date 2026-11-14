
"use client";

import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  Truck,
  MapPin,
  Package,
  Plus,
  Pencil,
  Trash2,
  RefreshCw,
  Save,
  Loader2,
  Check,
  Globe,
  MapPinned,
  X,
  Info,
} from "lucide-react";

type ManualOption = {
  id: string;
  name: string;
  state: string;
  amount: number;
  enabled: boolean;
};

type LogisticsSettings = {
  selected_method: "manual" | "automatic";
  pickup: {
    enabled: boolean;
    location_name: string;
    address: string;
    state: string;
    city: string;
    instructions: string;
  };
  manual: {
    enabled: boolean;
    options: ManualOption[];
  };
  automatic: {
    enabled: boolean;
    selected_couriers: string[];
  };
};

type Courier = {
  name: string;
  service_code: string;
  pin_image?: string;
  origin_country?: string;
  domestic: boolean;
  international: boolean;
  express: boolean;
  status: string;
  package_categories: Array<{
    id: string;
    category: string;
  }>;
};

type ApiResponse = {
  success?: boolean;
  error?: string;
  settings?: LogisticsSettings;
  couriers?: Courier[];
};

const states = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi",
  "Bayelsa", "Benue", "Borno", "Cross River", "Delta",
  "Ebonyi", "Edo", "Ekiti", "Enugu", "FCT",
  "Gombe", "Imo", "Jigawa", "Kaduna", "Kano",
  "Katsina", "Kebbi", "Kogi", "Kwara", "Lagos",
  "Nasarawa", "Niger", "Ogun", "Ondo", "Osun",
  "Oyo", "Plateau", "Rivers", "Sokoto", "Taraba",
  "Yobe", "Zamfara",
];

const inputClass =
  "h-10 w-full rounded-lg border border-[#E5E5E5] bg-white px-3 text-[13px] text-[#222] outline-none transition focus:border-[#F75221] focus:ring-2 focus:ring-[#F75221]/10";

const labelClass =
  "mb-1.5 block text-[13px] font-medium text-[#444]";

const defaultSettings: LogisticsSettings = {
  selected_method: "manual",
  pickup: {
    enabled: false,
    location_name: "",
    address: "",
    state: "",
    city: "",
    instructions: "",
  },
  manual: {
    enabled: false,
    options: [],
  },
  automatic: {
    enabled: false,
    selected_couriers: [],
  },
};

function normalizeSettings(
  value: Partial<LogisticsSettings> | null | undefined
): LogisticsSettings {
  return {
    selected_method:
      value?.selected_method === "automatic"
        ? "automatic"
        : "manual",

    pickup: {
      ...defaultSettings.pickup,
      ...(value?.pickup || {}),
    },

    manual: {
      enabled: value?.manual?.enabled ?? false,
      options: Array.isArray(value?.manual?.options)
        ? value.manual.options
        : [],
    },

    automatic: {
      enabled: value?.automatic?.enabled ?? false,
      selected_couriers: Array.isArray(
        value?.automatic?.selected_couriers
      )
        ? value.automatic.selected_couriers
        : [],
    },
  };
}

function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label className={labelClass}>{label}</label>
      {children}
    </div>
  );
}

function Switch({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition ${
        checked ? "bg-[#F75221]" : "bg-[#D4D4D4]"
      }`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${
          checked ? "left-[22px]" : "left-0.5"
        }`}
      />
    </button>
  );
}

function SectionHeader({
  title,
  description,
  checked,
  onToggle,
}: {
  title: string;
  description: string;
  checked: boolean;
  onToggle: (value: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <h2 className="text-[15px] font-semibold text-[#222]">
          {title}
        </h2>
        <p className="mt-1 text-[13px] text-[#777]">
          {description}
        </p>
      </div>
      <Switch checked={checked} onChange={onToggle} />
    </div>
  );
}

export default function LogisticsClient({
  initialSettings,
}: {
  initialSettings: Partial<LogisticsSettings>;
}) {
  const [settings, setSettings] = useState<LogisticsSettings>(
    () => normalizeSettings(initialSettings)
  );

  const [couriers, setCouriers] = useState<Courier[]>([]);
  const [courierLoading, setCourierLoading] = useState(false);
  const [courierError, setCourierError] = useState("");

  const [activeTab, setActiveTab] = useState<
    "local" | "international"
  >("local");

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [showOptionForm, setShowOptionForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const [optionForm, setOptionForm] = useState({
    name: "",
    state: "",
    amount: "",
  });

  function updatePickup(
    key: keyof LogisticsSettings["pickup"],
    value: string | boolean
  ) {
    setSettings((current) => ({
      ...current,
      pickup: {
        ...current.pickup,
        [key]: value,
      },
    }));
  }

  function updateMethod(
    key: "manual" | "automatic",
    value: boolean
  ) {
    setSettings((current) => ({
      ...current,
      [key]: {
        ...current[key],
        enabled: value,
      },
    }));
  }

  async function loadCouriers() {
    setCourierLoading(true);
    setCourierError("");

    try {
      const response = await fetch(
        "/api/logistics/shipbubble/couriers",
        { cache: "no-store" }
      );

      const result = (await response.json()) as ApiResponse;

      if (!response.ok) {
        throw new Error(
          result.error || "Unable to load courier services."
        );
      }

      if (!Array.isArray(result.couriers)) {
        throw new Error("Invalid courier response from server.");
      }

      setCouriers(result.couriers);
    } catch (err: unknown) {
      setCourierError(
        err instanceof Error
          ? err.message
          : "Unable to load Shipbubble couriers."
      );
    } finally {
      setCourierLoading(false);
    }
  }

  useEffect(() => {
    if (settings.selected_method === "automatic") {
      void loadCouriers();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.selected_method]);

  const visibleCouriers = useMemo(() => {
    return couriers.filter((courier) =>
      activeTab === "local"
        ? courier.domestic
        : courier.international
    );
  }, [couriers, activeTab]);

  const operationalCount = visibleCouriers.filter(
    (courier) => courier.status.toLowerCase() === "operational"
  ).length;

  function toggleCourier(code: string) {
    setSettings((current) => {
      const selected =
        current.automatic.selected_couriers;

      return {
        ...current,
        automatic: {
          ...current.automatic,
          selected_couriers: selected.includes(code)
            ? selected.filter((item) => item !== code)
            : [...selected, code],
        },
      };
    });
  }

  function openAddForm() {
    setEditingId(null);
    setOptionForm({
      name: "",
      state: "",
      amount: "",
    });
    setShowOptionForm(true);
  }

  function openEditForm(option: ManualOption) {
    setEditingId(option.id);
    setOptionForm({
      name: option.name,
      state: option.state,
      amount: String(option.amount),
    });
    setShowOptionForm(true);
  }

  function saveManualOption() {
    const amount = Number(optionForm.amount);

    if (
      !optionForm.name.trim() ||
      !optionForm.state ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      setError("Complete all delivery option fields correctly.");
      return;
    }

    const option: ManualOption = {
      id: editingId || crypto.randomUUID(),
      name: optionForm.name.trim(),
      state: optionForm.state,
      amount,
      enabled: true,
    };

    setSettings((current) => ({
      ...current,
      manual: {
        ...current.manual,
        options: editingId
          ? current.manual.options.map((item) =>
              item.id === editingId
                ? { ...item, ...option }
                : item
            )
          : [...current.manual.options, option],
      },
    }));

    setShowOptionForm(false);
    setEditingId(null);
    setError("");
  }

  function toggleManualOption(id: string) {
    setSettings((current) => ({
      ...current,
      manual: {
        ...current.manual,
        options: current.manual.options.map((option) =>
          option.id === id
            ? { ...option, enabled: !option.enabled }
            : option
        ),
      },
    }));
  }

  function removeManualOption(id: string) {
    setSettings((current) => ({
      ...current,
      manual: {
        ...current.manual,
        options: current.manual.options.filter(
          (option) => option.id !== id
        ),
      },
    }));

    setDeleteId(null);
  }

  async function saveSettings() {
    setSaving(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch("/api/logistics/settings", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ settings }),
      });

      const result = (await response.json()) as ApiResponse;

      if (!response.ok) {
        throw new Error(
          result.error || "Unable to save Logistics settings."
        );
      }

      if (result.settings) {
        setSettings(normalizeSettings(result.settings));
      }

      setMessage("Your Logistics settings have been saved.");
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while saving."
      );
    } finally {
      setSaving(false);
    }
  }

  const selectedCourierCount =
    settings.automatic.selected_couriers.length;

  return (
    <div className="mx-auto w-full max-w-[1100px] space-y-7 pb-12">
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight text-[#171717]">
          Logistics
        </h1>
        <p className="mt-1 text-[13px] text-[#777]">
          Manage how customers receive their orders.
        </p>
      </div>

      {/* Delivery method selector */}
      <section className="space-y-3">
        <div>
          <h2 className="text-[15px] font-semibold text-[#222]">
            Delivery method
          </h2>
          <p className="mt-1 text-[13px] text-[#777]">
            Choose how you want to handle deliveries for your store.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {([
            {
              id: "manual",
              title: "Manual Delivery",
              description:
                "Set your own delivery charges for different locations.",
              icon: MapPinned,
            },
            {
              id: "automatic",
              title: "Automatic Delivery",
              description:
                "Connect to available courier services through Shipbubble.",
              icon: Truck,
            },
          ] as const).map((method) => {
            const Icon = method.icon;
            const selected =
              settings.selected_method === method.id;

            return (
              <button
                key={method.id}
                type="button"
                onClick={() => {
                  setSettings((current) => ({
                    ...current,
                    selected_method: method.id,
                  }));
                  setMessage("");
                  setError("");
                }}
                className={`flex min-h-[104px] items-start gap-3 rounded-xl border p-4 text-left transition ${
                  selected
                    ? "border-[#F75221] bg-[#FFF8F5] ring-1 ring-[#F75221]/20"
                    : "border-[#EAEAEA] bg-white hover:border-[#D5D5D5]"
                }`}
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                    selected
                      ? "bg-[#FDE7DE] text-[#F75221]"
                      : "bg-[#F5F5F5] text-[#666]"
                  }`}
                >
                  <Icon size={19} />
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-semibold text-[#222]">
                    {method.title}
                  </span>
                  <span className="mt-1 block text-[13px] leading-5 text-[#777]">
                    {method.description}
                  </span>
                </span>

                <span
                  className={`mt-1 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border ${
                    selected
                      ? "border-[#F75221]"
                      : "border-[#D4D4D4]"
                  }`}
                >
                  {selected && (
                    <span className="h-2.5 w-2.5 rounded-full bg-[#F75221]" />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Pickup */}
      <section className="space-y-5 rounded-xl border border-[#EAEAEA] bg-white p-5">
        <SectionHeader
          title="Pickup"
          description="Allow customers to collect their orders directly from you."
          checked={settings.pickup.enabled}
          onToggle={(value) => updatePickup("enabled", value)}
        />

        {settings.pickup.enabled && (
          <>
            <div className="h-px bg-[#EEEEEE]" />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Pickup location name (optional)">
                <input
                  className={inputClass}
                  placeholder="e.g. Main Store"
                  value={settings.pickup.location_name}
                  onChange={(e) =>
                    updatePickup("location_name", e.target.value)
                  }
                />
              </Field>

              <Field label="State">
                <select
                  className={inputClass}
                  value={settings.pickup.state}
                  onChange={(e) =>
                    updatePickup("state", e.target.value)
                  }
                >
                  <option value="">Select state</option>
                  {states.map((state) => (
                    <option key={state} value={state}>
                      {state}
                    </option>
                  ))}
                </select>
              </Field>

              <div className="sm:col-span-2">
                <Field label="Pickup address">
                  <input
                    className={inputClass}
                    placeholder="Enter the full pickup address"
                    value={settings.pickup.address}
                    onChange={(e) =>
                      updatePickup("address", e.target.value)
                    }
                  />
                </Field>
              </div>

              <Field label="City">
                <input
                  className={inputClass}
                  placeholder="Enter city"
                  value={settings.pickup.city}
                  onChange={(e) =>
                    updatePickup("city", e.target.value)
                  }
                />
              </Field>

              <Field label="Pickup instructions (optional)">
                <input
                  className={inputClass}
                  placeholder="e.g. Call when you arrive"
                  value={settings.pickup.instructions}
                  onChange={(e) =>
                    updatePickup("instructions", e.target.value)
                  }
                />
              </Field>
            </div>
          </>
        )}
      </section>

      {/* Manual delivery */}
      {settings.selected_method === "manual" && (
        <section className="space-y-5 rounded-xl border border-[#EAEAEA] bg-white p-5">
          <SectionHeader
            title="Manual Delivery"
            description="Configure your own delivery fees and service locations."
            checked={settings.manual.enabled}
            onToggle={(value) => updateMethod("manual", value)}
          />

          {settings.manual.enabled && (
            <>
              <div className="h-px bg-[#EEEEEE]" />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-[14px] font-semibold text-[#222]">
                    Delivery options
                  </h3>
                  <p className="mt-1 text-[13px] text-[#777]">
                    Set a delivery charge for each location.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={openAddForm}
                  className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#F75221] px-5 text-[13px] font-medium text-white hover:bg-[#E74819]"
                >
                  <Plus size={15} />
                  Add delivery option
                </button>
              </div>

              {settings.manual.options.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#DEDEDE] px-5 py-10 text-center">
                  <MapPin
                    className="mx-auto text-[#AAAAAA]"
                    size={25}
                  />
                  <p className="mt-3 text-[14px] font-medium text-[#333]">
                    No delivery options yet
                  </p>
                  <p className="mt-1 text-[13px] text-[#888]">
                    Add a location and delivery charge to get started.
                  </p>
                </div>
              ) : (
                <div className="overflow-hidden rounded-lg border border-[#EEEEEE]">
                  <div className="hidden grid-cols-[1.5fr_1fr_1fr_auto] gap-3 bg-[#FAFAFA] px-4 py-3 text-[12px] font-medium text-[#777] sm:grid">
                    <span>Delivery option</span>
                    <span>State</span>
                    <span>Delivery fee</span>
                    <span>Actions</span>
                  </div>

                  {settings.manual.options.map((option) => (
                    <div
                      key={option.id}
                      className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EEEEEE] px-4 py-4 first:border-t-0 sm:grid sm:grid-cols-[1.5fr_1fr_1fr_auto]"
                    >
                      <div className="min-w-[130px]">
                        <p className="text-[13px] font-medium text-[#222]">
                          {option.name}
                        </p>
                        <p className="mt-1 text-[12px] text-[#888] sm:hidden">
                          {option.state}
                        </p>
                      </div>

                      <span className="hidden text-[13px] text-[#666] sm:block">
                        {option.state}
                      </span>

                      <span className="text-[13px] font-medium text-[#333]">
                        ₦{option.amount.toLocaleString("en-NG")}
                      </span>

                      <div className="flex items-center gap-2">
                        <Switch
                          checked={option.enabled}
                          onChange={() =>
                            toggleManualOption(option.id)
                          }
                        />

                        <button
                          type="button"
                          title="Edit option"
                          onClick={() => openEditForm(option)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#777] hover:bg-[#F5F5F5]"
                        >
                          <Pencil size={15} />
                        </button>

                        <button
                          type="button"
                          title="Delete option"
                          onClick={() => setDeleteId(option.id)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#D04444] hover:bg-[#FFF1F1]"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </section>
      )}

      {/* Automatic delivery */}
      {settings.selected_method === "automatic" && (
        <section className="space-y-5 rounded-xl border border-[#EAEAEA] bg-white p-5">
          <SectionHeader
            title="Automatic Delivery"
            description="Choose which Shipbubble courier services your customers can use."
            checked={settings.automatic.enabled}
            onToggle={(value) => updateMethod("automatic", value)}
          />

          {settings.automatic.enabled && (
            <>
              <div className="h-px bg-[#EEEEEE]" />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-[14px] font-semibold text-[#222]">
                    Available courier services
                  </h3>
                  <p className="mt-1 text-[13px] text-[#777]">
                    Select multiple services to offer at checkout.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void loadCouriers()}
                  disabled={courierLoading}
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#E5E5E5] bg-white px-4 text-[13px] font-medium text-[#444] hover:bg-[#FAFAFA] disabled:opacity-50"
                >
                  <RefreshCw
                    size={14}
                    className={
                      courierLoading ? "animate-spin" : ""
                    }
                  />
                  Refresh
                </button>
              </div>

              <div className="flex gap-2 border-b border-[#EEEEEE]">
                <button
                  type="button"
                  onClick={() => setActiveTab("local")}
                  className={`flex items-center gap-2 border-b-2 px-3 py-3 text-[13px] font-medium transition ${
                    activeTab === "local"
                      ? "border-[#F75221] text-[#F75221]"
                      : "border-transparent text-[#777]"
                  }`}
                >
                  <MapPin size={15} />
                  Local
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("international")}
                  className={`flex items-center gap-2 border-b-2 px-3 py-3 text-[13px] font-medium transition ${
                    activeTab === "international"
                      ? "border-[#F75221] text-[#F75221]"
                      : "border-transparent text-[#777]"
                  }`}
                >
                  <Globe size={15} />
                  International
                </button>
              </div>

              {courierLoading && couriers.length === 0 ? (
                <div className="flex flex-col items-center py-12 text-center">
                  <Loader2
                    className="animate-spin text-[#F75221]"
                    size={25}
                  />
                  <p className="mt-3 text-[13px] text-[#777]">
                    Loading courier services...
                  </p>
                </div>
              ) : courierError ? (
                <div className="rounded-lg border border-[#F3D3D3] bg-[#FFF8F8] p-5 text-center">
                  <p className="text-[13px] font-medium text-[#B42318]">
                    {courierError}
                  </p>
                  <button
                    type="button"
                    onClick={() => void loadCouriers()}
                    className="mt-3 h-9 rounded-lg bg-[#F75221] px-5 text-[13px] font-medium text-white"
                  >
                    Try again
                  </button>
                </div>
              ) : visibleCouriers.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[#DEDEDE] py-10 text-center">
                  <Package
                    className="mx-auto text-[#AAA]"
                    size={25}
                  />
                  <p className="mt-3 text-[13px] font-medium text-[#444]">
                    No {activeTab} couriers found
                  </p>
                  <p className="mt-1 text-[12px] text-[#888]">
                    Shipbubble has not returned services for this category.
                  </p>
                </div>
              ) : (
                <>
                  <p className="text-[12px] text-[#888]">
                    {operationalCount} operational services available.
                    {" "}
                    {selectedCourierCount} selected across both categories.
                  </p>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {visibleCouriers.map((courier) => {
                      const operational =
                        courier.status.toLowerCase() === "operational";

                      const selected =
                        settings.automatic.selected_couriers.includes(
                          courier.service_code
                        );

                      return (
                        <button
                          key={`${courier.service_code}-${activeTab}`}
                          type="button"
                          disabled={!operational}
                          onClick={() =>
                            toggleCourier(courier.service_code)
                          }
                          className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
                            selected
                              ? "border-[#F75221] bg-[#FFF8F5]"
                              : "border-[#EAEAEA] bg-white"
                          } ${
                            operational
                              ? "hover:border-[#F75221]/50"
                              : "cursor-not-allowed opacity-50"
                          }`}
                        >
                          {courier.pin_image ? (
                            <img
                              src={courier.pin_image}
                              alt=""
                              className="h-11 w-11 shrink-0 rounded-lg border border-[#EEEEEE] bg-white object-contain p-1"
                            />
                          ) : (
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#F5F5F5] text-[#888]">
                              <Truck size={19} />
                            </div>
                          )}

                          <span className="min-w-0 flex-1">
                            <span className="block text-[13px] font-semibold text-[#222]">
                              {courier.name}
                            </span>
                            <span className="mt-1 block text-[12px] text-[#888]">
                              {operational
                                ? courier.express
                                  ? "Express service"
                                  : "Available service"
                                : "Currently unavailable"}
                            </span>
                          </span>

                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                              selected
                                ? "border-[#F75221] bg-[#F75221] text-white"
                                : "border-[#D4D4D4] bg-white"
                            }`}
                          >
                            {selected && <Check size={13} />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              <div className="flex items-start gap-2 rounded-lg bg-[#F8F8F8] p-3">
                <Info
                  size={16}
                  className="mt-0.5 shrink-0 text-[#888]"
                />
                <p className="text-[12px] leading-5 text-[#777]">
                  Selected couriers will be available for shipping
                  rate requests later at checkout. Actual delivery
                  prices will be retrieved using the order and
                  delivery address.
                </p>
              </div>
            </>
          )}
        </section>
      )}

      {/* Feedback */}
      {error && (
        <div className="rounded-lg border border-[#F2CCCC] bg-[#FFF7F7] p-3 text-[13px] text-[#B42318]">
          {error}
        </div>
      )}

      {message && (
        <div className="rounded-lg border border-[#D3EBDD] bg-[#F4FBF6] p-3 text-[13px] text-[#187443]">
          {message}
        </div>
      )}

      {/* Save */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => void saveSettings()}
          disabled={saving}
          className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#F75221] px-5 text-[13px] font-medium text-white transition hover:bg-[#E74819] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <Save size={15} />
          )}
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </div>

      {/* Add/edit delivery option modal */}
      {showOptionForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-[440px] rounded-xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-[16px] font-semibold text-[#222]">
                {editingId
                  ? "Edit delivery option"
                  : "Add delivery option"}
              </h3>

              <button
                type="button"
                onClick={() => setShowOptionForm(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#777] hover:bg-[#F5F5F5]"
              >
                <X size={17} />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <Field label="Delivery option name">
                <input
                  className={inputClass}
                  placeholder="e.g. Lagos Delivery"
                  value={optionForm.name}
                  onChange={(e) =>
                    setOptionForm((current) => ({
                      ...current,
                      name: e.target.value,
                    }))
                  }
                />
              </Field>

              <Field label="State">
                <select
                  className={inputClass}
                  value={optionForm.state}
                  onChange={(e) =>
                    setOptionForm((current) => ({
                      ...current,
                      state: e.target.value,
                    }))
                  }
                >
                  <option value="">Select state</option>
                  {states.map((state) => (
                    <option key={state} value={state}>
                      {state}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Delivery amount (₦)">
                <input
                  className={inputClass}
                  type="number"
                  min="1"
                  placeholder="e.g. 3000"
                  value={optionForm.amount}
                  onChange={(e) =>
                    setOptionForm((current) => ({
                      ...current,
                      amount: e.target.value,
                    }))
                  }
                />
              </Field>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowOptionForm(false)}
                className="h-9 rounded-lg border border-[#E5E5E5] px-4 text-[13px] font-medium text-[#555]"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={saveManualOption}
                className="h-9 rounded-lg bg-[#F75221] px-5 text-[13px] font-medium text-white"
              >
                {editingId ? "Save changes" : "Add option"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirmation */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-[380px] rounded-xl bg-white p-5 shadow-xl">
            <h3 className="text-[15px] font-semibold text-[#222]">
              Delete delivery option?
            </h3>

            <p className="mt-2 text-[13px] leading-5 text-[#777]">
              This delivery option will be removed from your Logistics
              configuration.
            </p>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteId(null)}
                className="h-9 rounded-lg border border-[#E5E5E5] px-4 text-[13px]"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => removeManualOption(deleteId)}
                className="h-9 rounded-lg bg-[#D92D20] px-4 text-[13px] font-medium text-white"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
