from django.core.management.base import BaseCommand
from apps.blogs.models import BlogPost


class Command(BaseCommand):
    help = 'Check blog sorting order'

    def handle(self, *args, **options):
        # Count total published blogs
        total = BlogPost.objects.filter(status='published').count()
        self.stdout.write(f'Total published blogs: {total}')
        
        # Check if any blogs have None values
        blogs_with_none = BlogPost.objects.filter(
            status='published',
            published_at__isnull=True
        ).count()
        self.stdout.write(f'Published blogs with null published_at: {blogs_with_none}')
        
        # Get some blogs with their data
        blogs = BlogPost.objects.filter(
            status='published'
        ).order_by('-published_at')[:10]
        
        self.stdout.write('\nSample blogs:')
        self.stdout.write('-' * 80)
        
        for blog in blogs:
            self.stdout.write(
                f'ID: {blog.id}, Title: {blog.title!r}, '
                f'Published: {blog.published_at}, '
                f'Created: {blog.created_at}'
            )
