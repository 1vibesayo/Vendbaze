
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bell,
  CheckCheck,
  CircleAlert,
  Package,
  ShoppingBag,
  Store,
  CreditCard,
  X,
} from "lucide-react";
import { createClient } from "../../supabase/client";

type NotificationRecord = {
  id: string;
  type: "order" | "product" | "store" | "subscription" | "system";
  title: string;
  message: string;
  action_url: string | null;
  read_at: string | null;
  created_at: string;
};

type NotificationsDrawerProps = {
  initialNotifications: NotificationRecord[];
  initialUnreadCount: number;
};

type NotificationTab = "activity" | "updates";

function getNotificationIcon(type: NotificationRecord["type"]) {
  switch (type) {
    case "order":
      return ShoppingBag;
    case "product":
      return Package;
    case "store":
      return Store;
    case "subscription":
      return CreditCard;
    default:
      return CircleAlert;
  }
}

function formatNotificationDate(date: string) {
  const notificationDate = new Date(date);
  const now = new Date();

  const difference = now.getTime() - notificationDate.getTime();
  const minutes = Math.floor(difference / 60000);
  const hours = Math.floor(difference / 3600000);
  const days = Math.floor(difference / 86400000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;

  return notificationDate.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year:
      notificationDate.getFullYear() !== now.getFullYear()
        ? "numeric"
        : undefined,
  });
}

function belongsToTab(
  notification: NotificationRecord,
  tab: NotificationTab
) {
  if (tab === "activity") {
    return ["order", "product", "store"].includes(notification.type);
  }

  return ["subscription", "system"].includes(notification.type);
}

export default function NotificationsDrawer({
  initialNotifications,
  initialUnreadCount,
}: NotificationsDrawerProps) {
  const router = useRouter();

  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<NotificationTab>("activity");
  const [notifications, setNotifications] =
    useState<NotificationRecord[]>(initialNotifications);
  const [unreadCount, setUnreadCount] = useState(initialUnreadCount);
  const [isLoading, setIsLoading] = useState(false);
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const [error, setError] = useState("");

  const filteredNotifications = useMemo(
    () =>
      notifications.filter((notification) =>
        belongsToTab(notification, activeTab)
      ),
    [notifications, activeTab]
  );

  const fetchNotifications = useCallback(async () => {
    setIsLoading(true);
    setError("");

    const supabase = createClient();

    const [
      { data, error: notificationsError },
      { count, error: countError },
    ] = await Promise.all([
      supabase
        .from("notifications")
        .select(
          "id, type, title, message, action_url, read_at, created_at"
        )
        .order("created_at", { ascending: false })
        .limit(50),

      supabase
        .from("notifications")
        .select("*", { count: "exact", head: true })
        .is("read_at", null),
    ]);

    if (notificationsError || countError) {
      setError("Unable to load your notifications. Please try again.");
      setIsLoading(false);
      return;
    }

    setNotifications((data ?? []) as NotificationRecord[]);
    setUnreadCount(count ?? 0);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  async function markAsRead(notification: NotificationRecord) {
    if (!notification.read_at) {
      const supabase = createClient();
      const readAt = new Date().toISOString();

      const { error: updateError } = await supabase
        .from("notifications")
        .update({ read_at: readAt })
        .eq("id", notification.id)
        .is("read_at", null);

      if (updateError) {
        setError("Unable to update this notification. Please try again.");
        return;
      }

      setNotifications((current) =>
        current.map((item) =>
          item.id === notification.id
            ? { ...item, read_at: readAt }
            : item
        )
      );

      setUnreadCount((current) => Math.max(0, current - 1));
    }

    setIsOpen(false);

    if (
      notification.action_url &&
      notification.action_url.startsWith("/") &&
      !notification.action_url.startsWith("//")
    ) {
      router.push(notification.action_url);
    }
  }

  async function markAllAsRead() {
    if (unreadCount === 0 || isMarkingAll) return;

    setIsMarkingAll(true);
    setError("");

    const supabase = createClient();
    const readAt = new Date().toISOString();

    const { error: updateError } = await supabase
      .from("notifications")
      .update({ read_at: readAt })
      .is("read_at", null);

    if (updateError) {
      setError("Unable to update your notifications. Please try again.");
      setIsMarkingAll(false);
      return;
    }

    setNotifications((current) =>
      current.map((item) =>
        item.read_at ? item : { ...item, read_at: readAt }
      )
    );

    setUnreadCount(0);
    setIsMarkingAll(false);
  }

  return (
    <>
      {/* Header notification button */}
      <button
        type="button"
        aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
        aria-expanded={isOpen}
        onClick={() => {
          setIsOpen(true);
          void fetchNotifications();
        }}
        className="relative flex h-[41px] w-[41px] items-center justify-center rounded-lg border border-[#eeeeee] text-[#777] transition hover:bg-[#fafafa]"
      >
        <Bell size={16} />

        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[#F75221] px-1 text-[13px] font-semibold leading-none text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {/* Drawer overlay */}
      <div
        className={`fixed inset-0 z-[100] ${
          isOpen ? "pointer-events-auto" : "pointer-events-none"
        }`}
        aria-hidden={!isOpen}
      >
        <button
          type="button"
          aria-label="Close notifications"
          tabIndex={isOpen ? 0 : -1}
          onClick={() => setIsOpen(false)}
          className={`absolute inset-0 bg-black/35 transition-opacity duration-300 ${
            isOpen ? "opacity-100" : "opacity-0"
          }`}
        />

        <section
          role="dialog"
          aria-modal="true"
          aria-label="Notifications"
          className={`absolute inset-y-0 right-0 flex w-full flex-col bg-white shadow-2xl transition-transform duration-300 ease-out sm:w-[440px] ${
            isOpen ? "translate-x-0" : "translate-x-full"
          }`}
        >
          {/* Drawer header */}
          <div className="flex h-[68px] shrink-0 items-center justify-between border-b border-[#eeeeee] px-5 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Close notifications"
                onClick={() => setIsOpen(false)}
                className="flex h-[41px] w-[41px] items-center justify-center rounded-lg text-[#666] transition hover:bg-[#f5f5f5] sm:hidden"
              >
                <ArrowLeft size={19} />
              </button>

              <h2 className="text-[16px] font-bold text-[#171717]">
                Notifications
              </h2>
            </div>

            <button
              type="button"
              aria-label="Close notifications"
              onClick={() => setIsOpen(false)}
              className="hidden h-[41px] w-[41px] items-center justify-center rounded-lg text-[#777] transition hover:bg-[#f5f5f5] sm:flex"
            >
              <X size={18} />
            </button>
          </div>

          {/* Tab switcher */}
          <div className="shrink-0 border-b border-[#eeeeee] px-5 sm:px-6">
            <div className="flex items-center gap-6">
              <button
                type="button"
                onClick={() => setActiveTab("activity")}
                className={`relative flex h-[48px] items-center gap-2 text-[13px] font-semibold transition ${
                  activeTab === "activity"
                    ? "text-[#222222]"
                    : "text-[#999999] hover:text-[#555555]"
                }`}
              >
                My activity

                {activeTab === "activity" && (
                  <span className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[#F75221]" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("updates")}
                className={`relative flex h-[48px] items-center gap-2 text-[13px] font-semibold transition ${
                  activeTab === "updates"
                    ? "text-[#222222]"
                    : "text-[#999999] hover:text-[#555555]"
                }`}
              >
                App updates

                {activeTab === "updates" && (
                  <span className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[#F75221]" />
                )}
              </button>
            </div>
          </div>

          {/* Notification list */}
          <div className="min-h-0 flex-1 overflow-y-auto">
            {error && (
              <div className="mx-5 mt-5 rounded-lg border border-[#f5d5d2] bg-[#fff7f6] p-2 sm:mx-6">
                <p className="text-[13px] leading-5 text-[#c3443b]">
                  {error}
                </p>
                <button
                  type="button"
                  onClick={() => void fetchNotifications()}
                  className="mt-2 h-[41px] w-fit text-[13px] font-semibold text-[#F75221]"
                >
                  Try again
                </button>
              </div>
            )}

            {isLoading && notifications.length === 0 ? (
              <div className="space-y-4 p-5 sm:p-6">
                {Array.from({ length: 5 }).map((_, index) => (
                  <div key={index} className="flex gap-3">
                    <div className="h-10 w-10 shrink-0 animate-pulse rounded-full bg-[#f0f0f0]" />
                    <div className="flex-1 space-y-2 pt-1">
                      <div className="h-3 w-2/3 animate-pulse rounded bg-[#f0f0f0]" />
                      <div className="h-3 w-full animate-pulse rounded bg-[#f0f0f0]" />
                      <div className="h-3 w-1/4 animate-pulse rounded bg-[#f0f0f0]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredNotifications.length === 0 ? (
              <div className="flex min-h-full flex-col items-center justify-center px-8 py-16 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#fff3ef] text-[#F75221]">
                  <Bell size={23} strokeWidth={1.7} />
                </div>

                <h3 className="mt-5 text-[15px] font-semibold text-[#333]">
                  {activeTab === "activity"
                    ? "No activity yet"
                    : "No app updates yet"}
                </h3>

                <p className="mt-2 max-w-[260px] text-[13px] leading-5 text-[#999]">
                  {activeTab === "activity"
                    ? "Updates about your store, products and orders will appear here."
                    : "Important updates about Vendbaze and your subscription will appear here."}
                </p>
              </div>
            ) : (
              <div>
                {filteredNotifications.map((notification) => {
                  const Icon = getNotificationIcon(notification.type);
                  const isUnread = !notification.read_at;

                  return (
                    <button
                      key={notification.id}
                      type="button"
                      onClick={() => void markAsRead(notification)}
                      className={`relative flex w-full gap-3 border-b border-[#f1f1f1] px-5 py-4 text-left transition hover:bg-[#fafafa] sm:px-6 ${
                        isUnread ? "bg-[#fffaf8]" : "bg-white"
                      }`}
                    >
                      {isUnread && (
                        <span className="absolute right-5 top-4 h-2 w-2 rounded-full bg-[#F75221] sm:right-6" />
                      )}

                      <div className="relative mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#fff0eb] text-[#F75221]">
                        <Icon size={17} strokeWidth={1.8} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3 pr-4">
                          <p className="min-w-0 text-[13px] font-semibold leading-5 text-[#333]">
                            {notification.title}
                          </p>

                          <span className="shrink-0 whitespace-nowrap text-[13px] leading-5 text-[#aaa]">
                            {formatNotificationDate(notification.created_at)}
                          </span>
                        </div>

                        <p className="mt-1 text-[13px] leading-5 text-[#777]">
                          {notification.message}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Floating bottom action */}
          <div className="pointer-events-none absolute inset-x-0 bottom-[52px] z-10 flex justify-center px-5 pb-4">
            <button
              type="button"
              onClick={() => void markAllAsRead()}
              disabled={unreadCount === 0 || isMarkingAll}
              className="pointer-events-auto flex h-[41px] w-fit items-center gap-2 rounded-lg border border-[#e7e7e7] bg-white px-5 text-[13px] font-semibold text-[#555555] shadow-lg shadow-black/[0.08] transition hover:bg-[#f7f7f7] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CheckCheck size={15} />
              {isMarkingAll ? "Updating..." : "Mark all as read"}
            </button>
          </div>

          {/* Drawer footer */}
          <div className="flex h-[52px] shrink-0 items-center justify-center border-t border-[#eeeeee] bg-white px-5">
            <p className="text-[13px] text-[#aaa]">
              Showing your 50 most recent notifications
            </p>
          </div>
        </section>
      </div>
    </>
  );
}
