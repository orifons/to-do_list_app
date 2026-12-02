from datetime import timedelta

from asgiref.sync import async_to_sync
from celery import shared_task
from channels.layers import get_channel_layer
from django.db import transaction
from django.utils import timezone

from apps.task.models import (
    NotificationSocketTicket,
    TaskDueNotification,
    TaskItem,
)

# Web Push is disabled.
# import json
# import logging
# from django.conf import settings
# from pywebpush import WebPushException, webpush
# from apps.task.models import PushSubscription
# logger = logging.getLogger(__name__)


@shared_task
def scan_due_task_notifications():
    now = timezone.now()
    deadline = now + timedelta(days=3)
    task_ids = TaskItem.objects.filter(
        completed=False,
        due_date__gte=now,
        due_date__lte=deadline,
    ).values_list("pk", flat=True)
    created_count = 0

    for task_id in task_ids.iterator():
        with transaction.atomic():
            task = (
                TaskItem.objects.select_for_update()
                .filter(
                    pk=task_id,
                    completed=False,
                    due_date__gte=now,
                    due_date__lte=deadline,
                )
                .first()
            )
            if task is None:
                continue
            notification, created = TaskDueNotification.objects.get_or_create(
                task=task,
                due_date=task.due_date,
            )
        if created:
            created_count += 1
            deliver_task_notification.delay(notification.pk)

    return created_count


@shared_task(
    bind=True,
    autoretry_for=(Exception,),
    retry_backoff=True,
    retry_kwargs={"max_retries": 5},
)
def deliver_task_notification(self, notification_id):
    notification = (
        TaskDueNotification.objects.select_related("task", "task__user")
        .filter(pk=notification_id)
        .first()
    )
    if notification is None:
        return

    now = timezone.now()
    deadline = now + timedelta(days=3)
    task = notification.task
    if (
        task.completed
        or notification.is_read
        or task.due_date != notification.due_date
        or not now <= task.due_date <= deadline
    ):
        return

    payload = {
        "type": "notification.created",
        "id": notification.pk,
        "task_id": task.pk,
        "task_title": task.title,
        "due_date": notification.due_date.isoformat(),
        "created_at": notification.created_at.isoformat(),
        "is_read": notification.is_read,
    }
    channel_layer = get_channel_layer()
    async_to_sync(channel_layer.group_send)(
        f"task-notifications-{task.user_id}",
        {"type": "notification.created", "notification": payload},
    )

    # Web Push is disabled; retain the delivery implementation as a reference.
    # if (
    #     not settings.WEBPUSH_VAPID_PUBLIC_KEY
    #     or not settings.WEBPUSH_VAPID_PRIVATE_KEY
    # ):
    #     logger.warning(
    #         "Web Push is not configured; notification %s was sent only in-app.",
    #         notification.pk,
    #     )
    #     return
    #
    # subscriptions = PushSubscription.objects.filter(user_id=task.user_id)
    # delivery_error = None
    # for subscription in subscriptions.iterator():
    #     try:
    #         webpush(
    #             subscription_info={
    #                 "endpoint": subscription.endpoint,
    #                 "keys": {
    #                     "p256dh": subscription.p256dh,
    #                     "auth": subscription.auth,
    #                 },
    #             },
    #             data=json.dumps(
    #                 {
    #                     **payload,
    #                     "title": "Task due soon",
    #                     "body": f"{task.title} is due within the next three days.",
    #                     "url": "/tasks",
    #                 }
    #             ),
    #             vapid_private_key=settings.WEBPUSH_VAPID_PRIVATE_KEY,
    #             vapid_claims={"sub": settings.WEBPUSH_VAPID_CLAIMS_EMAIL},
    #             ttl=86400,
    #             timeout=10,
    #         )
    #     except WebPushException as exc:
    #         response = getattr(exc, "response", None)
    #         response_status = getattr(response, "status_code", None)
    #         if response_status in (404, 410):
    #             subscription.delete()
    #             continue
    #         logger.exception(
    #             "Web Push delivery failed for subscription %s.",
    #             subscription.pk,
    #         )
    #         delivery_error = exc
    # if delivery_error is not None:
    #     raise delivery_error


@shared_task
def purge_expired_notification_socket_tickets():
    cutoff = timezone.now() - timedelta(days=1)
    return NotificationSocketTicket.objects.filter(
        expires_at__lt=cutoff
    ).delete()[0]
