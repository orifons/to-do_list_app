from .cache import CACHES
from .cors_headers import CORS_ALLOW_ALL_ORIGINS, CORS_ALLOWED_ORIGINS
from .development import (
    CSRF_COOKIE_SECURE,
    SECURE_HSTS_INCLUDE_SUBDOMAINS,
    SECURE_HSTS_PRELOAD,
    SECURE_HSTS_SECONDS,
    SECURE_PROXY_SSL_HEADER,
    SECURE_SSL_REDIRECT,
    SESSION_COOKIE_SECURE,
)
from .drf_spectacular import SPECTACULAR_SETTINGS
from .rest_framework import REST_FRAMEWORK
from .simple_jwt import SIMPLE_JWT
