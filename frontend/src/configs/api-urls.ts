export const API_URLS = {
  auth: {
    signIn: "accounts/token/",
    register: "accounts/user/create/",
    getCurrentUser: "accounts/me/",
  },
  tasks: {
    getTasks: "tasks/",
    createTask: "tasks/",
    getTask: (taskId: number) => `tasks/${taskId}/`,
    updateTask: (taskId: number) => `tasks/${taskId}/`,
    deleteTask: (taskId: number) => `tasks/${taskId}/`,
  },
  notifications: {
    list: "notifications/",
    socketTicket: "notifications/socket-ticket/",
    markRead: (notificationId: number) => `notifications/${notificationId}/read/`,
  },
};