from django.urls import path

from apps.task.consumers import TaskNotificationConsumer

websocket_urlpatterns = [
    path("ws/notifications/", TaskNotificationConsumer.as_asgi()),
]
