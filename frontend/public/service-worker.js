/*
Web Push is disabled. Retain the service-worker handlers as a reference.

self.addEventListener("push", (event) => {
  if (!event.data) return;

  let payload;
  try {
    payload = event.data.json();
  } catch {
    payload = { body: event.data.text() };
  }
  if (payload.is_read) return;

  const title = payload.title || "Task due soon";
  const options = {
    body: payload.body || "A task is due within the next three days.",
    icon: "/favicon.svg",
    badge: "/favicon.svg",
    tag: `task-due-${payload.id || "upcoming"}`,
    renotify: false,
    data: { url: payload.url || "/tasks" },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = new URL(
    event.notification.data?.url || "/tasks",
    self.location.origin,
  ).href;

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then(
      (windowClients) => {
        const existingClient = windowClients.find(
          (client) => client.url === targetUrl && "focus" in client,
        );
        if (existingClient) return existingClient.focus();
        return clients.openWindow(targetUrl);
      },
    ),
  );
});
*/
