"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "../../../supabase/server";

const SUPPORT_BUCKET = "support-attachments";
const MAX_FILES = 5;
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "application/pdf",
  "text/plain",
  "application/zip",
]);

export type SupportActionResult = {
  success: boolean;
  error?: string;
  ticketId?: string;
  ticketNumber?: number;
};

function cleanFileName(name: string) {
  const safe = name
    .replace(/[\\/]/g, "-")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .slice(0, 120);
  return safe || "attachment";
}


async function uploadAttachments({
  supabase,
  userId,
  ticketId,
  messageId,
  files,
}: {
  supabase: Awaited<ReturnType<typeof createClient>>;
  userId: string;
  ticketId: string;
  messageId: string;
  files: File[];
}) {
  const uploadedPaths: string[] = [];

  for (const file of files) {
    if (!file.size || file.size > MAX_FILE_SIZE || !ALLOWED_TYPES.has(file.type)) {
      return { success: false as const, error: "One or more attachments are unsupported or exceed 10 MB.", uploadedPaths };
    }

    const path = `${userId}/${ticketId}/${messageId}/${crypto.randomUUID()}-${cleanFileName(file.name)}`;
    const { error: uploadError } = await supabase.storage
      .from(SUPPORT_BUCKET)
      .upload(path, file, { contentType: file.type, upsert: false });

    if (uploadError) {
      return { success: false as const, error: uploadError.message, uploadedPaths };
    }

    uploadedPaths.push(path);

    const { error: metadataError } = await supabase
      .from("support_ticket_attachments")
      .insert({
        ticket_id: ticketId,
        message_id: messageId,
        uploaded_by: userId,
        storage_path: path,
        file_name: file.name.slice(0, 255),
        mime_type: file.type || "application/octet-stream",
        file_size: file.size,
      });

    if (metadataError) {
      return { success: false as const, error: "Unable to save attachment details.", uploadedPaths };
    }
  }

  return { success: true as const, uploadedPaths };
}


async function removeUploadedFiles(
  supabase: Awaited<ReturnType<typeof createClient>>,
  paths: string[]
) {
  if (paths.length) {
    await supabase.storage.from(SUPPORT_BUCKET).remove(paths);
  }
}


export async function createSupportTicket(formData: FormData): Promise<SupportActionResult> {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) return { success: false, error: "Please sign in to create a support ticket." };

  const subject = String(formData.get("subject") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();
  const files = formData.getAll("attachments").filter((entry): entry is File => entry instanceof File && entry.size > 0);

  if (subject.length < 3 || subject.length > 160) {
    return { success: false, error: "Subject must be between 3 and 160 characters." };
  }
  if (!message || message.length > 10000) {
    return { success: false, error: "Message is required and must be 10,000 characters or fewer." };
  }
  if (![
    "store_setup", "products", "orders", "store_design", "billing",
    "domains", "account", "technical", "vendtag", "other",
  ].includes(category)) {
    return { success: false, error: "Select a valid support category." };
  }
  if (files.length > MAX_FILES) return { success: false, error: `Attach no more than ${MAX_FILES} files.` };

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("selected_store_id")
    .eq("id", user.id)
    .maybeSingle();
  if (profileError) return { success: false, error: "Unable to verify your store. Please try again." };

  const selectedStoreId = profile?.selected_store_id ?? null;
  if (selectedStoreId) {
    const { data: store, error: storeError } = await supabase
      .from("stores")
      .select("id")
      .eq("id", selectedStoreId)
      .eq("merchant_id", user.id)
      .maybeSingle();
    if (storeError || !store) return { success: false, error: "Your selected store could not be verified." };
  }

  const { data: ticket, error: ticketError } = await supabase
    .from("support_tickets")
    .insert({
      merchant_id: user.id,
      store_id: selectedStoreId,
      subject,
      category,
    })
    .select("id, ticket_number")
    .single();

  if (ticketError || !ticket) {
    console.error("Support ticket creation error:", ticketError);
    return { success: false, error: "We couldn't create your ticket. Please try again." };
  }

  const { data: firstMessage, error: messageError } = await supabase
    .from("support_ticket_messages")
    .insert({ ticket_id: ticket.id, sender_id: user.id, sender_type: "merchant", message })
    .select("id")
    .single();

  if (messageError || !firstMessage) {
    await supabase.from("support_tickets").delete().eq("id", ticket.id).eq("merchant_id", user.id);
    return { success: false, error: "Ticket was created but the message could not be saved. Please try again." };
  }

  const uploaded = await uploadAttachments({
    supabase,
    userId: user.id,
    ticketId: ticket.id,
    messageId: firstMessage.id,
    files,
  });

  if (!uploaded.success) {
    await removeUploadedFiles(supabase, uploaded.uploadedPaths);
    await supabase.from("support_ticket_attachments").delete().eq("ticket_id", ticket.id);
    await supabase.from("support_ticket_messages").delete().eq("ticket_id", ticket.id);
    await supabase.from("support_tickets").delete().eq("id", ticket.id).eq("merchant_id", user.id);
    return { success: false, error: uploaded.error };
  }

  revalidatePath("/dashboard/support");
  return { success: true, ticketId: ticket.id, ticketNumber: Number(ticket.ticket_number) };
}


export async function replyToSupportTicket(formData: FormData): Promise<SupportActionResult> {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { success: false, error: "Please sign in to reply." };

  const ticketId = String(formData.get("ticketId") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();
  const files = formData.getAll("attachments").filter((entry): entry is File => entry instanceof File && entry.size > 0);

  if (!ticketId) return { success: false, error: "Ticket not found." };
  if (!message && files.length === 0) return { success: false, error: "Write a message or attach a file." };
  if (message.length > 10000) return { success: false, error: "Message must be 10,000 characters or fewer." };
  if (files.length > MAX_FILES) return { success: false, error: `Attach no more than ${MAX_FILES} files.` };

  const { data: ticket, error: ticketError } = await supabase
    .from("support_tickets")
    .select("id, ticket_number, status")
    .eq("id", ticketId)
    .eq("merchant_id", user.id)
    .maybeSingle();
  if (ticketError || !ticket) return { success: false, error: "Ticket not found or access denied." };
  if (ticket.status === "closed") return { success: false, error: "This ticket is closed. Create a new ticket if you need further help." };

  const { data: newMessage, error: insertError } = await supabase
    .from("support_ticket_messages")
    .insert({ ticket_id: ticket.id, sender_id: user.id, sender_type: "merchant", message: message || "Attachment sent." })
    .select("id")
    .single();
  if (insertError || !newMessage) return { success: false, error: "Unable to send your reply. Please try again." };

  const uploaded = await uploadAttachments({
    supabase,
    userId: user.id,
    ticketId: ticket.id,
    messageId: newMessage.id,
    files,
  });
  if (!uploaded.success) {
    await removeUploadedFiles(supabase, uploaded.uploadedPaths);
    await supabase.from("support_ticket_attachments").delete().eq("message_id", newMessage.id);
    await supabase.from("support_ticket_messages").delete().eq("id", newMessage.id);
    return { success: false, error: uploaded.error };
  }

  revalidatePath("/dashboard/support");
  return { success: true, ticketId: ticket.id, ticketNumber: Number(ticket.ticket_number) };
}
