

"use client";



import { useEffect, useState } from "react";
import type { ReactNode } from "react";

import {
  ArrowLeft, ArrowRight, Check, CheckCircle2, ChevronDown, CreditCard,
  Package, Watch, X, LoaderCircle, Search,
} from "lucide-react";

import { createClient } from "../../../supabase/client";



type ProductType = "Band" | "Card" | "Key";



type DestinationType =

  | "storefront"

  | "products"

  | "product"

  | "whatsapp"

  | "social";



type SocialProfile = { platform: string; url: string };
type StoreProduct = { id: string; title: string; slug: string };



type Props = {

  open: boolean;

  onClose: () => void;

};



const productOptions: {

  name: ProductType;

  subtitle: string;

  icon: typeof Watch;

}[] = [

  { name: "Band", subtitle: "NFC wristband", icon: Watch },

  { name: "Card", subtitle: "NFC business card", icon: CreditCard },

  { name: "Key", subtitle: "NFC keychain", icon: Package },

];



const designs = [

  { name: "White", color: "#F5F5F2", border: "#E4E4E0" },

  { name: "Black", color: "#252525", border: "#252525" },

  { name: "Sand", color: "#C9A77C", border: "#C9A77C" },

];



const destinationOptions: { value: DestinationType; label: string }[] = [
  { value: "storefront", label: "Storefront homepage" },
  { value: "products", label: "Products page" },
  { value: "product", label: "Specific product" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "social", label: "Social media profile" },
];

const socialFields = [

  { key: "facebook_url", platform: "Facebook" },

  { key: "instagram_url", platform: "Instagram" },

  { key: "x_url", platform: "X" },

  { key: "snapchat_url", platform: "Snapchat" },

  { key: "tiktok_url", platform: "TikTok" },

] as const;



const inputClass =

  "h-[39px] w-full rounded-lg border border-[#e7e7e7] bg-white px-3 text-[12px] text-[#252525] outline-none transition placeholder:text-[#b0b0b0] focus:border-[#f75221] focus:ring-2 focus:ring-[#f75221]/10";



function Field({

  label,

  children,

  required = false,

}: {

  label: string;

  children: ReactNode;

  required?: boolean;

}) {

  return (

    <label className="block space-y-1.5">

      <span className="block text-[12px] font-medium text-[#444444]">

        {label}

        {required && <span className="ml-0.5 text-[#f75221]">*</span>}

      </span>

      {children}

    </label>

  );

}



function CustomDropdown({ value, options, onChange, placeholder = "Select an option", searchable = false, searchPlaceholder = "Search...", disabled = false }: {
  value: string; options: { value: string; label: string }[]; onChange: (value: string) => void;
  disabled?: boolean;
  placeholder?: string; searchable?: boolean; searchPlaceholder?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  useEffect(() => {
    if (!isOpen) { setSearch(""); return; }
    function handleOutside(event: MouseEvent) {
      const target = event.target as HTMLElement;
      if (!target.closest("[data-vendtag-dropdown]")) setIsOpen(false);
    }
    function handleEscape(event: KeyboardEvent) { if (event.key === "Escape") setIsOpen(false); }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => { document.removeEventListener("mousedown", handleOutside); document.removeEventListener("keydown", handleEscape); };
  }, [isOpen]);
  const selected = options.find((option) => option.value === value);
  const filtered = options.filter((option) => option.label.toLowerCase().includes(search.trim().toLowerCase()));
  return (
    <div className="relative" data-vendtag-dropdown>
      <button type="button" disabled={disabled} aria-haspopup="listbox" aria-expanded={isOpen} onClick={() => setIsOpen((v) => !v)} className={`flex h-[39px] w-full items-center justify-between rounded-lg border bg-white pl-3 pr-3 text-left text-[12px] outline-none transition ${disabled ? "cursor-not-allowed bg-[#fafafa] opacity-70" : isOpen ? "border-[#f75221]" : "border-[#e7e7e7] hover:border-[#cccccc]"}`}>
        <span className={selected ? "text-[#252525]" : "text-[#999999]"}>{selected?.label ?? placeholder}</span>
        <ChevronDown size={15} className={`shrink-0 text-[#777777] transition-transform ${isOpen ? "rotate-180" : ""}`} />
      </button>
      {isOpen && <div className="absolute left-0 top-[calc(100%+6px)] z-[70] w-full overflow-hidden rounded-lg border border-[#eeeeee] bg-white shadow-[0_8px_24px_rgba(0,0,0,0.10)]">
        {searchable && <div className="border-b border-[#eeeeee] p-2"><div className="flex h-[36px] items-center gap-2 rounded-md border border-[#e7e7e7] px-2.5 focus-within:border-[#f75221]"><Search size={14} className="shrink-0 text-[#999999]" /><input autoFocus value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.stopPropagation()} placeholder={searchPlaceholder} className="h-full min-w-0 flex-1 bg-transparent text-[12px] text-[#252525] outline-none placeholder:text-[#aaaaaa]" /></div></div>}
        <div role="listbox" className="max-h-[220px] overflow-y-auto p-1.5">
          {filtered.length ? filtered.map((option) => { const active = option.value === value; return <button key={option.value} type="button" role="option" aria-selected={active} onClick={() => { onChange(option.value); setIsOpen(false); }} className={`flex min-h-[38px] w-full items-center justify-between rounded-md px-3 text-left text-[12px] transition ${active ? "bg-[#fff1ec] font-medium text-[#f75221]" : "text-[#444444] hover:bg-[#fafafa]"}`}><span className="truncate">{option.label}</span>{active && <Check size={14} />}</button>; }) : <p className="px-3 py-3 text-[12px] text-[#888888]">No matching products found.</p>}
        </div>
      </div>}
    </div>
  );
}

export default function VendTagRequestModal({ open, onClose }: Props) {

  const [step, setStep] = useState<1 | 2 | 3>(1);



  // Step 1

  const [product, setProduct] = useState<ProductType>("Card");

  const [design, setDesign] = useState("White");

  const [tagName, setTagName] = useState("");



  // Step 2

  const [destinationType, setDestinationType] =

    useState<DestinationType>("storefront");

  const [destinationUrl, setDestinationUrl] = useState("");

  const [socialProfiles, setSocialProfiles] = useState<SocialProfile[]>([]);

  const [selectedSocial, setSelectedSocial] = useState("");
  const [storefrontUrl, setStorefrontUrl] = useState("");
  const [whatsappUrl, setWhatsappUrl] = useState("");
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [selectedProductId, setSelectedProductId] = useState("");

  const [isLoadingSocials, setIsLoadingSocials] = useState(false);

  const [socialLoadError, setSocialLoadError] = useState("");



  // Step 3

  const [countryCode, setCountryCode] = useState("+234");

  const [showCountryCodes, setShowCountryCodes] = useState(false);

  const [fullName, setFullName] = useState("");

  const [phone, setPhone] = useState("");

  const [email, setEmail] = useState("");

  const [country, setCountry] = useState("Nigeria");

  const [state, setState] = useState("");

  const [city, setCity] = useState("");

  const [address, setAddress] = useState("");

  const [instructions, setInstructions] = useState("");



  const [error, setError] = useState("");

  const [success, setSuccess] = useState(false);



  useEffect(() => {

    if (!open) return;



    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";



    function handleKeyDown(event: KeyboardEvent) {

      if (event.key === "Escape") onClose();

    }



    window.addEventListener("keydown", handleKeyDown);



    return () => {

      document.body.style.overflow = previousOverflow;

      window.removeEventListener("keydown", handleKeyDown);

    };

  }, [open, onClose]);



  useEffect(() => {

    if (!open) return;



    setStep(1);

    setSuccess(false);

    setError("");

  }, [open]);



  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    async function loadStoreDestinations() {
      setIsLoadingSocials(true);
      setSocialLoadError("");

      try {
        const supabase = createClient();
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          throw new Error("Unable to identify your account. Please refresh and try again.");
        }

        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("selected_store_id")
          .eq("id", user.id)
          .maybeSingle();

        if (profileError) {
          throw new Error(`Unable to load your selected store: ${profileError.message}`);
        }

        if (!profile?.selected_store_id) {
          throw new Error("No store is currently selected.");
        }

        const storeId = profile.selected_store_id;

        // Load social links independently using the exact columns used by Store Settings.
        const { data: socialStore, error: socialStoreError } = await supabase
          .from("stores")
          .select("facebook_url, instagram_url, x_url, snapchat_url, tiktok_url")
          .eq("id", storeId)
          .eq("merchant_id", user.id)
          .maybeSingle();

        if (socialStoreError) {
          throw new Error(`Unable to load your store settings: ${socialStoreError.message}`);
        }

        if (!socialStore) {
          throw new Error("Unable to find your selected store.");
        }

        const profiles = socialFields
          .map(({ key, platform }) => ({
            platform,
            url: String(socialStore[key] ?? "").trim(),
          }))
          .filter((item) => item.url.length > 0);

        if (!cancelled) setSocialProfiles(profiles);

        // Storefront details are fetched separately so an optional column cannot
        // prevent saved social profiles from loading.
        const { data: storeDetails, error: detailsError } = await supabase
          .from("stores")
          .select("slug, custom_domain, custom_domain_status")
          .eq("id", storeId)
          .eq("merchant_id", user.id)
          .maybeSingle();

        let baseUrl = "";
        if (!detailsError && storeDetails) {
          const customHost = storeDetails.custom_domain_status === "verified"
            ? String(storeDetails.custom_domain ?? "").trim().replace(/^https?:\/\//i, "").replace(/\/$/, "")
            : "";
          const slugHost = storeDetails.slug ? `${storeDetails.slug}.vendbaze.com` : "";
          const host = customHost || slugHost;
          baseUrl = host ? `https://${host}` : "";
        } else if (detailsError) {
          console.warn("VendTag: storefront details could not be loaded:", detailsError.message);
        }

        // WhatsApp is optional. A missing/unavailable whatsapp_phone column
        // should not block storefront or social destinations.
        let waUrl = "";
        const { data: whatsappStore, error: whatsappError } = await supabase
          .from("stores")
          .select("whatsapp_phone")
          .eq("id", storeId)
          .eq("merchant_id", user.id)
          .maybeSingle();

        if (!whatsappError && whatsappStore) {
          let digits = String(whatsappStore.whatsapp_phone ?? "").replace(/\D/g, "");
          if (digits.startsWith("0")) digits = `234${digits.slice(1)}`;
          else if (digits.length === 10) digits = `234${digits}`;
          waUrl = digits ? `https://wa.me/${digits}` : "";
        } else if (whatsappError) {
          console.warn("VendTag: WhatsApp number could not be loaded:", whatsappError.message);
        }

        // Product loading is also independent from the store settings request.
        const { data: productRows, error: productsError } = await supabase
          .from("products")
          .select("id, title, slug")
          .eq("store_id", storeId)
          .eq("is_published", true)
          .is("deleted_at", null)
          .order("title", { ascending: true });

        if (!cancelled) {
          setStorefrontUrl(baseUrl);
          setWhatsappUrl(waUrl);
          if (!productsError) {
            setProducts(
              (productRows ?? [])
                .filter((item) => item.slug)
                .map((item) => ({
                  id: String(item.id),
                  title: String(item.title ?? "Untitled product"),
                  slug: String(item.slug),
                }))
            );
          } else {
            console.warn("VendTag: published products could not be loaded:", productsError.message);
          }
        }
      } catch (loadError) {
        if (!cancelled) {
          setSocialLoadError(
            loadError instanceof Error
              ? loadError.message
              : "Unable to load your store destinations."
          );
        }
      } finally {
        if (!cancelled) setIsLoadingSocials(false);
      }
    }

    void loadStoreDestinations();
    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    if (destinationType === "storefront") {
      setDestinationUrl(storefrontUrl);
    } else if (destinationType === "products") {
      setDestinationUrl(storefrontUrl ? `${storefrontUrl}/products` : "");
    } else if (destinationType === "whatsapp") {
      setDestinationUrl(whatsappUrl);
    }
  }, [destinationType, storefrontUrl, whatsappUrl]);

  if (!open) return null;



  const selectedProduct = productOptions.find(

    (option) => option.name === product

  );

  const SelectedProductIcon = selectedProduct?.icon ?? CreditCard;



  const selectedDestination = destinationOptions.find(

    (option) => option.value === destinationType

  );



  function continueToDestination() {

    if (!tagName.trim()) {

      setError("Please give your VendTag a name.");

      return;

    }



    setError("");

    setStep(2);

  }



  function continueToDelivery() {

    if (!destinationUrl.trim()) {

      setError(destinationType === "whatsapp" ? "Add your WhatsApp number in Store Settings first." : destinationType === "product" ? "Please select a product for your VendTag." : "Please select a valid destination.");

      return;

    }



    try {

      const parsedUrl = new URL(destinationUrl.trim());



      if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") {

        setError("Please enter a valid website URL.");

        return;

      }

    } catch {

      setError("Please enter a valid URL, including https://.");

      return;

    }



    if (

      destinationType === "social" &&

      !socialProfiles.some((profile) => profile.platform === selectedSocial)

    ) {

      setError("Please select one of your saved social media profiles.");

      return;

    }



    setError("");

    setStep(3);

  }



  function submitPreviewRequest() {

    if (

      !fullName.trim() ||

      !phone.trim() ||

      !email.trim() ||

      !country.trim() ||

      !state.trim() ||

      !city.trim() ||

      !address.trim()

    ) {

      setError("Please complete all required delivery details.");

      return;

    }



    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {

      setError("Please enter a valid email address.");

      return;

    }



    setError("");

    setSuccess(true);

  }



  function resetAndClose() {

    setStep(1);

    setSuccess(false);

    setError("");

    onClose();

  }



  function changeDestinationType(value: string) {
    const nextType = value as DestinationType;
    setDestinationType(nextType); setSelectedSocial(""); setSelectedProductId(""); setError("");
    if (nextType === "storefront") setDestinationUrl(storefrontUrl);
    else if (nextType === "products") setDestinationUrl(storefrontUrl ? `${storefrontUrl}/products` : "");
    else if (nextType === "whatsapp") setDestinationUrl(whatsappUrl);
    else setDestinationUrl("");
  }
  function selectSocialProfile(platform: string) {
    const selected = socialProfiles.find((profile) => profile.platform === platform);
    setSelectedSocial(platform); setDestinationUrl(selected?.url ?? ""); setError("");
  }
  function selectProduct(productId: string) {
    const selected = products.find((item) => item.id === productId);
    setSelectedProductId(productId);
    setDestinationUrl(selected && storefrontUrl ? `${storefrontUrl}/products/${selected.slug}` : "");
    setError("");
  }

  return (

    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 p-0 backdrop-blur-[2px] sm:p-5">

      <button

        type="button"

        aria-label="Close request dialog"

        onClick={resetAndClose}

        className="absolute inset-0 cursor-default"

      />



      <section

        role="dialog"

        aria-modal="true"

        aria-labelledby="vendtag-modal-title"

        className="relative z-10 flex h-full w-full flex-col overflow-hidden bg-white shadow-2xl sm:h-auto sm:max-h-[min(90vh,850px)] sm:max-w-[650px] sm:rounded-2xl"

      >

        {/* Header */}

        <div className="flex shrink-0 items-center justify-between border-b border-[#eeeeee] px-5 py-4 sm:px-6">

          <div className="flex items-center gap-3">

            {step > 1 && !success && (

              <button

                type="button"

                onClick={() => {

                  setStep((current) =>

                    current === 3 ? 2 : 1

                  );

                  setError("");

                }}

                aria-label="Go back"

                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#555555] transition hover:bg-[#f5f5f5]"

              >

                <ArrowLeft size={17} />

              </button>

            )}



            <div>

              <h2

                id="vendtag-modal-title"

                className="text-[14px] font-semibold text-[#222222]"

              >

                {success

                  ? "Request preview"

                  : step === 1

                    ? "Request a VendTag"

                    : step === 2

                      ? "Destination URL"

                      : "Delivery information"}

              </h2>



              {!success && (

                <p className="mt-0.5 text-[12px] text-[#999999]">

                  {step === 1

                    ? "Choose your accessory"

                    : step === 2

                      ? "Choose where your VendTag should take customers"

                      : "Where should we deliver it?"}

                </p>

              )}

            </div>

          </div>



          <button

            type="button"

            onClick={resetAndClose}

            aria-label="Close"

            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#777777] transition hover:bg-[#f5f5f5] hover:text-[#222222]"

          >

            <X size={18} />

          </button>

        </div>



        {/* Three-step progress */}

        {!success && (

          <div className="flex shrink-0 gap-1.5 px-5 pt-4 sm:px-6">

            {[1, 2, 3].map((item) => (

              <div

                key={item}

                className={`h-1 flex-1 rounded-full ${

                  step >= item ? "bg-[#f75221]" : "bg-[#eeeeee]"

                }`}

              />

            ))}

          </div>

        )}



        {/* Scrollable content */}

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">

          {success ? (

            <div className="mx-auto flex max-w-[420px] flex-col items-center py-8 text-center">

              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#eaf8ef] text-[#278653]">

                <CheckCircle2 size={34} strokeWidth={1.6} />

              </div>



              <h3 className="mt-5 text-[20px] font-semibold tracking-[-0.5px] text-[#222222]">

                You're all set!

              </h3>



              <p className="mt-2 text-[12px] leading-6 text-[#858585]">

                Your VendTag request details have been completed in this

                preview. Once connected to Vendbaze, you'll receive a request

                reference and updates as your tag is prepared.

              </p>



              <div className="mt-6 w-full rounded-xl border border-[#eeeeee] bg-[#fafafa] p-4 text-left">

                <div className="flex items-center justify-between">

                  <span className="text-[12px] text-[#888888]">

                    Request summary

                  </span>

                  <span className="rounded-full bg-[#eaf8ef] px-2.5 py-1 text-[12px] font-semibold text-[#278653]">

                    ₦0 · Complimentary

                  </span>

                </div>



                <div className="mt-4 space-y-3">

                  <div className="flex justify-between gap-3 text-[12px]">

                    <span className="text-[#888888]">Tag name</span>

                    <span className="text-right font-medium text-[#333333]">

                      {tagName}

                    </span>

                  </div>



                  <div className="flex justify-between gap-3 text-[12px]">

                    <span className="text-[#888888]">Product</span>

                    <span className="font-medium text-[#333333]">

                      VendTag {product}

                    </span>

                  </div>



                  <div className="flex justify-between gap-3 text-[12px]">

                    <span className="text-[#888888]">Design</span>

                    <span className="font-medium text-[#333333]">

                      {design}

                    </span>

                  </div>



                  <div className="flex justify-between gap-3 text-[12px]">

                    <span className="text-[#888888]">Destination</span>

                    <span className="text-right font-medium text-[#333333]">

                      {selectedDestination?.label}

                    </span>

                  </div>



                  {destinationType === "social" && (

                    <div className="flex justify-between gap-3 text-[12px]">

                      <span className="text-[#888888]">Social profile</span>

                      <span className="font-medium text-[#333333]">

                        {selectedSocial}

                      </span>

                    </div>

                  )}



                  <div className="space-y-1 text-[12px]">

                    <span className="text-[#888888]">Destination URL</span>

                    <p className="break-all text-right font-medium text-[#333333]">

                      {destinationUrl}

                    </p>

                  </div>



                  <div className="flex justify-between gap-3 text-[12px]">

                    <span className="text-[#888888]">Recipient</span>

                    <span className="text-right font-medium text-[#333333]">

                      {fullName}

                    </span>

                  </div>

                </div>

              </div>



              <button

                type="button"

                onClick={resetAndClose}

                className="mt-6 h-10 w-full rounded-lg bg-[#f75221] px-5 text-[12px] font-semibold text-white transition hover:bg-[#e84618]"

              >

                Back to My VendTag

              </button>

            </div>

          ) : step === 1 ? (

            /* Step 1: Tag details - existing design */

            <div className="space-y-6">

              <div className="space-y-1">

                <h3 className="text-[17px] font-semibold tracking-[-0.4px] text-[#222222]">

                  Choose your VendTag

                </h3>

                <p className="text-[12px] leading-5 text-[#858585]">

                  Select an accessory, choose a design and give your tag a

                  name.

                </p>

              </div>



              <div className="grid grid-cols-3 gap-2.5">

                {productOptions.map((option) => {

                  const Icon = option.icon;

                  const active = product === option.name;



                  return (

                    <button

                      key={option.name}

                      type="button"

                      onClick={() => setProduct(option.name)}

                      aria-pressed={active}

                      className={`relative flex min-w-0 flex-col items-center gap-2 rounded-xl border p-3 text-center transition ${

                        active

                          ? "border-[#f75221] bg-[#fff8f5] ring-1 ring-[#f75221]"

                          : "border-[#eaeaea] bg-white hover:border-[#d5d5d5]"

                      }`}

                    >

                      <div

                        className={`flex h-12 w-12 items-center justify-center rounded-xl ${

                          active

                            ? "bg-[#ffebe4] text-[#f75221]"

                            : "bg-[#f5f5f5] text-[#777777]"

                        }`}

                      >

                        <Icon size={23} strokeWidth={1.6} />

                      </div>



                      <div className="space-y-0.5">

                        <span className="block text-[12px] font-semibold text-[#292929]">

                          {option.name}

                        </span>

                        <span className="block text-[12px] text-[#999999]">

                          {option.subtitle}

                        </span>

                      </div>



                      {active && (

                        <span className="absolute right-2 top-2 flex h-4 w-4 items-center justify-center rounded-full bg-[#f75221] text-white">

                          <Check size={10} strokeWidth={3} />

                        </span>

                      )}

                    </button>

                  );

                })}

              </div>



              <div className="space-y-3">

                <h4 className="text-[12px] font-semibold text-[#333333]">

                  Choose a design

                </h4>



                <div className="flex flex-wrap gap-3">

                  {designs.map((item) => {

                    const active = design === item.name;



                    return (

                      <button

                        type="button"

                        key={item.name}

                        onClick={() => setDesign(item.name)}

                        aria-pressed={active}

                        className={`flex min-w-[90px] items-center gap-2 rounded-lg border px-3 py-2 transition ${

                          active

                            ? "border-[#f75221] bg-[#fff8f5]"

                            : "border-[#eaeaea] hover:border-[#d5d5d5]"

                        }`}

                      >

                        <span

                          className="h-5 w-5 rounded-full border"

                          style={{

                            backgroundColor: item.color,

                            borderColor: item.border,

                          }}

                        />

                        <span className="text-[12px] font-medium text-[#444444]">

                          {item.name}

                        </span>

                        {active && (

                          <Check

                            size={13}

                            className="ml-auto text-[#f75221]"

                          />

                        )}

                      </button>

                    );

                  })}

                </div>

              </div>



              <Field label="Name your VendTag" required>

                <input

                  value={tagName}

                  onChange={(event) => {

                    setTagName(event.target.value);

                    setError("");

                  }}

                  maxLength={40}

                  placeholder="e.g. My Business Card"

                  className={inputClass}

                />

              </Field>

            </div>

          ) : step === 2 ? (

            /* Step 2: Destination URL */

            <div className="space-y-5">

              <div className="space-y-1">

                <h3 className="text-[17px] font-semibold tracking-[-0.4px] text-[#222222]">

                  Where should your VendTag take customers?

                </h3>

                <p className="text-[12px] leading-5 text-[#858585]">

                  Choose a destination and provide the link customers should

                  open when they tap your VendTag.

                </p>

              </div>



              <Field label="Destination type" required>
                <CustomDropdown value={destinationType} onChange={changeDestinationType} placeholder="Choose a destination" options={destinationOptions} disabled={isLoadingSocials} />
              </Field>



              {destinationType === "product" && (
                <Field label="Choose a product" required>
                  {isLoadingSocials ? <div className="flex h-[42px] items-center gap-2 rounded-lg border border-[#e7e7e7] px-3 text-[12px] text-[#888888]"><LoaderCircle size={15} className="animate-spin text-[#f75221]" /> Loading your published products...</div>
                    : products.length === 0 ? <div className="rounded-lg border border-[#eeeeee] bg-[#fafafa] px-3 py-3 text-[12px] leading-5 text-[#888888]">No published products found. Publish a product in your dashboard to use it as a VendTag destination.</div>
                    : <CustomDropdown value={selectedProductId} onChange={selectProduct} placeholder="Search and select a product" searchable searchPlaceholder="Search your products..." options={products.map((item) => ({ value: item.id, label: item.title }))} />}
                </Field>
              )}

              {destinationType === "social" && (

                <Field label="Choose a social media profile" required>

                  {isLoadingSocials ? (

                    <div className="flex h-[42px] items-center gap-2 rounded-lg border border-[#e7e7e7] px-3 text-[12px] text-[#888888]">

                      <LoaderCircle

                        size={15}

                        className="animate-spin text-[#f75221]"

                      />

                      Loading your saved social profiles...

                    </div>

                  ) : socialLoadError ? (

                    <div

                      role="alert"

                      className="rounded-lg border border-[#f3d1d1] bg-[#fff3f3] px-3 py-3 text-[12px] leading-5 text-[#b02d3e]"

                    >

                      {socialLoadError}

                    </div>

                  ) : socialProfiles.length === 0 ? (

                    <div className="rounded-lg border border-[#eeeeee] bg-[#fafafa] px-3 py-3">

                      <p className="text-[12px] font-medium text-[#444444]">

                        No social profiles found

                      </p>

                      <p className="mt-1 text-[12px] leading-5 text-[#888888]">

                        Add your social media links under Settings → General

                        settings → Socials, then return here.

                      </p>

                    </div>

                  ) : (

                    <CustomDropdown

                      value={selectedSocial}

                      onChange={selectSocialProfile}

                      placeholder="Select a saved social profile"

                      options={socialProfiles.map((profile) => ({

                        value: profile.platform,

                        label: profile.platform,

                      }))}

                    />

                  )}

                </Field>

              )}



              <Field label="Destination URL" required>
                <input
                  type="text"
                  value={destinationUrl}
                  readOnly
                  aria-readonly="true"
                  placeholder="Your destination URL will appear here"
                  className={`${inputClass} cursor-default bg-[#fafafa] text-[#555555]`}
                />
                <p className="text-[12px] leading-5 text-[#999999]">
                  This URL is generated automatically and cannot be edited.
                </p>
              </Field>



              {destinationType === "social" && selectedSocial && (

                <div className="rounded-lg border border-[#eeeeee] bg-[#fafafa] px-3 py-2.5">

                  <p className="text-[12px] text-[#888888]">

                    Selected social profile

                  </p>

                  <p className="mt-0.5 text-[12px] font-medium text-[#333333]">

                    {selectedSocial}

                  </p>

                </div>

              )}

            </div>

          ) : (

            /* Step 3: Delivery information */

            <div className="space-y-5">

              <div className="space-y-1">

                <h3 className="text-[17px] font-semibold tracking-[-0.4px] text-[#222222]">

                  Where should we deliver it?

                </h3>

                <p className="text-[12px] leading-5 text-[#858585]">

                  Provide the details of the person receiving your VendTag.

                </p>

              </div>



              <div className="flex items-center gap-3 rounded-xl border border-[#eeeeee] bg-[#fafafa] p-3">

                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#fff1ec] text-[#f75221]">

                  <SelectedProductIcon size={21} />

                </div>



                <div className="min-w-0 flex-1">

                  <p className="truncate text-[12px] font-semibold text-[#333333]">

                    {tagName}

                  </p>

                  <p className="mt-0.5 text-[12px] text-[#888888]">

                    VendTag {product} · {design}

                  </p>

                </div>



                <span className="text-[12px] font-semibold text-[#278653]">

                  ₦0

                </span>

              </div>



              <div className="rounded-xl border border-[#eeeeee] bg-white p-3">

                <p className="text-[12px] text-[#888888]">Destination</p>

                <p className="mt-1 text-[12px] font-semibold text-[#333333]">

                  {selectedDestination?.label}

                  {destinationType === "social" && selectedSocial

                    ? ` · ${selectedSocial}`

                    : ""}

                </p>

                <p className="mt-1 break-all text-[12px] leading-5 text-[#777777]">

                  {destinationUrl}

                </p>

              </div>



              <div className="grid gap-4 sm:grid-cols-2">

                <Field label="Recipient's full name" required>

                  <input

                    value={fullName}

                    onChange={(event) => setFullName(event.target.value)}

                    placeholder="Full name"

                    className={inputClass}

                  />

                </Field>



                <Field label="Email address" required>

                  <input

                    type="email"

                    value={email}

                    onChange={(event) => setEmail(event.target.value)}

                    placeholder="you@example.com"

                    className={inputClass}

                  />

                </Field>



                <div className="space-y-1.5 sm:col-span-2">

                  <span className="block text-[12px] font-medium text-[#444444]">

                    Phone number

                    <span className="ml-0.5 text-[#f75221]">*</span>

                  </span>



                  <div className="flex gap-2">

                    <div className="relative shrink-0">

                      <button

                        type="button"

                        onClick={() =>

                          setShowCountryCodes((current) => !current)

                        }

                        className="flex h-[39px] items-center gap-2 rounded-lg border border-[#e7e7e7] bg-white px-3 text-[12px] text-[#333333] hover:border-[#cccccc]"

                      >

                        {countryCode}

                        <ChevronDown size={13} />

                      </button>



                      {showCountryCodes && (

                        <>

                          <button

                            type="button"

                            aria-label="Close country code list"

                            onClick={() => setShowCountryCodes(false)}

                            className="fixed inset-0 z-20 cursor-default"

                          />



                          <div className="absolute left-0 top-[44px] z-30 w-[160px] overflow-hidden rounded-lg border border-[#e8e8e8] bg-white py-1 shadow-xl">

                            {[

                              ["+234", "Nigeria"],

                              ["+233", "Ghana"],

                              ["+254", "Kenya"],

                              ["+27", "South Africa"],

                              ["+1", "United States"],

                              ["+44", "United Kingdom"],

                            ].map(([code, name]) => (

                              <button

                                type="button"

                                key={code}

                                onClick={() => {

                                  setCountryCode(code);

                                  setShowCountryCodes(false);

                                }}

                                className={`flex w-full items-center justify-between px-3 py-2 text-left text-[12px] transition hover:bg-[#fff5f1] ${

                                  countryCode === code

                                    ? "bg-[#fff1ec] font-semibold text-[#f75221]"

                                    : "text-[#555555]"

                                }`}

                              >

                                <span>{name}</span>

                                <span>{code}</span>

                              </button>

                            ))}

                          </div>

                        </>

                      )}

                    </div>



                    <input

                      type="tel"

                      value={phone}

                      onChange={(event) => setPhone(event.target.value)}

                      placeholder="Phone number"

                      className={inputClass}

                    />

                  </div>

                </div>



                <Field label="Country" required>

                  <input

                    value={country}

                    onChange={(event) => setCountry(event.target.value)}

                    className={inputClass}

                  />

                </Field>



                <Field label="State" required>

                  <input

                    value={state}

                    onChange={(event) => setState(event.target.value)}

                    placeholder="e.g. Lagos"

                    className={inputClass}

                  />

                </Field>



                <Field label="City" required>

                  <input

                    value={city}

                    onChange={(event) => setCity(event.target.value)}

                    placeholder="e.g. Ikeja"

                    className={inputClass}

                  />

                </Field>



                <Field label="Full delivery address" required>

                  <input

                    value={address}

                    onChange={(event) => setAddress(event.target.value)}

                    placeholder="Street, building and house number"

                    className={inputClass}

                  />

                </Field>



                <div className="sm:col-span-2">

                  <Field label="Delivery instructions (optional)">

                    <textarea

                      value={instructions}

                      onChange={(event) =>

                        setInstructions(event.target.value)

                      }

                      rows={3}

                      placeholder="Any directions that will help us find you..."

                      className="w-full resize-none rounded-lg border border-[#e7e7e7] bg-white px-3 py-2.5 text-[12px] text-[#252525] outline-none transition placeholder:text-[#b0b0b0] focus:border-[#f75221] focus:ring-2 focus:ring-[#f75221]/10"

                    />

                  </Field>

                </div>

              </div>

            </div>

          )}



          {error && !success && (

            <p

              role="alert"

              className="mt-4 rounded-lg border border-[#f3d1d1] bg-[#fff3f3] px-3 py-2.5 text-[12px] text-[#b02d3e]"

            >

              {error}

            </p>

          )}

        </div>



        {/* Footer */}

        {!success && (

          <div className="flex shrink-0 flex-col gap-3 border-t border-[#eeeeee] bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">

            <div className="flex items-center justify-between sm:block">

              <span className="text-[12px] text-[#888888]">

                Total for your first tag

              </span>

              <span className="text-[14px] font-semibold text-[#278653] sm:ml-2">

                ₦0

              </span>

            </div>



            {step === 1 ? (

              <button

                type="button"

                onClick={continueToDestination}

                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#f75221] px-5 text-[12px] font-semibold text-white transition hover:bg-[#e84618]"

              >

                Continue to destination

                <ArrowRight size={14} />
              </button>
            ) : step === 2 ? (
              <button
                type="button"
                onClick={continueToDelivery}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#f75221] px-5 text-[12px] font-semibold text-white transition hover:bg-[#e84618]"
              >
                Continue to delivery
                <ArrowRight size={14} />
              </button>
            ) : (
              <button
                type="button"
                onClick={submitPreviewRequest}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#f75221] px-5 text-[12px] font-semibold text-white transition hover:bg-[#e84618]"
              >
                Submit request
                <ArrowRight size={14} />
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
