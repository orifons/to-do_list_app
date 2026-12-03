export const API_URLS = {
  auth: {
    csrfToken: "accounts/csrf/",
    signIn: "accounts/token/",
    restoreSession: "accounts/token/refresh/",
    signOut: "accounts/token/logout/",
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