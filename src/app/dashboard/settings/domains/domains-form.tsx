
"use client";

import { useState } from "react";
import {
  ChevronDown,
  CircleHelp,
  Copy,
  ExternalLink,
  Globe2,
  Info,
  Link2,
  LockKeyhole,
  ShieldCheck,
  Trash2,
  X,
  ArrowLeft,
  ArrowRight,
  Check,
  Search,
  ShoppingCart,
} from "lucide-react";

type DomainsFormProps = {
  store: {
    id: string;
    name: string;
    slug: string;
  };
  initialDomain: {
  id: string;
  hostname: string;
  status: string;
  ssl_status?: string | null;
} | null;
  canUseCustomDomains: boolean;
};

type RegistrationDetails = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  country: string;
};

const inputClass =
  "h-[36px] w-full rounded-lg border border-[#DEDEDE] bg-white px-4 text-[14px] font-normal text-[#333333] outline-none placeholder:text-[13px] placeholder:text-[#A3A3A3] focus:border-[#F75221]";

const labelClass =
  "mb-1.5 block text-[13px] font-medium text-[#333333]";

export default function DomainsForm({
  store,
  initialDomain,
  canUseCustomDomains,
}: DomainsFormProps) {
  const [domain, setDomain] = useState(initialDomain?.hostname ?? "");
  const [connected, setConnected] = useState(Boolean(initialDomain?.hostname));
  const [showDns, setShowDns] = useState(false);
  const [notice, setNotice] = useState("");

  const [showRegistration, setShowRegistration] = useState(false);
  const [registrationStep, setRegistrationStep] = useState(1);
  const [registrationDomain, setRegistrationDomain] = useState("");
  const [registrationDetails, setRegistrationDetails] =
    useState<RegistrationDetails>({
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      country: "Nigeria",
    });

  const defaultDomain = `${store.slug}.vendbaze.com`;

  function isValidDomain(value: string) {
    return /^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/i.test(
      value.trim()
    );
  }

  function handleConnect() {
    const normalized = domain.trim().toLowerCase();

    if (!normalized) {
      setNotice("Please enter your domain name.");
      return;
    }

    if (!isValidDomain(normalized)) {
      setNotice("Enter a valid domain, such as www.yourbrand.com.");
      return;
    }

    setDomain(normalized);
    setNotice(
      "This is a UI preview. Domain connection will be enabled during implementation."
    );
  }

  async function copyText(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setNotice("Copied to clipboard.");
    } catch {
      setNotice("Unable to copy. Please copy the address manually.");
    }
  }

  function closeRegistration() {
    setShowRegistration(false);
    setRegistrationStep(1);
  }

  function openRegistration() {
    setRegistrationDomain("");
    setRegistrationStep(1);
    setRegistrationDetails({
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      country: "Nigeria",
    });
    setShowRegistration(true);
  }

  function updateRegistrationDetails(
    field: keyof RegistrationDetails,
    value: string
  ) {
    setRegistrationDetails((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function continueRegistration() {
    if (!registrationDomain.trim()) {
      setNotice("Enter the domain you want to register.");
      return;
    }

    if (!isValidDomain(registrationDomain.trim())) {
      setNotice("Enter a valid domain name.");
      return;
    }

    setNotice("");
    setRegistrationStep(2);
  }

  function continueToReview() {
    const { firstName, lastName, email, phone, country } =
      registrationDetails;

    if (!firstName.trim() || !lastName.trim()) {
      setNotice("Please enter your first and last name.");
      return;
    }

    if (!email.trim() || !/^\S+@\S+\.\S+$/.test(email)) {
      setNotice("Please enter a valid email address.");
      return;
    }

    if (!phone.trim()) {
      setNotice("Please enter your phone number.");
      return;
    }

    if (!country.trim()) {
      setNotice("Please select your country.");
      return;
    }

    setNotice("");
    setRegistrationStep(3);
  }

  function submitRegistration() {
    setShowRegistration(false);
    setRegistrationStep(1);
    setNotice(
      "Registration preview complete. Domain registration will be available when the registrar integration is implemented."
    );
  }

  return (
    <div className="mx-auto w-full max-w-[720px] space-y-6">
      {/* Vendbaze domain */}
      <section className="rounded-xl border border-[#EAEAEA] bg-white">
        <div className="flex items-start gap-3 border-b border-[#EEEEEE] px-5 py-5 sm:px-6">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FFF1EC] text-[#F75221]">
            <Globe2 size={19} strokeWidth={1.8} />
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="text-[16px] font-semibold text-[#222222]">
              Your Vendbaze domain
            </h2>
            <p className="mt-1 text-[13px] leading-6 text-[#777777]">
              Every store gets a free Vendbaze address. You can use this
              address alongside a custom domain.
            </p>
          </div>

          <span className="rounded-full bg-[#E9F8EF] px-3 py-1 text-[12px] font-medium text-[#23834D]">
            Active
          </span>
        </div>

        <div className="flex flex-col gap-3 px-5 py-5 sm:flex-row sm:items-center sm:px-6">
          <div className="min-w-0 flex-1">
            <p className="mb-1 text-[13px] font-medium text-[#555555]">
              Storefront address
            </p>
            <p className="break-all text-[13px] font-medium text-[#222222]">
              {defaultDomain}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void copyText(`https://${defaultDomain}`)}
              className="flex h-[36px] w-fit items-center gap-2 rounded-lg border border-[#DEDEDE] px-5 text-[13px] font-medium text-[#444444] hover:bg-[#FAFAFA]"
            >
              <Copy size={15} />
              Copy link
            </button>

            <button
              type="button"
              onClick={() =>
                setNotice(`Storefront address: https://${defaultDomain}`)
              }
              className="flex h-[36px] w-fit items-center gap-2 rounded-lg border border-[#DEDEDE] px-5 text-[13px] font-medium text-[#444444] hover:bg-[#FAFAFA]"
            >
              <ExternalLink size={15} />
              Preview
            </button>
          </div>
        </div>
      </section>

      {/* Custom domain */}
      <section className="rounded-xl border border-[#EAEAEA] bg-white">
        <div className="flex items-start gap-3 border-b border-[#EEEEEE] px-5 py-5 sm:px-6">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FFF1EC] text-[#F75221]">
            <Link2 size={19} strokeWidth={1.8} />
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="text-[16px] font-semibold text-[#222222]">
              Custom domain
            </h2>
            <p className="mt-1 text-[13px] leading-6 text-[#777777]">
              Use a domain you already own for your {store.name} storefront.
            </p>
          </div>

          <span
            className={`rounded-full px-3 py-1 text-[13px] font-medium ${
              connected
                ? "bg-[#E9F8EF] text-[#23834D]"
                : "bg-[#F4F4F4] text-[#666666]"
            }`}
          >
            {connected ? "Connected" : "Not connected"}
          </span>
        </div>

        {!canUseCustomDomains ? (
          <div className="px-5 py-6 sm:px-6">
            <div className="rounded-lg border border-[#EEEEEE] bg-[#FAFAFA] p-5">
              <div className="flex items-start gap-3">
                <LockKeyhole
                  size={20}
                  className="mt-0.5 shrink-0 text-[#777777]"
                />

                <div>
                  <h3 className="text-[15px] font-semibold text-[#333333]">
                    Upgrade to use a custom domain
                  </h3>

                  <p className="mt-1 text-[13px] leading-6 text-[#777777]">
                    Custom domains are available on Starter and Growth
                    plans. Upgrade your subscription to connect or register
                    your own domain for this storefront.
                  </p>

                  <a
                    href="/dashboard/settings/subscriptions"
                    className="mt-4 inline-flex h-[36px] w-fit items-center justify-center rounded-lg bg-[#F75221] px-5 text-[13px] font-semibold text-white hover:bg-[#E84919]"
                  >
                    View plans
                  </a>
                </div>
              </div>
            </div>
          </div>
        ) : !connected ? (
          <div className="space-y-5 px-5 py-5 sm:px-6">
            <div>
              <label htmlFor="custom-domain" className={labelClass}>
                Domain name
              </label>

              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  id="custom-domain"
                  type="text"
                  value={domain}
                  onChange={(event) => {
                    setDomain(event.target.value);
                    setNotice("");
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") handleConnect();
                  }}
                  placeholder="www.yourbrand.com"
                  className={inputClass}
                />

                <button
                  type="button"
                  onClick={handleConnect}
                  className="h-[36px] w-fit shrink-0 rounded-lg bg-[#F75221] px-5 text-[13px] font-semibold text-white hover:bg-[#E84919]"
                >
                  Connect domain
                </button>
              </div>

              <div className="mt-4 flex items-start gap-2 rounded-lg bg-[#F8F8F8] px-3.5 py-3">
                <Info
                  size={16}
                  className="mt-0.5 shrink-0 text-[#777777]"
                />
                <p className="text-[13px] leading-6 text-[#777777]">
                  You must own the domain or have access to its DNS settings.
                  You can connect a domain purchased from any registrar.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-[#EEEEEE]" />
              <span className="text-[13px] text-[#999999]">OR</span>
              <div className="h-px flex-1 bg-[#EEEEEE]" />
            </div>

            <div className="flex flex-col gap-3 rounded-lg border border-[#EEEEEE] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FFF1EC] text-[#F75221]">
                  <Globe2 size={17} />
                </div>

                <div>
                  <h3 className="text-[14px] font-semibold text-[#333333]">
                    Don&apos;t have a domain yet?
                  </h3>
                  <p className="mt-1 text-[13px] leading-5 text-[#777777]">
                    Find and register a new domain for your store.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={openRegistration}
                className="flex h-[36px] w-fit shrink-0 items-center justify-center gap-2 rounded-lg border border-[#F75221] px-5 text-[13px] font-semibold text-[#F75221] transition hover:bg-[#FFF5F1]"
              >
                <Search size={15} />
                Register a new domain
              </button>
            </div>
          </div>
        ) : (
          <div className="px-5 py-5 sm:px-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <p className="text-[13px] text-[#777777]">
                  Connected domain
                </p>
                <p className="mt-1 break-all text-[15px] font-semibold text-[#222222]">
                  {domain}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowDns(!showDns)}
                className="flex h-[36px] w-fit items-center gap-2 rounded-lg border border-[#DEDEDE] px-5 text-[13px] font-medium text-[#444444] hover:bg-[#FAFAFA]"
              >
                DNS instructions
                <ChevronDown
                  size={16}
                  className={`transition-transform ${
                    showDns ? "rotate-180" : ""
                  }`}
                />
              </button>

              <button
                type="button"
                onClick={() => {
                  setConnected(false);
                  setDomain("");
                  setShowDns(false);
                }}
                className="flex h-[36px] w-fit items-center gap-2 rounded-lg border border-[#F2DADA] px-5 text-[13px] font-medium text-[#B02D3E] hover:bg-[#FFF7F7]"
              >
                <Trash2 size={15} />
                Disconnect
              </button>
            </div>

            {showDns && (
              <div className="mt-5 rounded-lg border border-[#EAEAEA] p-4">
                <h3 className="text-[14px] font-semibold text-[#333333]">
                  DNS records
                </h3>

                <p className="mt-1 text-[13px] leading-6 text-[#777777]">
                  These are example placeholders. Actual DNS values will be
                  provided when domain services are implemented.
                </p>

                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[440px] text-left">
                    <thead>
                      <tr className="border-b border-[#EEEEEE] text-[13px] text-[#777777]">
                        <th className="pb-3 pr-4 font-medium">Type</th>
                        <th className="pb-3 pr-4 font-medium">Name</th>
                        <th className="pb-3 font-medium">Value</th>
                      </tr>
                    </thead>

                    <tbody>
                      <tr className="text-[13px] text-[#444444]">
                        <td className="py-3 pr-4 font-medium">CNAME</td>
                        <td className="py-3 pr-4">www</td>
                        <td className="py-3">Provided during setup</td>
                      </tr>

                      <tr className="border-t border-[#EEEEEE] text-[13px] text-[#444444]">
                        <td className="py-3 pr-4 font-medium">TXT</td>
                        <td className="py-3 pr-4">_vendbaze</td>
                        <td className="py-3">Verification token</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Domain security */}
      <section className="rounded-xl border border-[#EAEAEA] bg-white px-5 py-5 sm:px-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#F5F5F5] text-[#555555]">
            <ShieldCheck size={19} strokeWidth={1.8} />
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="text-[16px] font-semibold text-[#222222]">
              Domain security
            </h2>

            <p className="mt-1 text-[13px] leading-6 text-[#777777]">
              Your storefront will be served over HTTPS after your custom
              domain has been verified and its SSL certificate is active.
            </p>

            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-3">
              <div className="flex items-center gap-2 text-[13px] text-[#555555]">
                <LockKeyhole size={16} className="text-[#777777]" />
                SSL certificate
              </div>

              <div className="flex items-center gap-2 text-[13px] text-[#555555]">
                <ShieldCheck size={16} className="text-[#777777]" />
                Domain verification
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Registration modal */}
      {showRegistration && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/35 px-4 py-6 backdrop-blur-[5px]"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeRegistration();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="registration-title"
            className="my-auto w-full max-w-[520px] overflow-hidden rounded-2xl border border-[#EEEEEE] bg-white shadow-[0_20px_80px_rgba(0,0,0,0.18)]"
          >
            {/* Modal header */}
            <div className="flex items-start justify-between border-b border-[#EEEEEE] px-5 py-5 sm:px-6">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF1EC] text-[#F75221]">
                  <Globe2 size={19} />
                </div>

                <div>
                  <h2
                    id="registration-title"
                    className="text-[17px] font-semibold text-[#222222]"
                  >
                    Register a domain
                  </h2>
                  <p className="mt-1 text-[13px] text-[#777777]">
                    Get a new domain for your storefront.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeRegistration}
                aria-label="Close modal"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#888888] transition hover:bg-[#F5F5F5] hover:text-[#333333]"
              >
                <X size={18} />
              </button>
            </div>

            <div className="px-5 py-5 sm:px-6">
              {/* Progress */}
              <div className="mb-7 flex items-center gap-2">
                {[1, 2, 3].map((step) => (
                  <div key={step} className="flex flex-1 items-center gap-2">
                    <div
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold ${
                        registrationStep >= step
                          ? "bg-[#F75221] text-white"
                          : "bg-[#F1F1F1] text-[#999999]"
                      }`}
                    >
                      {registrationStep > step ? (
                        <Check size={14} />
                      ) : (
                        step
                      )}
                    </div>

                    <span
                      className={`hidden text-[13px] sm:block ${
                        registrationStep >= step
                          ? "font-medium text-[#333333]"
                          : "text-[#999999]"
                      }`}
                    >
                      {step === 1
                        ? "Domain"
                        : step === 2
                          ? "Your details"
                          : "Review"}
                    </span>

                    {step !== 3 && (
                      <div className="h-px flex-1 bg-[#EEEEEE]" />
                    )}
                  </div>
                ))}
              </div>

              {/* Step 1: Domain */}
              {registrationStep === 1 && (
                <div>
                  <h3 className="text-[16px] font-semibold text-[#222222]">
                    What domain would you like?
                  </h3>

                  <p className="mt-1.5 text-[13px] leading-6 text-[#777777]">
                    Enter the domain name you want for your store. You can
                    include an extension such as .com, .store or .ng.
                  </p>

                  <div className="mt-5">
                    <label
                      htmlFor="registration-domain"
                      className={labelClass}
                    >
                      Domain name
                    </label>

                    <input
                      id="registration-domain"
                      type="text"
                      autoFocus
                      value={registrationDomain}
                      onChange={(event) =>
                        setRegistrationDomain(event.target.value.toLowerCase())
                      }
                      onKeyDown={(event) => {
                        if (event.key === "Enter") continueRegistration();
                      }}
                      placeholder="yourbrand.com"
                      className={inputClass}
                    />
                  </div>

                  <div className="mt-4 flex items-start gap-2 rounded-lg bg-[#F8F8F8] px-3.5 py-3">
                    <Info
                      size={16}
                      className="mt-0.5 shrink-0 text-[#777777]"
                    />
                    <p className="text-[13px] leading-5 text-[#777777]">
                      Domain availability and pricing will be checked
                      through our domain registrar when this feature is
                      implemented.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={continueRegistration}
                    className="mt-6 flex h-[36px] w-full items-center justify-center gap-2 rounded-lg bg-[#F75221] px-5 text-[14px] font-semibold text-white transition hover:bg-[#E84919]"
                  >
                    Continue
                    <ArrowRight size={16} />
                  </button>
                </div>
              )}

              {/* Step 2: Contact details */}
              {registrationStep === 2 && (
                <div>
                  <button
                    type="button"
                    onClick={() => setRegistrationStep(1)}
                    className="mb-4 flex items-center gap-1.5 text-[13px] font-medium text-[#777777] hover:text-[#F75221]"
                  >
                    <ArrowLeft size={15} />
                    Back to domain
                  </button>

                  <h3 className="text-[16px] font-semibold text-[#222222]">
                    Registration details
                  </h3>

                  <p className="mt-1.5 text-[13px] leading-6 text-[#777777]">
                    Enter the contact information to associate with this
                    domain registration.
                  </p>

                  <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="first-name" className={labelClass}>
                        First name
                      </label>
                      <input
                        id="first-name"
                        value={registrationDetails.firstName}
                        onChange={(event) =>
                          updateRegistrationDetails(
                            "firstName",
                            event.target.value
                          )
                        }
                        placeholder="First name"
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label htmlFor="last-name" className={labelClass}>
                        Last name
                      </label>
                      <input
                        id="last-name"
                        value={registrationDetails.lastName}
                        onChange={(event) =>
                          updateRegistrationDetails(
                            "lastName",
                            event.target.value
                          )
                        }
                        placeholder="Last name"
                        className={inputClass}
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label htmlFor="registration-email" className={labelClass}>
                        Email address
                      </label>
                      <input
                        id="registration-email"
                        type="email"
                        value={registrationDetails.email}
                        onChange={(event) =>
                          updateRegistrationDetails(
                            "email",
                            event.target.value
                          )
                        }
                        placeholder="you@example.com"
                        className={inputClass}
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label htmlFor="registration-phone" className={labelClass}>
                        Phone number
                      </label>
                      <input
                        id="registration-phone"
                        type="tel"
                        value={registrationDetails.phone}
                        onChange={(event) =>
                          updateRegistrationDetails(
                            "phone",
                            event.target.value
                          )
                        }
                        placeholder="+234 800 000 0000"
                        className={inputClass}
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label htmlFor="registration-country" className={labelClass}>
                        Country
                      </label>
                      <input
                        id="registration-country"
                        value={registrationDetails.country}
                        onChange={(event) =>
                          updateRegistrationDetails(
                            "country",
                            event.target.value
                          )
                        }
                        placeholder="Country"
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={continueToReview}
                    className="mt-6 flex h-[36px] w-full items-center justify-center gap-2 rounded-lg bg-[#F75221] px-5 text-[14px] font-semibold text-white transition hover:bg-[#E84919]"
                  >
                    Review registration
                    <ArrowRight size={16} />
                  </button>
                </div>
              )}

              {/* Step 3: Review */}
              {registrationStep === 3 && (
                <div>
                  <button
                    type="button"
                    onClick={() => setRegistrationStep(2)}
                    className="mb-4 flex items-center gap-1.5 text-[13px] font-medium text-[#777777] hover:text-[#F75221]"
                  >
                    <ArrowLeft size={15} />
                    Back to details
                  </button>

                  <h3 className="text-[16px] font-semibold text-[#222222]">
                    Review your details
                  </h3>

                  <p className="mt-1.5 text-[13px] leading-6 text-[#777777]">
                    Confirm the information below before proceeding.
                  </p>

                  <div className="mt-5 rounded-xl border border-[#EAEAEA]">
                    <div className="flex items-center gap-3 border-b border-[#EEEEEE] p-4">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FFF1EC] text-[#F75221]">
                        <Globe2 size={17} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] text-[#777777]">
                          Domain name
                        </p>
                        <p className="mt-0.5 break-all text-[15px] font-semibold text-[#222222]">
                          {registrationDomain}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-3 p-4">
                      <div>
                        <p className="text-[13px] text-[#999999]">
                          Registrant name
                        </p>
                        <p className="mt-0.5 text-[14px] font-medium text-[#333333]">
                          {registrationDetails.firstName}{" "}
                          {registrationDetails.lastName}
                        </p>
                      </div>

                      <div>
                        <p className="text-[13px] text-[#999999]">
                          Email address
                        </p>
                        <p className="mt-0.5 break-all text-[14px] font-medium text-[#333333]">
                          {registrationDetails.email}
                        </p>
                      </div>

                      <div>
                        <p className="text-[13px] text-[#999999]">
                          Phone number
                        </p>
                        <p className="mt-0.5 text-[14px] font-medium text-[#333333]">
                          {registrationDetails.phone}
                        </p>
                      </div>

                      <div>
                        <p className="text-[13px] text-[#999999]">
                          Country
                        </p>
                        <p className="mt-0.5 text-[14px] font-medium text-[#333333]">
                          {registrationDetails.country}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex items-start gap-2 rounded-lg bg-[#FFF8F4] px-3.5 py-3">
                    <Info
                      size={16}
                      className="mt-0.5 shrink-0 text-[#F75221]"
                    />
                    <p className="text-[13px] leading-5 text-[#777777]">
                      This is a registration preview. Domain availability,
                      pricing, payment and final registration will be
                      handled through our registrar integration.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={submitRegistration}
                    className="mt-6 flex h-[36px] w-full items-center justify-center gap-2 rounded-lg bg-[#F75221] px-5 text-[14px] font-semibold text-white transition hover:bg-[#E84919]"
                  >
                    <ShoppingCart size={16} />
                    Complete preview
                  </button>
                </div>
              )}
            </div>

            <div className="border-t border-[#EEEEEE] px-5 py-3 sm:px-6">
              <p className="text-center text-[13px] text-[#999999]">
                Domain registration is not active yet.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Notification */}
      {notice && (
        <div
          role="status"
          className="fixed right-5 top-5 z-[120] flex max-w-[min(420px,calc(100vw-40px))] items-start gap-3 rounded-xl border border-[#EAEAEA] bg-white p-3 shadow-[0_8px_30px_rgba(0,0,0,0.12)]"
        >
          <CircleHelp
            size={18}
            className="mt-0.5 shrink-0 text-[#F75221]"
          />

          <p className="flex-1 text-[13px] leading-5 text-[#333333]">
            {notice}
          </p>

          <button
            type="button"
            onClick={() => setNotice("")}
            aria-label="Dismiss message"
            className="ml-1 text-[18px] leading-5 text-[#888888] hover:text-[#333333]"
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}
