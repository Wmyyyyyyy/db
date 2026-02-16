# Generated migration for sensitive word models

from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion
import django.utils.timezone


class Migration(migrations.Migration):

    initial = False

    dependencies = [
        ('admin_panel', '0002_auto_20260206_0211'),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name='SensitiveWordCategory',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('name', models.CharField(max_length=50, unique=True, verbose_name='分类名称')),
                ('code', models.CharField(max_length=30, unique=True, verbose_name='分类代码')),
                ('type', models.CharField(choices=[('politics', '政治敏感'), ('pornography', '色情低俗'), ('violence', '暴力恐怖'), ('gambling', '赌博诈骗'), ('drugs', '毒品相关'), ('advertising', '广告营销'), ('insult', '侮辱谩骂'), ('privacy', '隐私信息'), ('other', '其他类型')], default='other', max_length=20, verbose_name='分类类型')),
                ('description', models.TextField(blank=True, null=True, verbose_name='分类描述')),
                ('priority', models.IntegerField(default=0, verbose_name='优先级（数字越大优先级越高）')),
                ('is_active', models.BooleanField(db_index=True, default=True, verbose_name='是否启用')),
                ('created_at', models.DateTimeField(default=django.utils.timezone.now, verbose_name='创建时间')),
                ('updated_at', models.DateTimeField(auto_now=True, verbose_name='更新时间')),
            ],
            options={
                'verbose_name': '敏感词分类',
                'verbose_name_plural': '敏感词分类',
                'db_table': 'sensitive_word_categories',
                'ordering': ['-priority', 'name'],
            },
        ),
        migrations.CreateModel(
            name='SensitiveWord',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('word', models.CharField(db_index=True, max_length=100, unique=True, verbose_name='敏感词')),
                ('level', models.CharField(choices=[('low', '低风险'), ('medium', '中风险'), ('high', '高风险'), ('critical', '严重')], default='medium', max_length=20, verbose_name='风险等级')),
                ('status', models.CharField(choices=[('active', '启用'), ('inactive', '禁用')], db_index=True, default='active', max_length=20, verbose_name='状态')),
                ('action', models.CharField(choices=[('block', '直接拦截'), ('replace', '替换处理'), ('review', '人工审核'), ('warn', '警告提示')], default='replace', max_length=20, verbose_name='处理方式')),
                ('replace_word', models.CharField(blank=True, max_length=100, null=True, verbose_name='替换词')),
                ('description', models.TextField(blank=True, null=True, verbose_name='备注说明')),
                ('source', models.CharField(blank=True, max_length=100, null=True, verbose_name='来源')),
                ('hit_count', models.IntegerField(default=0, verbose_name='命中次数')),
                ('last_hit_at', models.DateTimeField(blank=True, null=True, verbose_name='最后命中时间')),
                ('created_at', models.DateTimeField(db_index=True, default=django.utils.timezone.now, verbose_name='创建时间')),
                ('updated_at', models.DateTimeField(auto_now=True, verbose_name='更新时间')),
                ('category', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='words', to='admin_panel.sensitivewordcategory', verbose_name='所属分类')),
                ('created_by', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='created_sensitive_words', to=settings.AUTH_USER_MODEL, verbose_name='创建者')),
            ],
            options={
                'verbose_name': '敏感词',
                'verbose_name_plural': '敏感词',
                'db_table': 'sensitive_words',
                'ordering': ['-level', 'word'],
            },
        ),
        migrations.CreateModel(
            name='SensitiveWordWhitelist',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('word', models.CharField(db_index=True, max_length=100, unique=True, verbose_name='白名单词汇')),
                ('description', models.TextField(blank=True, null=True, verbose_name='说明')),
                ('created_at', models.DateTimeField(default=django.utils.timezone.now, verbose_name='创建时间')),
                ('created_by', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='created_whitelist_words', to=settings.AUTH_USER_MODEL, verbose_name='创建者')),
            ],
            options={
                'verbose_name': '敏感词白名单',
                'verbose_name_plural': '敏感词白名单',
                'db_table': 'sensitive_word_whitelist',
                'ordering': ['word'],
            },
        ),
        migrations.CreateModel(
            name='TextModerationLog',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('content_type', models.CharField(max_length=50, verbose_name='内容类型')),
                ('content_id', models.BigIntegerField(blank=True, null=True, verbose_name='内容ID')),
                ('content_preview', models.CharField(blank=True, max_length=200, null=True, verbose_name='内容预览')),
                ('ip_address', models.CharField(blank=True, max_length=50, null=True, verbose_name='IP地址')),
                ('result', models.CharField(choices=[('approved', '通过'), ('rejected', '拒绝'), ('reviewing', '待审核')], default='approved', max_length=20, verbose_name='审查结果')),
                ('risk_level', models.CharField(default='LOW', max_length=20, verbose_name='风险等级')),
                ('safety_score', models.IntegerField(default=100, verbose_name='安全评分')),
                ('detected_words', models.JSONField(blank=True, default=list, verbose_name='检测到的敏感词')),
                ('violations', models.JSONField(blank=True, default=list, verbose_name='违规项')),
                ('created_at', models.DateTimeField(db_index=True, default=django.utils.timezone.now, verbose_name='创建时间')),
                ('user', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='moderation_logs', to=settings.AUTH_USER_MODEL, verbose_name='用户')),
            ],
            options={
                'verbose_name': '文本审查日志',
                'verbose_name_plural': '文本审查日志',
                'db_table': 'text_moderation_logs',
                'ordering': ['-created_at'],
            },
        ),
        migrations.AddIndex(
            model_name='sensitiveword',
            index=models.Index(fields=['status', 'word'], name='sensitive_word_status_idx'),
        ),
        migrations.AddIndex(
            model_name='sensitiveword',
            index=models.Index(fields=['category', 'status'], name='sensitive_word_cat_status_idx'),
        ),
        migrations.AddIndex(
            model_name='sensitiveword',
            index=models.Index(fields=['level', 'status'], name='sensitive_word_level_status_idx'),
        ),
        migrations.AddIndex(
            model_name='textmoderationlog',
            index=models.Index(fields=['user', 'created_at'], name='moderation_log_user_idx'),
        ),
        migrations.AddIndex(
            model_name='textmoderationlog',
            index=models.Index(fields=['result', 'created_at'], name='moderation_log_result_idx'),
        ),
        migrations.AddIndex(
            model_name='textmoderationlog',
            index=models.Index(fields=['risk_level', 'created_at'], name='moderation_log_risk_idx'),
        ),
    ]
