from django.urls import path
from . import views

# 用户举报接口（不需要管理员权限）
user_urlpatterns = [
    path('reports/', views.submit_report, name='submit_report'),
    path('reports/my-reports/', views.my_reports, name='my_reports'),
    path('reports/check/', views.check_report, name='check_report'),
    path('feedback/', views.submit_feedback, name='submit_feedback'),
]

# 管理员接口
urlpatterns = [
    # 管理员认证
    path('auth/login/', views.admin_login, name='admin_login'),
    
    # 密码策略（公开接口，供前端注册页面使用）
    path('password-policy/', views.get_password_policy, name='get_password_policy'),
    
    # 管理员接口示例
    path('dashboard/', views.admin_dashboard, name='admin_dashboard'),
    
    # 用户管理
    path('users/', views.admin_user_list, name='admin_user_list'),
    path('users/<int:user_id>/', views.admin_user_detail, name='admin_user_detail'),
    path('users/<int:user_id>/update/', views.admin_update_user, name='admin_update_user'),
    path('users/<int:user_id>/disable/', views.admin_disable_user, name='admin_disable_user'),
    path('users/<int:user_id>/enable/', views.admin_enable_user, name='admin_enable_user'),
    path('users/<int:user_id>/delete/', views.admin_delete_user, name='admin_delete_user'),
    path('users/<int:user_id>/reset-password/', views.admin_reset_password, name='admin_reset_password'),
    
    # 内容管理 - 博客
    path('blogs/', views.admin_blog_list, name='admin_blog_list'),
    path('blogs/<int:blog_id>/', views.admin_delete_blog, name='admin_delete_blog'),
    path('blogs/<int:blog_id>/restore/', views.admin_restore_blog, name='admin_restore_blog'),
    
    # 内容管理 - 评论
    path('comments/', views.admin_comment_list, name='admin_comment_list'),
    path('comments/<int:comment_id>/', views.admin_delete_comment, name='admin_delete_comment'),
    
    # 内容管理 - 专栏
    path('columns/', views.admin_column_list, name='admin_column_list'),
    path('columns/<int:column_id>/recommend/', views.admin_recommend_column, name='admin_recommend_column'),
    path('columns/<int:column_id>/unrecommend/', views.admin_unrecommend_column, name='admin_unrecommend_column'),
    
    # 统计功能
    path('statistics/overview/', views.admin_statistics_overview, name='admin_statistics_overview'),
    path('statistics/user-growth/', views.admin_statistics_user_growth, name='admin_statistics_user_growth'),
    path('statistics/content-growth/', views.admin_statistics_content_growth, name='admin_statistics_content_growth'),
    path('statistics/active-users/', views.admin_statistics_active_users, name='admin_statistics_active_users'),
    path('statistics/hot-content/', views.admin_statistics_hot_content, name='admin_statistics_hot_content'),
    
    # 标签管理
    path('tags/', views.admin_tag_list_create, name='admin_tag_list_create'),
    path('tags/<int:tag_id>/', views.admin_tag_detail_update_delete, name='admin_tag_detail_update_delete'),
    path('tags/<int:source_tag_id>/merge/', views.admin_merge_tag, name='admin_merge_tag'),
    
    # 系统配置管理
    path('configs/', views.admin_system_configs, name='admin_system_configs'),
    
    # 操作日志管理
    path('logs/', views.admin_operation_logs, name='admin_operation_logs'),
    path('logs/statistics/', views.admin_operation_log_statistics, name='admin_operation_log_statistics'),
    
    # 公告管理
    path('announcements/', views.admin_announcements, name='admin_announcements'),
    path('announcements/<int:announcement_id>/', views.admin_announcement_detail, name='admin_announcement_detail'),
    path('announcements/<int:announcement_id>/publish/', views.admin_announcement_publish, name='admin_announcement_publish'),
    
    # 举报管理
    path('reports/', views.admin_report_list, name='admin_report_list'),
    path('reports/<int:report_id>/', views.admin_report_detail, name='admin_report_detail'),
    path('reports/<int:report_id>/handle/', views.admin_handle_report, name='admin_handle_report'),
    path('reports/stats/', views.admin_report_stats, name='admin_report_stats'),
    
    # 反馈建议管理
    path('feedbacks/', views.admin_feedback_list, name='admin_feedback_list'),
    path('feedbacks/<int:feedback_id>/', views.admin_feedback_detail, name='admin_feedback_detail'),
    path('feedbacks/<int:feedback_id>/handle/', views.admin_handle_feedback, name='admin_handle_feedback'),
    
    # 敏感词管理
    path('sensitive-words/stats/', views.admin_sensitive_word_stats, name='admin_sensitive_word_stats'),
    path('sensitive-words/test/', views.admin_sensitive_word_test, name='admin_sensitive_word_test'),
    path('sensitive-words/reload/', views.admin_sensitive_word_reload, name='admin_sensitive_word_reload'),
    path('sensitive-words/batch-import/', views.admin_sensitive_word_batch_import, name='admin_sensitive_word_batch_import'),
    path('sensitive-words/whitelist/', views.admin_sensitive_word_whitelist_list, name='admin_sensitive_word_whitelist_list'),
    path('sensitive-words/whitelist/<int:whitelist_id>/', views.admin_sensitive_word_whitelist_delete, name='admin_sensitive_word_whitelist_delete'),
    path('sensitive-words/', views.admin_sensitive_word_list, name='admin_sensitive_word_list'),
    path('sensitive-words/<int:word_id>/', views.admin_sensitive_word_detail, name='admin_sensitive_word_detail'),
    
    # 敏感词分类管理
    path('sensitive-word-categories/', views.admin_sensitive_word_category_list, name='admin_sensitive_word_category_list'),
    path('sensitive-word-categories/<int:category_id>/', views.admin_sensitive_word_category_detail, name='admin_sensitive_word_category_detail'),
    
    # 文本审查日志
    path('moderation-logs/', views.admin_moderation_log_list, name='admin_moderation_log_list'),

    # 审核队列管理
    path('moderation/pending/', views.admin_pending_review_list, name='admin_pending_review_list'),
    path('moderation/action/', views.admin_moderation_action, name='admin_moderation_action'),

    # 审核配置管理
    path('moderation-config/', views.admin_moderation_config, name='admin_moderation_config'),
    
    # 备份管理
    path('backups/', views.admin_backup_list, name='admin_backup_list'),
    path('backups/create/', views.admin_create_backup, name='admin_create_backup'),
    path('backups/stats/', views.admin_backup_stats, name='admin_backup_stats'),
    path('backups/celery-status/', views.admin_celery_status, name='admin_celery_status'),
    path('backups/<int:backup_id>/', views.admin_backup_detail, name='admin_backup_detail'),
    path('backups/<int:backup_id>/download/', views.admin_backup_download, name='admin_backup_download'),
    path('backups/<int:backup_id>/delete/', views.admin_backup_delete, name='admin_backup_delete'),

    # 敏感词申诉管理（管理员）
    path('appeals/', views.admin_get_appeals, name='admin_get_appeals'),
    path('appeals/pending/', views.admin_get_pending_appeals, name='admin_get_pending_appeals'),
    path('appeals/stats/', views.admin_appeal_stats, name='admin_appeal_stats'),
    path('appeals/<int:appeal_id>/review/', views.admin_review_appeal, name='admin_review_appeal'),
    path('appeals/batch-review/', views.admin_batch_review_appeals, name='admin_batch_review_appeals'),

    # 内容替换日志管理（管理员）
    path('content-replacements/', views.admin_get_replacement_logs, name='admin_get_replacement_logs'),
    path('content-replacements/stats/', views.admin_replacement_stats, name='admin_replacement_stats'),

    # 敏感词统计（管理员）
    path('sensitive-words/statistics/', views.admin_sensitive_word_statistics, name='admin_sensitive_word_statistics'),
    path('sensitive-words/statistics/trends/', views.admin_sensitive_word_trends, name='admin_sensitive_word_trends'),
    path('sensitive-words/false-positives/', views.admin_false_positives_analysis, name='admin_false_positives_analysis'),
    path('sensitive-words/update-weights/', views.admin_update_sensitive_word_weights, name='admin_update_sensitive_word_weights'),
]

# 用户端申诉接口（需要登录但不需要管理员权限）
user_urlpatterns += [
    path('appeals/', views.create_sensitive_word_appeal, name='create_sensitive_word_appeal'),
    path('appeals/my-appeals/', views.get_my_appeals, name='get_my_appeals'),
    path('appeals/<int:appeal_id>/', views.get_appeal_detail, name='get_appeal_detail'),
    path('appeals/<int:appeal_id>/withdraw/', views.withdraw_appeal, name='withdraw_appeal'),

    # 内容替换日志（用户）
    path('content-replacements/my-logs/', views.get_my_replacement_logs, name='get_my_replacement_logs'),
    path('content-replacements/<int:log_id>/', views.get_replacement_log_detail, name='get_replacement_log_detail'),
    path('content-replacements/<int:log_id>/feedback/', views.submit_replacement_feedback, name='submit_replacement_feedback'),

    # 敏感词趋势（用户）
    path('sensitive-words/statistics/trends/', views.get_sensitive_word_trends, name='get_sensitive_word_trends'),
]
