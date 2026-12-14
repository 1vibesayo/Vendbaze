
"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  Check,
  ChevronDown,
  ImagePlus,
  LoaderCircle,
  Trash2,
  Pencil,
  X,
  Mail,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

import {
  removeStoreLogo,
  saveStoreSettings,
  uploadStoreLogo,
  type StoreSettingsInput,
} from "./actions";
import { createClient } from "../../../../supabase/client";
import GoogleAddressField from "./google-address-field";

type SettingsTab = "details" | "socials" | "defaults";

type Option = {
  value: string;
  label: string;
};

type Country = {
  code: string;
  dialCode: string;
  flag: string;
  name: string;
};

export type GeneralSettingsValues = {
  storeId: string;
  storeName: string;
  tagline: string;
  description: string;
  email: string;
  phone: string;
  whatsappPhone: string;
  category: string;
  address: string;
  facebook: string;
  instagram: string;
  x: string;
  snapchat: string;
  tiktok: string;
  currency: string;
  timezone: string;
  unitSystem: "metric" | "imperial";
  weightUnit: "kg" | "g" | "lb" | "oz";
  logoUrl: string | null;
};

type Props = {
  initialSettings: GeneralSettingsValues;
};

const categories = [
  "Gadgets & Hardware",
  "Fashion",
  "Food & Beverages",
  "Beauty & Personal Care",
  "Home & Living",
  "Health & Wellness",
  "Sports & Outdoors",
  "Books & Stationery",
  "Digital Media",
  "Automotive",
  "Jewelry & Accessories",
  "Other",
];

const currencies: Option[] = [
  { value: "NGN", label: "NGN - Nigerian Naira" },
  { value: "USD", label: "USD - US Dollar" },
  { value: "GBP", label: "GBP - British Pound" },
  { value: "EUR", label: "EUR - Euro" },
  { value: "GHS", label: "GHS - Ghanaian Cedi" },
  { value: "KES", label: "KES - Kenyan Shilling" },
  { value: "ZAR", label: "ZAR - South African Rand" },
  { value: "CAD", label: "CAD - Canadian Dollar" },
];

const timezones: Option[] = [
  { value: "Africa/Lagos", label: "Africa/Lagos (WAT)" },
  { value: "Africa/Accra", label: "Africa/Accra (GMT)" },
  { value: "Africa/Nairobi", label: "Africa/Nairobi (EAT)" },
  { value: "Europe/London", label: "Europe/London (GMT/BST)" },
  { value: "Europe/Paris", label: "Europe/Paris (CET)" },
  { value: "America/New_York", label: "America/New_York (ET)" },
  { value: "America/Los_Angeles", label: "America/Los_Angeles (PT)" },
  { value: "Asia/Dubai", label: "Asia/Dubai (GST)" },
];

const countries: Country[] = [
  { code: "NG", dialCode: "+234", flag: "🇳🇬", name: "Nigeria" },
  { code: "GH", dialCode: "+233", flag: "🇬🇭", name: "Ghana" },
  { code: "KE", dialCode: "+254", flag: "🇰🇪", name: "Kenya" },
  { code: "ZA", dialCode: "+27", flag: "🇿🇦", name: "South Africa" },
  { code: "US", dialCode: "+1", flag: "🇺🇸", name: "United States" },
  { code: "GB", dialCode: "+44", flag: "🇬🇧", name: "United Kingdom" },
  { code: "CA", dialCode: "+1", flag: "🇨🇦", name: "Canada" },
  { code: "AE", dialCode: "+971", flag: "🇦🇪", name: "United Arab Emirates" },
  { code: "IN", dialCode: "+91", flag: "🇮🇳", name: "India" },
  { code: "AU", dialCode: "+61", flag: "🇦🇺", name: "Australia" },
  { code: "DE", dialCode: "+49", flag: "🇩🇪", name: "Germany" },
  { code: "FR", dialCode: "+33", flag: "🇫🇷", name: "France" },
];

const tabs: { id: SettingsTab; label: string }[] = [
  { id: "details", label: "Store details" },
  { id: "socials", label: "Socials" },
  { id: "defaults", label: "Store defaults" },
];

type FormValues = Omit<GeneralSettingsValues, "storeId" | "logoUrl">;

function parsePhoneNumber(phone: string) {
  const digits = phone.replace(/\D/g, "");

  const matchingCountry = [...countries]
    .sort((a, b) => b.dialCode.length - a.dialCode.length)
    .find((country) => {
      const dialDigits = country.dialCode.replace(/\D/g, "");
      return digits.startsWith(dialDigits);
    });

  if (matchingCountry) {
    const dialDigits = matchingCountry.dialCode.replace(/\D/g, "");

    return {
      country: matchingCountry,
      number: digits.slice(dialDigits.length),
    };
  }

  const nigeria = countries[0];

  return {
    country: nigeria,
    number: digits.replace(/^0+/, ""),
  };
}

function formatPhoneNumber(countryCode: string, number: string) {
  const digits = number.replace(/\D/g, "").replace(/^0+/, "");

  if (!digits) return "";

  return `${countryCode}${digits}`;
}

function getFormValues(settings: GeneralSettingsValues): FormValues {
  return {
    storeName: settings.storeName,
    tagline: settings.tagline,
    description: settings.description,
    email: settings.email,
    phone: parsePhoneNumber(settings.phone).number,
    whatsappPhone: parsePhoneNumber(settings.whatsappPhone).number,
    category: settings.category,
    address: settings.address,
    facebook: settings.facebook,
    instagram: settings.instagram,
    x: settings.x,
    snapchat: settings.snapchat,
    tiktok: settings.tiktok,
    currency: settings.currency,
    timezone: settings.timezone,
    unitSystem: settings.unitSystem,
    weightUnit: settings.weightUnit,
  };
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-[12px] font-medium text-[#333333]">
        {label}
      </label>

      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="h-[41px] w-full rounded-lg border border-[#dedede] bg-white px-4 text-[12px] font-normal text-[#171717] outline-none transition-colors placeholder:text-[12px] placeholder:font-normal placeholder:text-[#999999] focus:border-[#F75221]"
      />
    </div>
  );
}

function PhoneField({
  value,
  onChange,
  countryCode,
  onCountryCodeChange,
  label = "Store phone number",
}: {
  value: string;
  onChange: (value: string) => void;
  countryCode: string;
  onCountryCodeChange: (value: string) => void;
  label?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const selectedCountry =
    countries.find((country) => country.dialCode === countryCode) ??
    countries[0];

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setIsOpen(false);
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  return (
    <div>
      <label className="mb-1.5 block text-[12px] font-medium text-[#333333]">
        {label}
      </label>

      <div
        className={`relative flex h-[41px] w-full items-center rounded-lg border bg-white transition-colors ${
          isOpen
            ? "border-[#F75221]"
            : "border-[#dedede] focus-within:border-[#F75221]"
        }`}
      >
        <div ref={dropdownRef} className="relative h-full shrink-0">
          <button
            type="button"
            aria-label="Select country code"
            aria-haspopup="listbox"
            aria-expanded={isOpen}
            onClick={() => setIsOpen((current) => !current)}
            className="flex h-full items-center gap-1.5 rounded-l-lg pl-3 pr-2 text-[12px] text-[#333333] transition-colors hover:bg-[#fafafa]"
          >
            <span className="text-[17px]">{selectedCountry.flag}</span>
            <span className="font-medium">{selectedCountry.dialCode}</span>
            <ChevronDown
              size={15}
              strokeWidth={1.8}
              className={`text-[#777777] transition-transform duration-200 ${
                isOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {isOpen && (
            <div
              role="listbox"
              className="absolute left-0 top-[calc(100%+8px)] z-[60] max-h-[280px] w-[260px] overflow-y-auto rounded-lg border border-[#eeeeee] bg-white p-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.09)]"
            >
              {countries.map((country) => {
                const selected = country.code === selectedCountry.code;

                return (
                  <button
                    key={country.code}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      onCountryCodeChange(country.dialCode);
                      setIsOpen(false);
                    }}
                    className={`flex min-h-[40px] w-full items-center justify-between rounded-md px-3 text-left text-[12px] transition-colors ${
                      selected
                        ? "bg-[#FFF1EC] font-medium text-[#F75221]"
                        : "text-[#333333] hover:bg-[#fafafa]"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="text-[17px]">{country.flag}</span>
                      <span>{country.name}</span>
                      <span className="text-[#888888]">
                        {country.dialCode}
                      </span>
                    </span>

                    {selected && (
                      <Check
                        size={16}
                        strokeWidth={2}
                        className="shrink-0 text-[#F75221]"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="h-5 w-px shrink-0 bg-[#eeeeee]" />

        <input
          type="tel"
          inputMode="tel"
          value={value}
          onChange={(event) =>
            onChange(event.target.value.replace(/[^\d\s()-]/g, ""))
          }
          placeholder="800 000 0000"
          className="h-full min-w-0 flex-1 rounded-r-lg bg-transparent px-3 text-[12px] font-normal text-[#171717] outline-none placeholder:text-[12px] placeholder:font-normal placeholder:text-[#999999]"
        />
      </div>
    </div>
  );
}

function CustomDropdown({
  label,
  value,
  onChange,
  options,
  placeholder = "Select an option",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Option[];
  placeholder?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find(
    (option) => option.value === value
  );

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setIsOpen(false);
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  return (
    <div ref={dropdownRef} className="relative">
      <label className="mb-1.5 block text-[12px] font-medium text-[#333333]">
        {label}
      </label>

      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((current) => !current)}
        className={`flex h-[41px] w-full items-center justify-between rounded-lg border bg-white pl-4 pr-4 text-left text-[12px] font-normal outline-none transition-colors ${
          isOpen
            ? "border-[#F75221]"
            : "border-[#dedede] hover:border-[#c8c8c8]"
        }`}
      >
        <span
          className={
            selectedOption ? "text-[#171717]" : "text-[#999999]"
          }
        >
          {selectedOption?.label ?? placeholder}
        </span>

        <ChevronDown
          size={17}
          strokeWidth={1.8}
          className={`shrink-0 text-[#777777] transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          className="absolute left-0 top-[calc(100%+6px)] z-50 max-h-[260px] w-full overflow-y-auto rounded-lg border border-[#eeeeee] bg-white p-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.09)]"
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
                  onChange(option.value);
                  setIsOpen(false);
                }}
                className={`flex min-h-[40px] w-full items-center justify-between rounded-md px-3 text-left text-[12px] transition-colors ${
                  selected
                    ? "bg-[#FFF1EC] font-medium text-[#F75221]"
                    : "text-[#333333] hover:bg-[#fafafa]"
                }`}
              >
                <span>{option.label}</span>

                {selected && (
                  <Check
                    size={16}
                    strokeWidth={2}
                    className="ml-3 shrink-0 text-[#F75221]"
                  />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function SectionHeading({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="mb-6">
      <h2 className="text-[16px] font-semibold text-[#171717]">
        {title}
      </h2>
      <p className="mt-1 text-[12px] text-[#777777]">
        {description}
      </p>
    </div>
  );
}

export default function GeneralSettingsForm({
  initialSettings,
}: Props) {
  const initialPhone = parsePhoneNumber(initialSettings.phone);
  const initialWhatsAppPhone = parsePhoneNumber(initialSettings.whatsappPhone);

  const [activeTab, setActiveTab] = useState<SettingsTab>("details");

  const [form, setForm] = useState<FormValues>(() =>
    getFormValues(initialSettings)
  );

  const [initialForm, setInitialForm] = useState<FormValues>(() =>
    getFormValues(initialSettings)
  );

  const [phoneCountryCode, setPhoneCountryCode] = useState(
    initialPhone.country.dialCode
  );

  const [initialPhoneCountryCode, setInitialPhoneCountryCode] = useState(
    initialPhone.country.dialCode
  );
  const [whatsappCountryCode, setWhatsappCountryCode] = useState(
    initialWhatsAppPhone.country.dialCode
  );

  const [initialWhatsappCountryCode, setInitialWhatsappCountryCode] = useState(
    initialWhatsAppPhone.country.dialCode
  );

  const [logoUrl, setLogoUrl] = useState<string | null>(
    initialSettings.logoUrl
  );

  const [initialLogoUrl, setInitialLogoUrl] = useState<string | null>(
    initialSettings.logoUrl
  );

  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(
    initialSettings.logoUrl
  );
  const [logoRemoved, setLogoRemoved] = useState(false);

  const [isSaving, setIsSaving] = useState(false);
  const router = useRouter();
  const [authEmail, setAuthEmail] = useState("");
  const [isLoadingAuthEmail, setIsLoadingAuthEmail] = useState(true);
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [emailChangeStep, setEmailChangeStep] = useState<"email" | "otp" | "success">("email");
  const [newEmail, setNewEmail] = useState("");
  const [otpDigits, setOtpDigits] = useState(["", "", "", "", "", ""]);
  const [isEmailChangeBusy, setIsEmailChangeBusy] = useState(false);
  const [emailChangeError, setEmailChangeError] = useState("");
  const otpInputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewObjectUrl = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewObjectUrl.current) {
        URL.revokeObjectURL(previewObjectUrl.current);
      }
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function loadAuthenticatedEmail() {
      const supabase = createClient();
      const { data, error } = await supabase.auth.getUser();

      if (!isMounted) return;

      if (error) {
        setFeedback({
          type: "error",
          message: "Unable to load your login email. Please refresh and try again.",
        });
      } else {
        setAuthEmail(data.user?.email ?? "");
      }

      setIsLoadingAuthEmail(false);
    }

    void loadAuthenticatedEmail();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!feedback) return;

    const timeout = window.setTimeout(() => setFeedback(null), 4500);
    return () => window.clearTimeout(timeout);
  }, [feedback]);

  useEffect(() => {
    if (!isEmailModalOpen) return;

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && !isEmailChangeBusy) {
        setIsEmailModalOpen(false);
      }
    }

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isEmailModalOpen, isEmailChangeBusy]);

  const updateField = <K extends keyof FormValues>(
    key: K,
    value: FormValues[K]
  ) => {
    setForm((current) => ({ ...current, [key]: value }));
    setFeedback(null);
  };

  const isDirty =
    JSON.stringify(form) !== JSON.stringify(initialForm) ||
    phoneCountryCode !== initialPhoneCountryCode ||
    whatsappCountryCode !== initialWhatsappCountryCode ||
    logoFile !== null ||
    logoRemoved ||
    logoUrl !== initialLogoUrl;

  const handleLogoChange = (file?: File) => {
    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setFeedback({
        type: "error",
        message: "Please upload a JPG, PNG or WebP image.",
      });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setFeedback({
        type: "error",
        message: "Your logo must be 5MB or smaller.",
      });
      return;
    }

    if (previewObjectUrl.current) {
      URL.revokeObjectURL(previewObjectUrl.current);
    }

    const preview = URL.createObjectURL(file);
    previewObjectUrl.current = preview;

    setLogoFile(file);
    setLogoPreview(preview);
    setLogoRemoved(false);
    setFeedback(null);
  };

  const handleRemoveLogo = () => {
    if (previewObjectUrl.current) {
      URL.revokeObjectURL(previewObjectUrl.current);
      previewObjectUrl.current = null;
    }

    setLogoFile(null);
    setLogoPreview(null);
    setLogoRemoved(true);
    setFeedback(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSave = async () => {
    if (!isDirty || isSaving) return;

    setIsSaving(true);
    setFeedback(null);

    try {
      const settingsInput: StoreSettingsInput = {
        storeId: initialSettings.storeId,
        ...form,
        phone: formatPhoneNumber(phoneCountryCode, form.phone),
        whatsappPhone: formatPhoneNumber(whatsappCountryCode, form.whatsappPhone),
      };

      const settingsResult = await saveStoreSettings(settingsInput);

      if (!settingsResult.success) {
        setFeedback({
          type: "error",
          message: settingsResult.message,
        });
        return;
      }

      let nextLogoUrl = logoUrl;

      if (logoFile) {
        const formData = new FormData();
        formData.append("logo", logoFile);

        const logoResult = await uploadStoreLogo(
          initialSettings.storeId,
          formData
        );

        if (!logoResult.success) {
          setFeedback({
            type: "error",
            message: `Settings saved, but logo upload failed: ${logoResult.message}`,
          });
          return;
        }

        nextLogoUrl = logoResult.logoUrl ?? null;
      } else if (logoRemoved) {
        const logoResult = await removeStoreLogo(
          initialSettings.storeId
        );

        if (!logoResult.success) {
          setFeedback({
            type: "error",
            message: `Settings saved, but logo removal failed: ${logoResult.message}`,
          });
          return;
        }

        nextLogoUrl = null;
      }

      setLogoUrl(nextLogoUrl);
      setLogoPreview(nextLogoUrl);
      setLogoFile(null);
      setLogoRemoved(false);
      setInitialForm({ ...form });
      setInitialPhoneCountryCode(phoneCountryCode);
      setInitialWhatsappCountryCode(whatsappCountryCode);
      setInitialLogoUrl(nextLogoUrl);

      setFeedback({
        type: "success",
        message: "Your store settings have been saved successfully.",
      });
    } catch (error) {
      console.error("General settings save error:", error);

      setFeedback({
        type: "error",
        message: "Something went wrong. Please try again.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const openEmailChangeModal = () => {
    setNewEmail("");
    setOtpDigits(["", "", "", "", "", ""]);
    setEmailChangeError("");
    setEmailChangeStep("email");
    setIsEmailModalOpen(true);
  };

  const handleRequestEmailChange = async () => {
    const normalizedEmail = newEmail.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setEmailChangeError("Enter a valid email address.");
      return;
    }

    if (normalizedEmail === authEmail.toLowerCase()) {
      setEmailChangeError("This is already your current login email.");
      return;
    }

    setIsEmailChangeBusy(true);
    setEmailChangeError("");

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({
        email: normalizedEmail,
      });

      if (error) {
        setEmailChangeError(error.message);
        return;
      }

      setNewEmail(normalizedEmail);
      setOtpDigits(["", "", "", "", "", ""]);
      setEmailChangeStep("otp");
      window.setTimeout(() => otpInputRefs.current[0]?.focus(), 100);
    } catch (error) {
      console.error("Email change request failed:", error);
      setEmailChangeError("Unable to send the verification code. Please try again.");
    } finally {
      setIsEmailChangeBusy(false);
    }
  };

  const handleOtpChange = (index: number, rawValue: string) => {
    const digits = rawValue.replace(/\D/g, "");

    if (digits.length > 1) {
      const pastedDigits = digits.slice(0, 6).split("");
      setOtpDigits((current) => {
        const next = [...current];
        pastedDigits.forEach((digit, digitIndex) => {
          next[digitIndex] = digit;
        });
        return next;
      });
      otpInputRefs.current[Math.min(pastedDigits.length, 5)]?.focus();
      setEmailChangeError("");
      return;
    }

    setOtpDigits((current) => {
      const next = [...current];
      next[index] = digits;
      return next;
    });

    if (digits && index < 5) otpInputRefs.current[index + 1]?.focus();
    setEmailChangeError("");
  };

  const handleOtpKeyDown = (index: number, key: string) => {
    if (key === "Backspace" && !otpDigits[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyEmailChange = async () => {
    const token = otpDigits.join("");

    if (token.length !== 6) {
      setEmailChangeError("Enter the complete 6-digit verification code.");
      return;
    }

    setIsEmailChangeBusy(true);
    setEmailChangeError("");

    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.verifyOtp({
        email: newEmail,
        token,
        type: "email_change",
      });

      if (error) {
        setEmailChangeError(error.message);
        return;
      }

      const verifiedEmail = data.user?.email ?? newEmail;
      setAuthEmail(verifiedEmail);
      setEmailChangeStep("success");
      router.refresh();
    } catch (error) {
      console.error("Email change verification failed:", error);
      setEmailChangeError("We couldn't verify that code. Please try again.");
    } finally {
      setIsEmailChangeBusy(false);
    }
  };

  const weightOptions: Option[] =
    form.unitSystem === "metric"
      ? [
          { value: "kg", label: "Kilograms (kg)" },
          { value: "g", label: "Grams (g)" },
        ]
      : [
          { value: "lb", label: "Pounds (lb)" },
          { value: "oz", label: "Ounces (oz)" },
        ];

  return (
    <div className="relative min-h-full bg-white pb-24">
      <div className="mb-7">
        <h1 className="text-[22px] font-semibold tracking-[-0.5px] text-[#171717]">
          General settings
        </h1>

        <p className="mt-1 text-[12px] text-[#777777]">
          Manage your store information and preferences.
        </p>
      </div>

      <div className="mb-8 flex gap-6 overflow-x-auto border-b border-[#eeeeee]">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`relative shrink-0 pb-3 text-[12px] font-medium transition-colors ${
              activeTab === tab.id
                ? "text-[#F75221]"
                : "text-[#777777] hover:text-[#171717]"
            }`}
          >
            {tab.label}

            {activeTab === tab.id && (
              <span className="absolute bottom-0 left-0 h-[2px] w-full rounded-full bg-[#F75221]" />
            )}
          </button>
        ))}
      </div>

      {activeTab === "details" && (
        <div className="max-w-[760px]">
          <SectionHeading
            title="Store details"
            description="Manage the information customers see when they visit your store."
          />

          <div className="mb-8">
            <label className="mb-3 block text-[12px] font-medium text-[#333333]">
              Store logo
            </label>

            <div className="flex items-center gap-4">
              <div className="relative flex h-[88px] w-[88px] shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#eeeeee] bg-[#fafafa]">
                {logoPreview && !logoRemoved ? (
                  <Image
                    src={logoPreview}
                    alt="Store logo"
                    fill
                    unoptimized
                    className="object-cover"
                  />
                ) : (
                  <ImagePlus
                    size={25}
                    className="text-[#aaaaaa]"
                  />
                )}
              </div>

              <div className="flex flex-col items-start gap-2">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex h-[41px] w-fit items-center gap-2 rounded-lg border border-[#dedede] bg-white px-5 text-[12px] font-medium text-[#333333] transition-colors hover:bg-[#fafafa]"
                  >
                    <Camera size={16} />
                    {logoPreview && !logoRemoved
                      ? "Change logo"
                      : "Upload logo"}
                  </button>

                  {logoPreview && !logoRemoved && (
                    <button
                      type="button"
                      onClick={handleRemoveLogo}
                      className="flex h-[41px] w-fit items-center gap-2 rounded-lg border border-[#eeeeee] px-4 text-[12px] font-medium text-[#d93636] hover:bg-[#fff7f7]"
                    >
                      <Trash2 size={16} />
                      Remove
                    </button>
                  )}
                </div>

                <p className="text-[12px] text-[#888888]">
                  Recommended: square image, JPG, PNG or WebP. Maximum 5MB.
                </p>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(event) =>
                  handleLogoChange(event.target.files?.[0])
                }
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field
              label="Store name"
              value={form.storeName}
              onChange={(value) => updateField("storeName", value)}
              placeholder="Enter your store name"
            />

            <Field
              label="Store tagline"
              value={form.tagline}
              onChange={(value) => updateField("tagline", value)}
              placeholder="A short description of your store"
            />

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-[12px] font-medium text-[#333333]">
                Store description
              </label>

              <textarea
                value={form.description}
                onChange={(event) =>
                  updateField("description", event.target.value)
                }
                placeholder="Tell customers more about your store"
                rows={4}
                className="w-full resize-y rounded-lg border border-[#dedede] bg-white px-4 py-3 text-[12px] font-normal text-[#171717] outline-none transition-colors placeholder:text-[12px] placeholder:text-[#999999] focus:border-[#F75221]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[12px] font-medium text-[#333333]">
                Login email
              </label>
              <div className="relative">
                <input
                  type="email"
                  value={isLoadingAuthEmail ? "Loading email..." : authEmail}
                  readOnly
                  aria-label="Merchant login email"
                  className="h-[41px] w-full rounded-lg border border-[#dedede] bg-white py-0 pl-4 pr-12 text-[12px] font-normal text-[#171717] outline-none"
                />
                <button
                  type="button"
                  onClick={openEmailChangeModal}
                  disabled={isLoadingAuthEmail || !authEmail}
                  aria-label="Change login email"
                  title="Change login email"
                  className="absolute inset-y-0 right-0 flex w-[44px] items-center justify-center rounded-r-lg text-[#777777] transition-colors hover:bg-[#fafafa] hover:text-[#F75221] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Pencil size={16} strokeWidth={1.8} />
                </button>
              </div>
              <p className="mt-1.5 text-[12px] text-[#888888]">
                This email is used to sign in to your Vendbaze account.
              </p>
            </div>

            <PhoneField
              value={form.phone}
              onChange={(value) => updateField("phone", value)}
              countryCode={phoneCountryCode}
              onCountryCodeChange={(value) => {
                setPhoneCountryCode(value);
                setFeedback(null);
              }}
            />

            <PhoneField
              label="WhatsApp number"
              value={form.whatsappPhone}
              onChange={(value) => updateField("whatsappPhone", value)}
              countryCode={whatsappCountryCode}
              onCountryCodeChange={(value) => {
                setWhatsappCountryCode(value);
                setFeedback(null);
              }}
            />
            <p className="-mt-3 text-[12px] text-[#777777]">
              This number is used for WhatsApp checkout.
            </p>

            <CustomDropdown
              label="Store category"
              value={form.category}
              onChange={(value) => updateField("category", value)}
              placeholder="Select a category"
              options={categories.map((category) => ({
                value: category,
                label: category,
              }))}
            />

            <GoogleAddressField
              label="Store address"
              value={form.address}
              onChange={(value) => updateField("address", value)}
              placeholder="Start typing your store address"
            />
          </div>
        </div>
      )}

      {activeTab === "socials" && (
        <div className="max-w-[760px]">
          <SectionHeading
            title="Social media links"
            description="Add your social media profiles so customers can connect with your brand."
          />

          <div className="space-y-5">
            <Field
              label="Facebook"
              value={form.facebook}
              onChange={(value) => updateField("facebook", value)}
              placeholder="https://facebook.com/yourstore"
            />

            <Field
              label="Instagram"
              value={form.instagram}
              onChange={(value) => updateField("instagram", value)}
              placeholder="https://instagram.com/yourstore"
            />

            <Field
              label="X"
              value={form.x}
              onChange={(value) => updateField("x", value)}
              placeholder="https://x.com/yourstore"
            />

            <Field
              label="Snapchat"
              value={form.snapchat}
              onChange={(value) => updateField("snapchat", value)}
              placeholder="https://snapchat.com/add/yourstore"
            />

            <Field
              label="TikTok"
              value={form.tiktok}
              onChange={(value) => updateField("tiktok", value)}
              placeholder="https://tiktok.com/@yourstore"
            />
          </div>
        </div>
      )}

      {activeTab === "defaults" && (
        <div className="max-w-[760px]">
          <SectionHeading
            title="Store defaults"
            description="Set the default currency, time zone and measurement units for your store."
          />

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <CustomDropdown
              label="Currency"
              value={form.currency}
              onChange={(value) => updateField("currency", value)}
              options={currencies}
            />

            <CustomDropdown
              label="Time zone"
              value={form.timezone}
              onChange={(value) => updateField("timezone", value)}
              options={timezones}
            />

            <CustomDropdown
              label="Unit system"
              value={form.unitSystem}
              onChange={(value) => {
                const nextSystem = value as "metric" | "imperial";

                updateField("unitSystem", nextSystem);
                updateField(
                  "weightUnit",
                  nextSystem === "metric" ? "kg" : "lb"
                );
              }}
              options={[
                { value: "metric", label: "Metric" },
                { value: "imperial", label: "Imperial" },
              ]}
            />

            <CustomDropdown
              label="Default weight unit"
              value={form.weightUnit}
              onChange={(value) =>
                updateField(
                  "weightUnit",
                  value as FormValues["weightUnit"]
                )
              }
              options={weightOptions}
            />
          </div>
        </div>
      )}

      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          aria-live="polite"
          className={`fixed right-5 top-5 z-[100] flex w-[calc(100%-40px)] max-w-[420px] items-start gap-3 rounded-xl border p-3 shadow-[0_8px_28px_rgba(0,0,0,0.10)] ${
            feedback.type === "success"
              ? "border-[#D7F4E8] bg-[#E1FAED] text-[#032311]"
              : "border-[#F9ECEC] bg-[#FFEBEB] text-[#3D090A]"
          }`}
        >
          <span className="mt-0.5 shrink-0">
            {feedback.type === "success" ? (
              <CheckCircle2 size={19} className="text-[#2C9868]" />
            ) : (
              <AlertCircle size={19} className="text-[#B02D3E]" />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-semibold">
              {feedback.type === "success" ? "Changes saved" : "Something went wrong"}
            </p>
            <p className="mt-0.5 text-[12px] leading-5">{feedback.message}</p>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss notification"
            className="-mr-1 -mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-md opacity-70 transition hover:bg-black/5 hover:opacity-100"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {isDirty && (
        <div className="fixed bottom-6 right-6 z-40">
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="flex h-[41px] w-fit items-center gap-2 rounded-lg bg-[#F75221] px-5 text-[12px] font-medium text-white shadow-lg transition-colors hover:bg-[#e8491b] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSaving ? (
              <>
                <LoaderCircle size={16} className="animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Check size={16} />
                Save changes
              </>
            )}
          </button>
        </div>
      )}

      {isEmailModalOpen && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/35 px-4 py-6 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isEmailChangeBusy) {
              setIsEmailModalOpen(false);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="email-change-title"
            className="relative w-full max-w-[440px] rounded-2xl border border-[#eeeeee] bg-white p-6 shadow-[0_20px_70px_rgba(0,0,0,0.18)] sm:p-7"
          >
            <button
              type="button"
              onClick={() => setIsEmailModalOpen(false)}
              disabled={isEmailChangeBusy}
              aria-label="Close email change dialog"
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-lg text-[#777777] transition-colors hover:bg-[#f5f5f5] hover:text-[#171717] disabled:opacity-50"
            >
              <X size={18} />
            </button>

            {emailChangeStep === "email" && (
              <>
                <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFF1EC] text-[#F75221]">
                  <Mail size={20} />
                </div>
                <h2 id="email-change-title" className="pr-8 text-[19px] font-semibold tracking-[-0.3px] text-[#171717]">
                  Change login email
                </h2>
                <p className="mt-2 text-[14px] leading-6 text-[#777777]">
                  Enter the new email address you want to use to sign in to Vendbaze.
                </p>
                <label className="mb-1.5 mt-6 block text-[14px] font-medium text-[#333333]">
                  New email address
                </label>
                <input
                  type="email"
                  autoComplete="email"
                  autoFocus
                  value={newEmail}
                  onChange={(event) => {
                    setNewEmail(event.target.value);
                    setEmailChangeError("");
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !isEmailChangeBusy) {
                      void handleRequestEmailChange();
                    }
                  }}
                  placeholder="you@example.com"
                  className="h-[44px] w-full rounded-lg border border-[#dedede] bg-white px-4 text-[14px] text-[#171717] outline-none transition-colors placeholder:text-[#999999] focus:border-[#F75221]"
                />
                {emailChangeError && (
                  <p className="mt-2 text-[12px] text-[#B02D3E]">{emailChangeError}</p>
                )}
                <button
                  type="button"
                  onClick={() => void handleRequestEmailChange()}
                  disabled={isEmailChangeBusy || !newEmail.trim()}
                  className="mt-6 flex h-[41px] w-full items-center justify-center gap-2 rounded-lg bg-[#F75221] px-5 text-[14px] font-semibold text-white transition-colors hover:bg-[#e8491b] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isEmailChangeBusy ? <LoaderCircle size={17} className="animate-spin" /> : null}
                  Continue
                </button>
              </>
            )}

            {emailChangeStep === "otp" && (
              <>
                <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFF1EC] text-[#F75221]">
                  <Mail size={20} />
                </div>
                <h2 id="email-change-title" className="pr-8 text-[19px] font-semibold tracking-[-0.3px] text-[#171717]">
                  Verify your new email
                </h2>
                <p className="mt-2 text-[14px] leading-6 text-[#777777]">
                  We sent a 6-digit verification code to <span className="font-medium text-[#333333]">{newEmail}</span>. Enter the code below to confirm this address.
                </p>
                <div className="mt-6 flex justify-between gap-2" onPaste={(event) => {
                  const pasted = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
                  if (pasted) {
                    event.preventDefault();
                    setOtpDigits([...pasted.split(""), ...Array(6 - pasted.length).fill("")]);
                    otpInputRefs.current[Math.min(pasted.length, 5)]?.focus();
                  }
                }}>
                  {otpDigits.map((digit, index) => (
                    <input
                      key={index}
                      ref={(element) => { otpInputRefs.current[index] = element; }}
                      type="text"
                      inputMode="numeric"
                      autoComplete={index === 0 ? "one-time-code" : "off"}
                      aria-label={`Verification code digit ${index + 1}`}
                      maxLength={1}
                      value={digit}
                      onChange={(event) => handleOtpChange(index, event.target.value)}
                      onKeyDown={(event) => handleOtpKeyDown(index, event.key)}
                      className="h-[52px] min-w-0 flex-1 rounded-lg border border-[#dedede] bg-white text-center text-[20px] font-semibold text-[#171717] outline-none transition-colors focus:border-[#F75221] focus:ring-2 focus:ring-[#F75221]/10"
                    />
                  ))}
                </div>
                {emailChangeError && (
                  <p className="mt-3 text-[12px] text-[#B02D3E]">{emailChangeError}</p>
                )}
                <button
                  type="button"
                  onClick={() => void handleVerifyEmailChange()}
                  disabled={isEmailChangeBusy || otpDigits.join("").length !== 6}
                  className="mt-6 flex h-[41px] w-full items-center justify-center gap-2 rounded-lg bg-[#F75221] px-5 text-[14px] font-semibold text-white transition-colors hover:bg-[#e8491b] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isEmailChangeBusy ? <LoaderCircle size={17} className="animate-spin" /> : null}
                  Continue
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmailChangeStep("email");
                    setOtpDigits(["", "", "", "", "", ""]);
                    setEmailChangeError("");
                  }}
                  disabled={isEmailChangeBusy}
                  className="mt-3 h-9 w-full text-[14px] font-medium text-[#777777] transition-colors hover:text-[#F75221]"
                >
                  Use a different email address
                </button>
              </>
            )}

            {emailChangeStep === "success" && (
              <div className="py-3 text-center">
                <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-[#E1FAED] text-[#2C9868]">
                  <CheckCircle2 size={28} />
                </div>
                <h2 id="email-change-title" className="text-[19px] font-semibold tracking-[-0.3px] text-[#171717]">
                  Email address changed
                </h2>
                <p className="mt-2 text-[14px] leading-6 text-[#777777]">
                  Your Vendbaze login email has been successfully changed to <span className="font-medium text-[#333333]">{authEmail}</span>.
                </p>
                <button
                  type="button"
                  onClick={() => setIsEmailModalOpen(false)}
                  className="mt-6 flex h-[41px] w-full items-center justify-center rounded-lg bg-[#F75221] px-5 text-[14px] font-semibold text-white transition-colors hover:bg-[#e8491b]"
                >
                  Done
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
