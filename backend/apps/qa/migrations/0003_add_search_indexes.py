# Generated migration for search optimization

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('qa', '0001_initial'),
    ]

    operations = [
        migrations.AlterModelOptions(
            name='question',
            options={
                'ordering': ['-created_at'],
                'verbose_name': '问题',
                'verbose_name_plural': '问题',
            },
        ),
        migrations.AddIndex(
            model_name='question',
            index=models.Index(fields=['title'], name='qa_title_idx'),
        ),
        migrations.AddIndex(
            model_name='question',
            index=models.Index(fields=['status', 'created_at'], name='qa_status_created_idx'),
        ),
        migrations.AddIndex(
            model_name='question',
            index=models.Index(fields=['answer_count'], name='qa_answer_count_idx'),
        ),
    ]
