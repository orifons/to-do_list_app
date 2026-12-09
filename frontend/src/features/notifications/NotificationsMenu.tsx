import { Bell, Check } from "lucide-react";
import { toast } from "react-hot-toast";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useNotificationCenter } from "@/features/notifications/useNotificationCenter";
import { getApiError } from "@/lib/api-error";

function NotificationsMenu() {
  const {
    notifications,
    unreadCount,
    isLoading,
    markAsRead,
  } = useNotificationCenter();

  const handleMarkRead = async (notificationId: number) => {
    try {
      await markAsRead(notificationId);
    } catch (error) {
      toast.error(getApiError(error).message);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            className="relative size-10 rounded-full"
            variant="ghost"
            size="icon"
            aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
          />
        }
      >
        <Bell className="size-4" aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-destructive-foreground">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex items-center justify-between">
            <span>Notifications</span>
            <span>{unreadCount} unread</span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        {isLoading ? (
          <div className="px-3 py-5 text-center text-sm text-muted-foreground">
            Loading notifications...
          </div>
        ) : notifications.length === 0 ? (
          <div className="px-3 py-5 text-center text-sm text-muted-foreground">
            No upcoming task notifications.
          </div>
        ) : (
          <div className="max-h-80 overflow-y-auto">
            {notifications.map((notification) => (
              <DropdownMenuItem
                key={notification.id}
                onClick={() => void handleMarkRead(notification.id)}
                className="items-start whitespace-normal"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">
                    {notification.task_title}
                  </span>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    Due {new Date(notification.due_date).toLocaleString()}
                  </span>
                </span>
                {!notification.is_read && (
                  <Check
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-label="Unread"
                  />
                )}
              </DropdownMenuItem>
            ))}
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default NotificationsMenu;
