import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-hot-toast";

import axiosInstance from "@/configs/axios";
import { API_URLS } from "@/configs/api-urls";
import authStore from "@/features/auth/store/auth";
import type {
  NotificationSnapshot,
  TaskDueNotification,
} from "@/features/notifications/types";
import { getApiError } from "@/lib/api-error";
import {
  NotificationContext,
  type NotificationContextValue,
} from "@/features/notifications/notification-context";
import { Clock3 } from "lucide-react";

type SocketTicket = { ticket: string };

// Web Push is disabled; retain its configuration helpers for reference.
// type PushConfiguration = { public_key: string };
// function decodeVapidPublicKey(value: string) {
//   const base64 = value
//     .replace(/-/g, "+")
//     .replace(/_/g, "/")
//     .padEnd(Math.ceil(value.length / 4) * 4, "=");
//   const binary = atob(base64);
//   return Uint8Array.from(binary, (character) => character.charCodeAt(0));
// }

function notificationQueryKey(userId: number) {
  return ["notifications", userId] as const;
}

export function NotificationProvider({ children }: { children: ReactNode }) {
  const user = authStore((state) => state.user);
  const isAuthenticated = authStore((state) => state.isAuthenticated);
  const queryClient = useQueryClient();
  const shownNotificationIds = useRef(new Set<number>());
  const queryKey = useMemo(
    () => notificationQueryKey(user?.id ?? 0),
    [user?.id],
  );

  const notificationsQuery = useQuery({
    queryKey,
    queryFn: async () => {
      const { data } = await axiosInstance.get<NotificationSnapshot>(
        API_URLS.notifications.list,
      );
      return data;
    },
    enabled: isAuthenticated && user !== null,
    refetchOnWindowFocus: true,
  });

  useEffect(() => {
    if (!isAuthenticated || user === null) return;

    const connection = {
      disposed: false,
      reconnectTimer: undefined as number | undefined,
      socket: undefined as WebSocket | undefined,
      retryDelay: 1_000,
    };
    const shownIds = shownNotificationIds.current;

    const scheduleReconnect = () => {
      if (connection.disposed || connection.reconnectTimer !== undefined) return;
      connection.reconnectTimer = window.setTimeout(() => {
        connection.reconnectTimer = undefined;
        void connect();
      }, connection.retryDelay);
      connection.retryDelay = Math.min(connection.retryDelay * 2, 30_000);
    };

    const connect = async () => {
      try {
        const { data } = await axiosInstance.post<SocketTicket>(
          API_URLS.notifications.socketTicket,
        );
        if (connection.disposed) return;

        const socketUrl = new URL(
          "/ws/notifications/",
          new URL(
            import.meta.env.VITE_API_BASE_URL || window.location.origin,
            window.location.origin,
          ),
        );
        socketUrl.protocol =
          socketUrl.protocol === "https:" ? "wss:" : "ws:";
        socketUrl.searchParams.set("ticket", data.ticket);
        const socket = new WebSocket(socketUrl);
        connection.socket = socket;

        socket.onopen = () => {
          connection.retryDelay = 1_000;
          void queryClient.invalidateQueries({ queryKey });
        };
        socket.onmessage = (event: MessageEvent<string>) => {
          let notification: TaskDueNotification;
          try {
            notification = JSON.parse(event.data) as TaskDueNotification;
          } catch (error) {
            console.error("Could not parse a task notification.", error);
            return;
          }

          if (
            typeof notification.id !== "number" ||
            typeof notification.task_title !== "string" ||
            typeof notification.is_read !== "boolean"
          ) {
            console.error("Received an invalid task notification payload.");
            return;
          }
          if (shownIds.has(notification.id)) return;
          shownIds.add(notification.id);

          if (!notification.is_read) {
            toast.custom(
              <div className="flex items-start gap-3 p-3 border border-solid border-border rounded-2xl">
                <div className="rounded-full bg-primary/10 p-2 text-primary">
                  <Clock3 className="size-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="font-semibold">Task due soon</p>
                  <p className="mt-1 wrap-break-word text-sm">
                    {notification.task_title}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    This task is due within the next three days.
                  </p>
                </div>
              </div>,
              { duration: 6000, id: `task-due-${notification.id}` },
            );
          }
          void queryClient.invalidateQueries({ queryKey });
        };
        socket.onclose = scheduleReconnect;
        socket.onerror = () => socket.close();
      } catch (error) {
        if (connection.disposed) return;
        console.error(
          "Could not connect to real-time task notifications.",
          getApiError(error).message,
        );
        scheduleReconnect();
      }
    };

    void connect();
    return () => {
      connection.disposed = true;
      if (connection.reconnectTimer !== undefined) {
        window.clearTimeout(connection.reconnectTimer);
      }
      connection.socket?.close();
      shownIds.clear();
    };
  }, [isAuthenticated, queryClient, user, queryKey]);

  // Web Push is disabled; retain its browser subscription code as a reference.
  // const enablePush = useCallback(async () => {
  //   if (
  //     !("serviceWorker" in navigator) ||
  //     !("PushManager" in window) ||
  //     !("Notification" in window)
  //   ) {
  //     throw new Error("This browser does not support push notifications.");
  //   }
  //
  //   const permission =
  //     Notification.permission === "default"
  //       ? await Notification.requestPermission()
  //       : Notification.permission;
  //   if (permission !== "granted") {
  //     throw new Error("Allow notifications in your browser to enable push alerts.");
  //   }
  //
  //   const { data: config } = await axiosInstance.get<PushConfiguration>(
  //     API_URLS.notifications.pushConfig,
  //   );
  //   const registration = await navigator.serviceWorker.register(
  //     "/service-worker.js",
  //   );
  //   const existingSubscription = await registration.pushManager.getSubscription();
  //   const subscription =
  //     existingSubscription ??
  //     (await registration.pushManager.subscribe({
  //       userVisibleOnly: true,
  //       applicationServerKey: decodeVapidPublicKey(config.public_key),
  //     }));
  //
  //   await axiosInstance.post(
  //     API_URLS.notifications.pushSubscriptions,
  //     subscription.toJSON(),
  //   );
  // }, []);

  const markAsRead = useCallback(
    async (notificationId: number) => {
      const { data: notification } = await axiosInstance.post<TaskDueNotification>(
        API_URLS.notifications.markRead(notificationId),
      );
      toast.dismiss(`task-due-${notificationId}`);
      queryClient.setQueryData<NotificationSnapshot>(queryKey, (current) => {
        if (!current) return current;
        const wasUnread = current.notifications.some(
          (item) => item.id === notificationId && !item.is_read,
        );
        return {
          unread_count: Math.max(
            0,
            current.unread_count - (wasUnread ? 1 : 0),
          ),
          notifications: current.notifications.map((item) =>
            item.id === notificationId ? notification : item,
          ),
        };
      });
    },
    [queryClient, queryKey],
  );

  const value = useMemo<NotificationContextValue>(
    () => ({
      notifications: notificationsQuery.data?.notifications ?? [],
      unreadCount: notificationsQuery.data?.unread_count ?? 0,
      isLoading: notificationsQuery.isPending,
      markAsRead,
    }),
    [
      notificationsQuery.data,
      notificationsQuery.isPending,
      markAsRead,
    ],
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}
