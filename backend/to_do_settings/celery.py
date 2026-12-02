import os

from celery import Celery

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "to_do_settings.settings")

app = Celery("to_do_settings")
app.config_from_object("django.conf:settings", namespace="CELERY")
app.autodiscover_tasks()
