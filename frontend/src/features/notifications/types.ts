export type TaskDueNotification = {
  id: number;
  task_id: number;
  task_title: string;
  due_date: string;
  created_at: string;
  is_read: boolean;
};

export type NotificationSnapshot = {
  unread_count: number;
  notifications: TaskDueNotification[];
};
