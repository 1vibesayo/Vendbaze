
import { redirect } from "next/navigation";
import { createClient } from "../../../supabase/server";
import SupportClient, {
  type SupportTicket,
  type SupportMessage,
  type SupportAttachment,
} from "./support-client";

export default async function SupportPage() {
  const supabase = await createClient();

  // Authenticate merchant
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Fetch all merchant tickets, newest activity first
  const { data: ticketsData, error: ticketsError } = await supabase
    .from("support_tickets")
    .select(
      "id, ticket_number, subject, category, status, priority, created_at, updated_at, last_message_at, store_id"
    )
    .eq("merchant_id", user.id)
    .order("last_message_at", { ascending: false });

  if (ticketsError) {
    console.error(
      "Support tickets query failed:",
      ticketsError.message
    );
  }

  const ticketRows = (ticketsData ?? []) as unknown as SupportTicket[];

  const ticketIds = ticketRows.map((ticket) => ticket.id);

  let messages: SupportMessage[] = [];

  // Fetch messages belonging to the merchant's tickets
  if (ticketIds.length > 0) {
    const { data: messageData, error: messageError } = await supabase
      .from("support_ticket_messages")
      .select(
        "id, ticket_id, sender_id, sender_type, message, created_at"
      )
      .in("ticket_id", ticketIds)
      .order("created_at", { ascending: true });

    if (messageError) {
      console.error(
        "Support messages query failed:",
        messageError.message
      );
    } else {
      messages = (messageData ?? []) as unknown as SupportMessage[];
    }

    // Fetch attachments belonging to the retrieved messages
    const messageIds = messages.map((message) => message.id);

    if (messageIds.length > 0) {
      const { data: attachmentData, error: attachmentError } =
        await supabase
          .from("support_ticket_attachments")
          .select(
            "id, ticket_id, message_id, file_name, mime_type, file_size, storage_path"
          )
          .in("message_id", messageIds);

      if (attachmentError) {
        console.error(
          "Support attachments query failed:",
          attachmentError.message
        );
      } else {
        const rows = (attachmentData ??
          []) as unknown as Omit<SupportAttachment, "url">[];

        const attachmentsByMessage = new Map<
          string,
          SupportAttachment[]
        >();

        // Generate signed URLs for private attachments
        const { data: signedFiles, error: signedFilesError } =
          rows.length > 0
            ? await supabase.storage
                .from("support-attachments")
                .createSignedUrls(
                  rows.map((attachment) => attachment.storage_path),
                  60 * 60
                )
            : { data: [], error: null };

        if (signedFilesError) {
          console.error(
            "Support attachment signed URL generation failed:",
            signedFilesError.message
          );
        }

        // Map storage paths to signed URLs.
        // Supabase allows both path and signedUrl to be null.
        const signedByPath = new Map<string, string | null>();

        for (const file of signedFiles ?? []) {
          if (file.path) {
            signedByPath.set(
              file.path,
              file.signedUrl ?? file.signedURL ?? null
            );
          }
        }

        // Group attachments by their message ID
        for (const attachment of rows) {
          const mapped: SupportAttachment = {
            ...attachment,
            url:
              signedByPath.get(attachment.storage_path) ?? null,
          };

          const existingAttachments =
            attachmentsByMessage.get(attachment.message_id) ?? [];

          existingAttachments.push(mapped);

          attachmentsByMessage.set(
            attachment.message_id,
            existingAttachments
          );
        }

        // Attach files to their corresponding messages
        messages = messages.map((message) => ({
          ...message,
          attachments:
            attachmentsByMessage.get(message.id) ?? [],
        }));
      }
    }
  }

  // Resolve merchant display name
  const fullName =
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    user.email?.split("@")[0] ||
    "You";

  return (
    <SupportClient
      initialTickets={ticketRows}
      initialMessages={messages}
      merchantName={fullName}
    />
  );
}
