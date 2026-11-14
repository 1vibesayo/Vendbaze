
"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "../../../../../supabase/server";

type UpdateOrderInput = {
  items: {
    product_id: string;
    variant_id: string | null;
    quantity: number;
  }[];
  customer_name: string;
  customer_email?: string;
  customer_phone?: string;
  delivery_method?: string;
  delivery_address?: string;
  delivery_city?: string;
  delivery_state?: string;
  delivery_postal_code?: string;
  delivery_country?: string;
  delivery_fee: number;
  discount_amount: number;
  payment_status: "pending" | "paid";
  payment_method?: string;
  customer_note?: string;
  merchant_note?: string;
};

export async function updateManualOrder(
  orderId: string,
  input: UpdateOrderInput
) {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      success: false,
      error: "Your session has expired. Please sign in again.",
    };
  }

  if (!orderId) {
    return { success: false, error: "Invalid order." };
  }

  if (!input.customer_name?.trim()) {
    return { success: false, error: "Enter the customer's name." };
  }

  if (!input.items?.length) {
    return { success: false, error: "Add at least one product." };
  }

  const { data: orderIdResult, error } = await supabase.rpc(
    "update_manual_order",
    {
      p_order_id: orderId,
      p_items: input.items,
      p_customer_name: input.customer_name.trim(),
      p_customer_email: input.customer_email || null,
      p_customer_phone: input.customer_phone || null,
      p_delivery_method: input.delivery_method || null,
      p_delivery_address: input.delivery_address || null,
      p_delivery_city: input.delivery_city || null,
      p_delivery_state: input.delivery_state || null,
      p_delivery_postal_code: input.delivery_postal_code || null,
      p_delivery_country: input.delivery_country || "Nigeria",
      p_delivery_fee: input.delivery_fee,
      p_discount_amount: input.discount_amount,
      p_payment_status: input.payment_status,
      p_payment_method: input.payment_method || null,
      p_customer_note: input.customer_note || null,
      p_merchant_note: input.merchant_note || null,
    }
  );

  if (error) {
    console.error("Update manual order error:", error);

    return {
      success: false,
      error: error.message || "Unable to update this order.",
    };
  }

  revalidatePath("/dashboard/orders");
  revalidatePath(`/dashboard/orders/${orderId}/edit`);

  return {
    success: true,
    orderId: orderIdResult,
  };
}
