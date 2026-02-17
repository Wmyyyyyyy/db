from django.core.management.base import BaseCommand
from apps.blogs.models import BlogPost


class Command(BaseCommand):
    help = 'Check blogs with both published_at and created_at null'

    def handle(self, *args, **options):
        # Check blogs where both published_at and created_at are null
        blogs = BlogPost.objects.filter(
            status='published'
        ).filter(
            published_at__isnull=True,
            created_at__isnull=True
        )
        
        self.stdout.write(f'Blogs with both published_at and created_at null: {blogs.count()}')
        
        # Check specific blogs 16, 18, 405
        specific_blogs = BlogPost.objects.filter(id__in=[16, 18, 405])
        
        self.stdout.write('\nSpecific blogs details:')
        self.stdout.write('-' * 120)
        
        for blog in specific_blogs:
            self.stdout.write(
                f'ID: {blog.id} '
                f'Title: {blog.title[:40]} '
                f'Published: {blog.published_at} '
                f'Created: {blog.created_at} '
                f'Status: {blog.status}'
            )
