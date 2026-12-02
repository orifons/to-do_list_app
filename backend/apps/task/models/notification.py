from django.conf import settings
from django.db import models


class TaskDueNotification(models.Model):
    task = models.ForeignKey(
        "task.TaskItem",
        on_delete=models.CASCADE,
        related_name="due_notifications",
    )
    due_date = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)
    is_read = models.BooleanField(default=False)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["task", "due_date"],
                name="unique_task_due_notification",
            )
        ]


# Web Push is disabled; retain this model definition as a reference only.
# class PushSubscription(models.Model):
#     user = models.ForeignKey(
#         settings.AUTH_USER_MODEL,
#         on_delete=models.CASCADE,
#         related_name="push_subscriptions",
#     )
#     endpoint = models.URLField(max_length=2048, unique=True)
#     p256dh = models.CharField(max_length=255)
#     auth = models.CharField(max_length=255)
#     created_at = models.DateTimeField(auto_now_add=True)
#     updated_at = models.DateTimeField(auto_now=True)


class NotificationSocketTicket(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="notification_socket_tickets",
    )
    token_hash = models.CharField(max_length=64, unique=True)
    expires_at = models.DateTimeField()
    consumed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
