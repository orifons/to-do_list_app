from rest_framework import serializers

from apps.task.models import TaskDueNotification

# Web Push is disabled.
# from urllib.parse import urlparse


class TaskDueNotificationSerializer(serializers.ModelSerializer):
    task_id = serializers.IntegerField(read_only=True)
    task_title = serializers.CharField(source="task.title", read_only=True)

    class Meta:
        model = TaskDueNotification
        fields = [
            "id",
            "task_id",
            "task_title",
            "due_date",
            "created_at",
            "is_read",
        ]


# Web Push is disabled; retain subscription validation as a reference only.
# class PushSubscriptionKeysSerializer(serializers.Serializer):
#     p256dh = serializers.CharField(max_length=255)
#     auth = serializers.CharField(max_length=255)
#
#
# class PushSubscriptionSerializer(serializers.Serializer):
#     endpoint = serializers.URLField(max_length=2048)
#     keys = PushSubscriptionKeysSerializer()
#
#     def validate_endpoint(self, endpoint):
#         parsed = urlparse(endpoint)
#         hostname = (parsed.hostname or "").lower()
#         try:
#             port = parsed.port
#         except ValueError as exc:
#             raise serializers.ValidationError(
#                 "The push endpoint has an invalid port."
#             ) from exc
#         trusted_hosts = (
#             hostname == "fcm.googleapis.com"
#             or hostname.endswith(".push.services.mozilla.com")
#             or hostname == "updates.push.services.mozilla.com"
#             or hostname.endswith(".notify.windows.com")
#             or hostname.endswith(".push.apple.com")
#         )
#         if (
#             parsed.scheme != "https"
#             or parsed.username is not None
#             or parsed.password is not None
#             or port not in (None, 443)
#             or not trusted_hosts
#         ):
#             raise serializers.ValidationError(
#                 "The push endpoint is not a supported browser push service."
#             )
#         return endpoint
