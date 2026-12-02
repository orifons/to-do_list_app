from urllib.parse import parse_qs

from channels.db import database_sync_to_async
from django.contrib.auth.models import AnonymousUser

from apps.task.api.endpoints.notifications import (
    consume_notification_socket_ticket,
)


class NotificationTicketAuthMiddleware:
    def __init__(self, inner):
        self.inner = inner

    async def __call__(self, scope, receive, send):
        query_string = scope.get("query_string", b"").decode("utf-8")
        ticket = parse_qs(query_string).get("ticket", [""])[0]
        user = await database_sync_to_async(
            consume_notification_socket_ticket
        )(ticket)
        authenticated_scope = {**scope, "user": user or AnonymousUser()}
        await self.inner(authenticated_scope, receive, send)
