"use client";

import { useState, useTransition } from "react";
import { MessageCircle, Save, ExternalLink } from "lucide-react";
import { saveCheckoutSettings, type CheckoutSettingsInput } from "./actions";
import { SettingsCard, SettingsHeader, SettingsNotice, settingsInputClass, settingsLabelClass } from "../_components/settings-ui";

type Values = CheckoutSettingsInput & { storeName: string; whatsappPhone: string };

export default function CheckoutSettingsForm({ initial }: { initial: Values }) {
  const [values, setValues] = useState(initial);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState(false);
  const [pending, startTransition] = useTransition();
  function update<K extends keyof Values>(key: K, value: Values[K]) { setValues((current) => ({ ...current, [key]: value })); }
  function save() {
    setNotice(""); setError(false);
    startTransition(async () => {
      const result = await saveCheckoutSettings(values);
      setNotice(result.message); setError(!result.success);
    });
  }
  const phoneDigits = values.whatsappPhone.replace(/\D/g, "");
  return (
    <div className="mx-auto w-full max-w-[820px]">
      <SettingsHeader title="Checkout" description="Customize how customers prepare their orders and contact your store through WhatsApp." />
      <SettingsNotice message={notice} error={error} />
      <div className="space-y-5">
        <SettingsCard title="WhatsApp checkout" description="Customers will send their order details to your store through WhatsApp.">
          <div className="flex items-start gap-3 rounded-xl border border-[#eaeaea] bg-[#fafafa] p-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#e9f8ef] text-[#23834d]"><MessageCircle size={18} /></span>
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-semibold text-[#292929]">WhatsApp contact number</p>
              <p className="mt-1 text-[12px] text-[#777777]">Managed from General settings. This number is read-only here.</p>
              <p className="mt-2 text-[13px] font-semibold text-[#222222]">{values.whatsappPhone || "No WhatsApp number added"}</p>
              {!values.whatsappPhone && <a href="/dashboard/settings/general" className="mt-2 inline-flex text-[12px] font-semibold text-[#f75221] hover:underline">Add number in General settings <ExternalLink size={13} className="ml-1" /></a>}
            </div>
            <span className="rounded-full bg-[#f0f0f0] px-2.5 py-1 text-[12px] text-[#666666]">Read only</span>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="block"><span className={settingsLabelClass}>Checkout button label</span><input className={settingsInputClass} maxLength={40} value={values.whatsappButtonLabel} onChange={(event) => update("whatsappButtonLabel", event.target.value)} placeholder="Order via WhatsApp" /></label>
            <div><span className={settingsLabelClass}>Checkout destination</span><div className="flex h-[38px] items-center rounded-lg border border-[#e5e5e5] bg-[#f8f8f8] px-3 text-[12px] text-[#777777]">WhatsApp · {phoneDigits || "Not configured"}</div></div>
          </div>
          <label className="mt-4 block"><span className={settingsLabelClass}>Opening message</span><textarea className="min-h-[104px] w-full resize-y rounded-lg border border-[#dedede] bg-white px-3 py-2.5 text-[12px] leading-5 text-[#262626] outline-none placeholder:text-[#a3a3a3] focus:border-[#f75221]" maxLength={1000} value={values.whatsappCheckoutMessage} onChange={(event) => update("whatsappCheckoutMessage", event.target.value)} placeholder="Hello! I'd like to place an order." /><span className="mt-1 block text-right text-[12px] text-[#999999]">{values.whatsappCheckoutMessage.length}/1,000</span></label>
          <p className="mt-2 text-[12px] leading-5 text-[#888888]">Use a short greeting. Order details can be added to the message when the storefront WhatsApp checkout flow is connected.</p>
        </SettingsCard>
        <SettingsCard title="Customer information" description="Choose the information you want customers to provide before contacting you.">
          <div className="space-y-4">
            {([
              ["collectCustomerName", "Customer name", "Ask customers for their name."],
              ["collectCustomerEmail", "Email address", "Allow customers to include an email address."],
              ["collectDeliveryAddress", "Delivery address", "Ask for a delivery address for physical orders."],
            ] as const).map(([key, title, description]) => (
              <label key={key} className="flex cursor-pointer items-start gap-3">
                <input type="checkbox" checked={values[key]} onChange={(event) => update(key, event.target.checked)} className="mt-0.5 h-4 w-4 accent-[#f75221]" />
                <span><span className="block text-[12px] font-medium text-[#333333]">{title}</span><span className="mt-0.5 block text-[12px] text-[#888888]">{description}</span></span>
              </label>
            ))}
          </div>
        </SettingsCard>
        <div className="flex justify-end"><button type="button" onClick={save} disabled={pending} className="inline-flex h-[38px] items-center gap-2 rounded-lg bg-[#f75221] px-5 text-[12px] font-semibold text-white transition hover:bg-[#e84618] disabled:cursor-not-allowed disabled:opacity-60"><Save size={15} />{pending ? "Saving..." : "Save changes"}</button></div>
      </div>
    </div>
  );
}
