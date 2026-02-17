from django.core.management.base import BaseCommand
from apps.blogs.models import BlogPost
from django.db.models import functions


class Command(BaseCommand):
    help = 'Fix blog sorting by ensuring all published_at fields are set'

    def handle(self, *args, **options):
        # Get blogs with null published_at
        blogs_with_null = BlogPost.objects.filter(
            status='published',
            published_at__isnull=True
        )
        
        count = blogs_with_null.count()
        self.stdout.write(f'Found {count} blogs with null published_at')
        
        if count == 0:
            self.stdout.write('All blogs already have published_at set.')
            return
        
        # Update them
        updated = 0
        for blog in blogs_with_null:
            blog.published_at = blog.created_at
            blog.save(update_fields=['published_at'])
            updated += 1
            if updated % 50 == 0:
                self.stdout.write(f'Updated {updated} blogs...')
        
        self.stdout.write(f'Successfully updated {updated} blogs.')
