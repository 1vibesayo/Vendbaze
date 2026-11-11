
import { createClient } from "../supabase/server";

export type CreateNotificationInput = {
  type: "order" | "product" | "store" | "subscription" | "system";
  title: string;
  message: string;
  actionUrl?: string | null;
  metadata?: Record<string, unknown>;
};

export async function createNotification(
  notification: CreateNotificationInput
): Promise<{ success: boolean; id?: string; error?: string }> {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase.rpc("create_notification", {
      notification_type: notification.type,
      notification_title: notification.title,
      notification_message: notification.message,
      notification_action_url: notification.actionUrl ?? null,
      notification_metadata: notification.metadata ?? {},
    });

    if (error) {
      console.error("Notification creation failed:", error.message);

      return {
        success: false,
        error: error.message,
      };
    }

    return {
      success: true,
      id: data,
    };
  } catch (error) {
    console.error("Notification creation error:", error);

    return {
      success: false,
      error: "Unable to create notification.",
    };
  }
}
