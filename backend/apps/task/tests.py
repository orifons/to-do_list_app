import hashlib
from datetime import timedelta
from unittest.mock import patch

from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from channels.routing import URLRouter
from channels.testing import WebsocketCommunicator
from django.contrib.auth import get_user_model
from django.test import TestCase, TransactionTestCase, override_settings
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient

from apps.task.api.endpoints.notifications import (
    consume_notification_socket_ticket,
)
from apps.task.middleware import NotificationTicketAuthMiddleware
from apps.task.models import (
    NotificationSocketTicket,
    TaskDueNotification,
    TaskItem,
)
from apps.task.routing import websocket_urlpatterns
from apps.task.tasks import scan_due_task_notifications


class TaskDueNotificationTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(
            username="task-owner", password="test-password"
        )
        self.other_user = get_user_model().objects.create_user(
            username="other-owner", password="test-password"
        )
        self.client = APIClient()
        self.client.force_authenticate(self.user)
        self.now = timezone.now()

    def create_task(self, *, user=None, due_date=None, completed=False):
        return TaskItem.objects.create(
            user=user or self.user,
            title="Prepare report",
            due_date=due_date or self.now + timedelta(hours=12),
            completed=completed,
        )

    @patch("apps.task.tasks.deliver_task_notification.delay")
    @patch("apps.task.tasks.timezone.now")
    def test_scanner_notifies_only_pending_tasks_inside_72_hour_window(
        self, mocked_now, mocked_deliver
    ):
        mocked_now.return_value = self.now
        inside_tasks = [
            self.create_task(due_date=self.now),
            self.create_task(due_date=self.now + timedelta(days=3)),
        ]
        self.create_task(due_date=self.now - timedelta(microseconds=1))
        self.create_task(due_date=self.now + timedelta(days=3, microseconds=1))
        self.create_task(due_date=self.now + timedelta(hours=1), completed=True)

        self.assertEqual(scan_due_task_notifications(), 2)
        self.assertEqual(scan_due_task_notifications(), 0)
        self.assertEqual(TaskDueNotification.objects.count(), 2)
        self.assertCountEqual(
            TaskDueNotification.objects.values_list("task_id", flat=True),
            [task.pk for task in inside_tasks],
        )
        self.assertEqual(mocked_deliver.call_count, 2)

    def test_notification_list_and_read_endpoint_are_scoped_to_owner(self):
        own_task = self.create_task()
        other_task = self.create_task(user=self.other_user)
        own_notification = TaskDueNotification.objects.create(
            task=own_task, due_date=own_task.due_date
        )
        foreign_notification = TaskDueNotification.objects.create(
            task=other_task, due_date=other_task.due_date
        )

        response = self.client.get(reverse("notifications"))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["unread_count"], 1)
        self.assertEqual(len(response.data["notifications"]), 1)
        self.assertEqual(response.data["notifications"][0]["id"], own_notification.pk)

        read_response = self.client.post(
            reverse("notification-read", args=[own_notification.pk])
        )
        self.assertEqual(read_response.status_code, 200)
        self.assertTrue(read_response.data["is_read"])

        foreign_response = self.client.post(
            reverse("notification-read", args=[foreign_notification.pk])
        )
        self.assertEqual(foreign_response.status_code, 404)

    def test_socket_ticket_is_single_use_and_expires(self):
        response = self.client.post(reverse("notification-socket-ticket"))
        raw_ticket = response.data["ticket"]

        self.assertEqual(consume_notification_socket_ticket(raw_ticket), self.user)
        self.assertIsNone(consume_notification_socket_ticket(raw_ticket))

        with patch("apps.task.api.endpoints.notifications.timezone.now") as mocked_now:
            mocked_now.return_value = self.now
            NotificationSocketTicket.objects.create(
                user=self.user,
                token_hash=hashlib.sha256(
                    b"expired-ticket"
                ).hexdigest(),
                expires_at=self.now - timedelta(seconds=1),
            )
        self.assertIsNone(consume_notification_socket_ticket("expired-ticket"))

    def test_rescheduling_a_task_creates_a_new_reminder_identity(self):
        task = self.create_task()
        original_notification = TaskDueNotification.objects.create(
            task=task, due_date=task.due_date
        )
        task.due_date += timedelta(days=1)
        task.save(update_fields=["due_date"])
        new_notification = TaskDueNotification.objects.create(
            task=task, due_date=task.due_date
        )

        self.assertNotEqual(original_notification.due_date, new_notification.due_date)
        self.assertEqual(task.due_notifications.count(), 2)


@override_settings(
    CHANNEL_LAYERS={
        "default": {"BACKEND": "channels.layers.InMemoryChannelLayer"}
    }
)
class TaskNotificationWebSocketTests(TransactionTestCase):
    def test_ticket_authenticates_socket_and_delivers_group_notifications(self):
        user = get_user_model().objects.create_user(
            username="socket-owner", password="test-password"
        )
        response = APIClient()
        response.force_authenticate(user)
        ticket_response = response.post(reverse("notification-socket-ticket"))
        raw_ticket = ticket_response.data["ticket"]

        async def communicate():
            communicator = WebsocketCommunicator(
                NotificationTicketAuthMiddleware(
                    URLRouter(websocket_urlpatterns)
                ),
                f"/ws/notifications/?ticket={raw_ticket}",
            )
            connected, _ = await communicator.connect()
            if not connected:
                return False, None

            await get_channel_layer().group_send(
                f"task-notifications-{user.pk}",
                {
                    "type": "notification.created",
                    "notification": {"id": 123, "task_title": "Review"},
                },
            )
            message = await communicator.receive_json_from()
            await communicator.disconnect()
            return True, message

        connected, message = async_to_sync(communicate)()
        self.assertTrue(connected)
        self.assertEqual(message, {"id": 123, "task_title": "Review"})
