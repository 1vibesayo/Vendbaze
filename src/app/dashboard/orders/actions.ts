
"use server";

import { createClient } from "../../../supabase/server";
import { revalidatePath } from "next/cache";

export type OrderStatus =
  | "pending"
  | "processing"
  | "completed"
  | "cancelled";

const ORDER_STATUSES: OrderStatus[] = [
  "pending",
  "processing",
  "completed",
  "cancelled",
];

function getOrderStatus(status?: string): OrderStatus {
  return ORDER_STATUSES.includes(status as OrderStatus)
    ? (status as OrderStatus)
    : "pending";
}

export type UpdateOrderInput = {
  items: {
    product_id: string;
    variant_id: string | null;
    quantity: number;
  }[];
  customer_name: string;
  customer_email: string | null;
  customer_phone: string | null;
  delivery_method: string | null;
  delivery_address: string | null;
  delivery_city: string | null;
  delivery_state: string | null;
  delivery_postal_code: string | null;
  delivery_country: string | null;
  delivery_fee: number;
  discount_amount: number;
  payment_status: "pending" | "paid";
  payment_method: string | null;
  customer_note: string | null;
  merchant_note: string | null;
  status?: OrderStatus;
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
      error: "You must be logged in to update an order.",
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("selected_store_id")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile?.selected_store_id) {
    return { success: false, error: "No active store was found." };
  }

  if (!orderId) {
    return { success: false, error: "Invalid order." };
  }

  if (!input.customer_name?.trim()) {
    return { success: false, error: "Customer name is required." };
  }

  if (!Array.isArray(input.items) || input.items.length === 0) {
    return {
      success: false,
      error: "Add at least one product to this order.",
    };
  }

  const items = input.items.map((item) => ({
    product_id: item.product_id,
    variant_id: item.variant_id || null,
    quantity: Math.max(1, Math.floor(Number(item.quantity) || 1)),
  }));

  if (items.some((item) => !item.product_id)) {
    return {
      success: false,
      error: "One or more order items are invalid.",
    };
  }

  const { data: existingOrder, error: orderError } = await supabase
    .from("orders")
    .select("id")
    .eq("id", orderId)
    .eq("store_id", profile.selected_store_id)
    .eq("merchant_id", user.id)
    .maybeSingle();

  if (orderError || !existingOrder) {
    return {
      success: false,
      error: "Order not found or you do not have permission to edit it.",
    };
  }

  const { error: updateError } = await supabase.rpc("update_manual_order", {
    p_order_id: orderId,
    p_items: items,
    p_customer_name: input.customer_name.trim(),
    p_customer_email: input.customer_email?.trim() || null,
    p_customer_phone: input.customer_phone?.trim() || null,
    p_delivery_method: input.delivery_method || null,
    p_delivery_address: input.delivery_address?.trim() || null,
    p_delivery_city: input.delivery_city?.trim() || null,
    p_delivery_state: input.delivery_state?.trim() || null,
    p_delivery_postal_code: input.delivery_postal_code?.trim() || null,
    p_delivery_country: input.delivery_country?.trim() || null,
    p_delivery_fee: Math.max(0, Number(input.delivery_fee) || 0),
    p_discount_amount: Math.max(0, Number(input.discount_amount) || 0),
    p_payment_status: input.payment_status,
    p_payment_method: input.payment_method || null,
    p_customer_note: input.customer_note?.trim() || null,
    p_merchant_note: input.merchant_note?.trim() || null,
  });

  if (updateError) {
    console.error("Update manual order error:", updateError);
    return {
      success: false,
      error: updateError.message || "Unable to update this order.",
    };
  }

  const { data: statusUpdate, error: statusError } = await supabase
    .from("orders")
    .update({ status: getOrderStatus(input.status) })
    .eq("id", orderId)
    .eq("store_id", profile.selected_store_id)
    .eq("merchant_id", user.id)
    .select("id")
    .maybeSingle();

  if (statusError || !statusUpdate) {
    console.error("Update order status error:", statusError);
    return {
      success: false,
      error: "The order details were updated, but its status could not be saved. Please refresh and try again.",
    };
  }

  revalidatePath("/dashboard/orders");
  revalidatePath(`/dashboard/orders/${orderId}`);
  revalidatePath(`/dashboard/orders/${orderId}/edit`);

  return { success: true };
}
