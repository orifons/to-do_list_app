"""
ASGI config for the to_do_settings project.
"""

import os

from channels.routing import ProtocolTypeRouter, URLRouter
from channels.security.websocket import OriginValidator
from django.conf import settings
from django.contrib.staticfiles.handlers import ASGIStaticFilesHandler
from django.core.asgi import get_asgi_application

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "to_do_settings.settings")

django_asgi_app = get_asgi_application()

from apps.task.middleware import NotificationTicketAuthMiddleware
from apps.task.routing import websocket_urlpatterns

application = ProtocolTypeRouter(
    {
        "http": django_asgi_app,
        "websocket": OriginValidator(
            NotificationTicketAuthMiddleware(URLRouter(websocket_urlpatterns)),
            settings.WEBSOCKET_ALLOWED_ORIGINS,
        ),
    }
)

if settings.DEBUG:
    application = ASGIStaticFilesHandler(application)
