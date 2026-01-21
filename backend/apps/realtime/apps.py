"""
Realtime application configuration.
"""

from django.apps import AppConfig


class RealtimeConfig(AppConfig):
    """Realtime application configuration"""
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.realtime'
    verbose_name = 'Realtime'
