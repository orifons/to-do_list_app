import { useContext } from "react";

import { NotificationContext } from "@/features/notifications/notification-context";

export function useNotificationCenter() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error(
      "useNotificationCenter must be used within a NotificationProvider.",
    );
  }
  return context;
}
