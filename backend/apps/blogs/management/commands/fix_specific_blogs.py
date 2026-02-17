from django.core.management.base import BaseCommand
from apps.blogs.models import BlogPost


class Command(BaseCommand):
    help = 'Fix specific blog published_at values'

    def handle(self, *args, **options):
        # Fix specific blog IDs that have null published_at
        blog_ids = [16, 18]
        
        for blog_id in blog_ids:
            try:
                blog = BlogPost.objects.get(id=blog_id)
                if blog.published_at is None:
                    blog.published_at = blog.created_at
                    blog.save(update_fields=['published_at'])
                    self.stdout.write(
                        f'Fixed blog {blog_id}: set published_at to {blog.created_at}'
                    )
                else:
                    self.stdout.write(
                        f'Blog {blog_id} already has published_at: {blog.published_at}'
                    )
            except BlogPost.DoesNotExist:
                self.stdout.write(f'Blog {blog_id} not found')
        
        # Check the result
        self.stdout.write('\nChecking fix results:')
        
        blogs = BlogPost.objects.filter(id__in=blog_ids + [405])
        for blog in blogs:
            self.stdout.write(
                f'ID: {blog.id} '
                f'Title: {blog.title[:40]} '
                f'Published: {blog.published_at} '
                f'Created: {blog.created_at}'
            )
