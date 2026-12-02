import { createContext } from "react";

import type { TaskDueNotification } from "@/features/notifications/types";

export type NotificationContextValue = {
  notifications: TaskDueNotification[];
  unreadCount: number;
  isLoading: boolean;
  markAsRead: (notificationId: number) => Promise<void>;
};

export const NotificationContext =
  createContext<NotificationContextValue | null>(null);
