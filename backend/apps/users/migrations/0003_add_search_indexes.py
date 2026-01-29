# Generated migration for search optimization

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('users', '0002_auto_20260120_1026'),
    ]

    operations = [
        migrations.AlterModelOptions(
            name='user',
            options={
                'ordering': ['-created_at'],
                'verbose_name': '用户',
                'verbose_name_plural': '用户',
            },
        ),
        migrations.AddIndex(
            model_name='user',
            index=models.Index(fields=['username'], name='users_username_idx'),
        ),
        migrations.AddIndex(
            model_name='user',
            index=models.Index(fields=['status', 'created_at'], name='users_status_created_idx'),
        ),
        migrations.AddIndex(
            model_name='user',
            index=models.Index(fields=['follower_count'], name='users_follower_count_idx'),
        ),
    ]
