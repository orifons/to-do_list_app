import os

REDIS_URL = os.getenv("REDIS_URL", "redis://:tu_contraseña_segura@localhost:6379/1")

CHANNEL_LAYERS = {
    "default": {
        "BACKEND": "channels_redis.core.RedisChannelLayer",
        "CONFIG": {
            "hosts": [
                {
                    "address": REDIS_URL,
                    # Longer than channels_redis's 5s blocking receive.
                    "socket_timeout": 10,
                    "socket_connect_timeout": 5,
                }
            ]
        },
    }
}

WEBSOCKET_ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "WEBSOCKET_ALLOWED_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    ).split(",")
    if origin.strip()
]
