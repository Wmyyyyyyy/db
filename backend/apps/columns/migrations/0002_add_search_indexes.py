# Generated migration for search optimization

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('columns', '0001_initial'),
    ]

    operations = [
        migrations.AlterModelOptions(
            name='column',
            options={
                'ordering': ['-created_at'],
                'verbose_name': '专栏',
                'verbose_name_plural': '专栏',
                'indexes': [
                    models.Index(fields=['name'], name='columns_name_idx'),
                    models.Index(fields=['status', 'created_at'], name='columns_status_created_idx'),
                    models.Index(fields=['subscriber_count'], name='columns_subscriber_count_idx'),
                ],
            },
        ),
    ]
