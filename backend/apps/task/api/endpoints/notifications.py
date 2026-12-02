import hashlib
import secrets
from datetime import timedelta

from django.db import transaction
from django.db.models import F
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.task.api.serializers import (
    TaskDueNotificationSerializer,
)
from apps.task.models import (
    NotificationSocketTicket,
    TaskDueNotification,
)
# Web Push is disabled.
# from django.conf import settings
# from apps.task.api.serializers import PushSubscriptionSerializer
# from apps.task.models import PushSubscription


class NotificationListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        notifications = (
            TaskDueNotification.objects.select_related("task")
            .filter(
                task__user=request.user,
                task__completed=False,
                task__due_date=F("due_date"),
            )
        )
        unread_count = notifications.filter(is_read=False).count()
        recent_notifications = notifications[:50]
        return Response(
            {
                "unread_count": unread_count,
                "notifications": TaskDueNotificationSerializer(
                    recent_notifications, many=True
                ).data,
            }
        )


class MarkNotificationReadView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        notification = get_object_or_404(
            TaskDueNotification.objects.filter(
                task__user=request.user,
                task__completed=False,
                task__due_date=F("due_date"),
            ),
            pk=pk,
        )
        if not notification.is_read:
            notification.is_read = True
            notification.save(update_fields=["is_read"])
        return Response(TaskDueNotificationSerializer(notification).data)


class NotificationSocketTicketView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        raw_ticket = secrets.token_urlsafe(32)
        ticket_hash = hashlib.sha256(raw_ticket.encode("utf-8")).hexdigest()
        expires_at = timezone.now() + timedelta(seconds=30)
        NotificationSocketTicket.objects.create(
            user=request.user,
            token_hash=ticket_hash,
            expires_at=expires_at,
        )
        return Response(
            {"ticket": raw_ticket, "expires_in": 30},
            status=status.HTTP_201_CREATED,
        )


# Web Push is disabled; retain the configuration and subscription APIs as a
# reference only.
# class PushConfigurationView(APIView):
#     permission_classes = [permissions.IsAuthenticated]
#
#     def get(self, request):
#         public_key = getattr(settings, "WEBPUSH_VAPID_PUBLIC_KEY", "")
#         private_key = getattr(settings, "WEBPUSH_VAPID_PRIVATE_KEY", "")
#         if not public_key or not private_key:
#             return Response(
#                 {"detail": "Browser push notifications are not configured."},
#                 status=status.HTTP_503_SERVICE_UNAVAILABLE,
#             )
#         return Response({"public_key": public_key})
#
#
# class PushSubscriptionView(APIView):
#     permission_classes = [permissions.IsAuthenticated]
#
#     def post(self, request):
#         serializer = PushSubscriptionSerializer(data=request.data)
#         serializer.is_valid(raise_exception=True)
#         subscription = serializer.validated_data
#         PushSubscription.objects.update_or_create(
#             endpoint=subscription["endpoint"],
#             defaults={
#                 "user": request.user,
#                 "p256dh": subscription["keys"]["p256dh"],
#                 "auth": subscription["keys"]["auth"],
#             },
#         )
#         return Response(status=status.HTTP_204_NO_CONTENT)
#
#     def delete(self, request):
#         serializer = PushSubscriptionSerializer(data=request.data)
#         serializer.is_valid(raise_exception=True)
#         PushSubscription.objects.filter(
#             user=request.user,
#             endpoint=serializer.validated_data["endpoint"],
#         ).delete()
#         return Response(status=status.HTTP_204_NO_CONTENT)


def consume_notification_socket_ticket(raw_ticket):
    if not raw_ticket:
        return None

    ticket_hash = hashlib.sha256(raw_ticket.encode("utf-8")).hexdigest()
    now = timezone.now()
    with transaction.atomic():
        ticket = (
            NotificationSocketTicket.objects.select_for_update()
            .select_related("user")
            .filter(token_hash=ticket_hash)
            .first()
        )
        if (
            ticket is None
            or ticket.consumed_at is not None
            or ticket.expires_at <= now
        ):
            return None
        ticket.consumed_at = now
        ticket.save(update_fields=["consumed_at"])
        return ticket.user
