"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "../../../../supabase/server";

export type CheckoutSettingsInput = {
  storeId: string;
  whatsappCheckoutMessage: string;
  whatsappButtonLabel: string;
  collectCustomerName: boolean;
  collectCustomerEmail: boolean;
  collectDeliveryAddress: boolean;
};

export async function saveCheckoutSettings(input: CheckoutSettingsInput) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { success: false, message: "Your session has expired. Please sign in again." };
  if (!input.storeId) return { success: false, message: "Select a store before saving checkout settings." };
  const message = input.whatsappCheckoutMessage.trim();
  const buttonLabel = input.whatsappButtonLabel.trim();
  if (message.length > 1000) return { success: false, message: "Your checkout message must be 1,000 characters or fewer." };
  if (!buttonLabel || buttonLabel.length > 40) return { success: false, message: "Enter a checkout button label of up to 40 characters." };

  const { data: store } = await supabase.from("stores").select("id").eq("id", input.storeId).eq("merchant_id", user.id).maybeSingle();
  if (!store) return { success: false, message: "Store not found or you do not have permission to manage it." };

  const { error } = await supabase.from("stores").update({
    whatsapp_checkout_message: message || null,
    whatsapp_checkout_button_label: buttonLabel,
    checkout_collect_name: input.collectCustomerName,
    checkout_collect_email: input.collectCustomerEmail,
    checkout_collect_address: input.collectDeliveryAddress,
    updated_at: new Date().toISOString(),
  }).eq("id", input.storeId).eq("merchant_id", user.id);

  if (error) {
    console.error("Checkout settings save failed:", error);
    return { success: false, message: "Unable to save checkout settings. Apply the latest database migration and try again." };
  }
  revalidatePath("/dashboard/settings/checkout");
  revalidatePath("/dashboard/settings/general");
  return { success: true, message: "Checkout settings saved successfully." };
}
