from django.apps import AppConfig


class ColumnsConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.columns'
    verbose_name = '专栏管理'
    
    def ready(self):
        """应用准备就绪时导入信号"""
        import apps.columns.signals
