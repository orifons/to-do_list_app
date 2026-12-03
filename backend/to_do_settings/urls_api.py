from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import token_verify
from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularSwaggerView,
    SpectacularRedocView,
)

from apps.main.api.endpoints import (
    CookieTokenRefreshView,
    SignInView,
    SignOutView,
    WhoIAmViewSet,
    UserCreateViewSet,
    UserUpdateViewSet,
    csrf_token_view,
)
from apps.task.api.endpoints import (
    MarkNotificationReadView,
    NotificationListView,
    NotificationSocketTicketView,
    TaskItemViewSet,
)
# Web Push is disabled.
# from apps.task.api.endpoints import PushConfigurationView, PushSubscriptionView

router = DefaultRouter()
# Register the user-related viewsets with the router
router.register(r"accounts/me", WhoIAmViewSet, basename="user-me")
router.register(r"accounts/user/create", UserCreateViewSet, basename="user-create")
router.register(r"accounts/user/update", UserUpdateViewSet, basename="user-update")

# Register the TaskItemViewSet with the router
router.register(r"tasks", TaskItemViewSet, basename="taskitem")

urlpatterns = [
    path("", include(router.urls)),
    path("notifications/", NotificationListView.as_view(), name="notifications"),
    path(
        "notifications/socket-ticket/",
        NotificationSocketTicketView.as_view(),
        name="notification-socket-ticket",
    ),
    # Web Push is disabled.
    # path(
    #     "notifications/push-config/",
    #     PushConfigurationView.as_view(),
    #     name="notification-push-config",
    # ),
    # path(
    #     "notifications/push-subscriptions/",
    #     PushSubscriptionView.as_view(),
    #     name="notification-push-subscriptions",
    # ),
    path(
        "notifications/<int:pk>/read/",
        MarkNotificationReadView.as_view(),
        name="notification-read",
    ),
    path("accounts/token/", SignInView.as_view(), name="user-signin"),
    path("accounts/csrf/", csrf_token_view, name="csrf_token"),
    path(
        "accounts/token/refresh/",
        CookieTokenRefreshView.as_view(),
        name="token_refresh",
    ),
    path("accounts/token/logout/", SignOutView.as_view(), name="token_logout"),
    path("accounts/token/verify/", token_verify, name="token_verify"),
    # URLs for documentation (Swagger and ReDoc)
    path(
        "schema/", SpectacularAPIView.as_view(), name="schema"
    ),  # Genera el esquema YAML/JSON
    path(
        "docs/",
        SpectacularSwaggerView.as_view(url_name="schema"),
        name="swagger-ui",
    ),  # Interfaz Swagger UI
    path(
        "redoc/", SpectacularRedocView.as_view(url_name="schema"), name="redoc"
    ),  # Interfaz ReDoc
]
