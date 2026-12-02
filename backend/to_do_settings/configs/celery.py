from django.conf import settings

from .redis import REDIS_URL

CELERY_BROKER_URL = REDIS_URL
CELERY_TASK_SERIALIZER = "json"
CELERY_ACCEPT_CONTENT = ["json"]
CELERY_TIMEZONE = settings.TIME_ZONE
CELERY_BEAT_SCHEDULE = {
    "scan-tasks-due-within-three-days": {
        "task": "apps.task.tasks.scan_due_task_notifications",
        "schedule": 60.0,
    },
    "purge-expired-notification-socket-tickets": {
        "task": "apps.task.tasks.purge_expired_notification_socket_tickets",
        "schedule": 3600.0,
    },
}
