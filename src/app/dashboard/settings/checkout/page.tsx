import { redirect } from "next/navigation";
import { createClient } from "../../../../supabase/server";
import CheckoutSettingsForm from "./checkout-settings-form";

export const dynamic = "force-dynamic";

export default async function CheckoutSettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("selected_store_id").eq("id", user.id).maybeSingle();
  if (!profile?.selected_store_id) redirect("/dashboard/stores");
  const { data: store, error } = await supabase.from("stores").select("id,name,whatsapp_phone,whatsapp_checkout_message,whatsapp_checkout_button_label,checkout_collect_name,checkout_collect_email,checkout_collect_address").eq("id", profile.selected_store_id).eq("merchant_id", user.id).maybeSingle();
  if (error || !store) redirect("/dashboard/stores");
  return <CheckoutSettingsForm initial={{
    storeId: store.id,
    storeName: store.name,
    whatsappPhone: store.whatsapp_phone ?? "",
    whatsappCheckoutMessage: store.whatsapp_checkout_message ?? "Hello! I'd like to place an order.",
    whatsappButtonLabel: store.whatsapp_checkout_button_label ?? "Order via WhatsApp",
    collectCustomerName: store.checkout_collect_name ?? true,
    collectCustomerEmail: store.checkout_collect_email ?? false,
    collectDeliveryAddress: store.checkout_collect_address ?? true,
  }} />;
}
