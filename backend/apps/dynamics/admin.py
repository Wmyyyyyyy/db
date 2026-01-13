from django.contrib import admin
from .models import Dynamic, DynamicComment, DynamicLike


@admin.register(Dynamic)
class DynamicAdmin(admin.ModelAdmin):
    list_display = ['id', 'user', 'type', 'visibility', 'like_count', 'comment_count', 'created_at']
    list_filter = ['type', 'visibility', 'created_at']
    search_fields = ['user__username', 'content']
    readonly_fields = ['created_at', 'updated_at']
    date_hierarchy = 'created_at'


@admin.register(DynamicComment)
class DynamicCommentAdmin(admin.ModelAdmin):
    list_display = ['id', 'dynamic', 'user', 'content', 'created_at']
    list_filter = ['created_at']
    search_fields = ['user__username', 'content']
    readonly_fields = ['created_at']


@admin.register(DynamicLike)
class DynamicLikeAdmin(admin.ModelAdmin):
    list_display = ['id', 'dynamic', 'user', 'created_at']
    list_filter = ['created_at']
    search_fields = ['user__username']
    readonly_fields = ['created_at']
