from django.core.management.base import BaseCommand
from django.utils import timezone
from apps.blogs.models import BlogPost


class Command(BaseCommand):
    help = 'Fill published_at field for published blog posts'

    def add_arguments(self, parser):
        parser.add_argument(
            '--dry-run',
            action='store_true',
            help='Show what would be updated without actually updating',
        )

    def handle(self, *args, **options):
        dry_run = options['dry_run']
        
        blogs_without_published_at = BlogPost.objects.filter(
            status='published',
            published_at__isnull=True
        )
        
        count = blogs_without_published_at.count()
        
        if count == 0:
            self.stdout.write(
                self.style.SUCCESS('All published blogs already have published_at set.')
            )
            return
        
        self.stdout.write(f'Found {count} published blogs without published_at')
        
        if dry_run:
            self.stdout.write('Dry run mode - showing what would be updated:')
            for blog in blogs_without_published_at:
                self.stdout.write(
                    f'  - Blog ID {blog.id}: "{blog.title}" - would set published_at to {blog.created_at}'
                )
            return
        
        updated = 0
        for blog in blogs_without_published_at:
            blog.published_at = blog.created_at
            blog.save(update_fields=['published_at'])
            updated += 1
            self.stdout.write(
                f'Updated blog ID {blog.id}: "{blog.title}" - published_at set to {blog.created_at}'
            )
        
        self.stdout.write(
            self.style.SUCCESS(f'Successfully updated {updated} blogs.')
        )
