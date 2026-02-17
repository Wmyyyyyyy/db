from django.core.management.base import BaseCommand
from apps.blogs.models import BlogPost
from django.db import connection


class Command(BaseCommand):
    help = 'Check actual blog published_at values in database'

    def handle(self, *args, **options):
        # Use raw SQL to check actual values
        with connection.cursor() as cursor:
            # Get blogs with published_at NULL
            cursor.execute('''
                SELECT id, title, published_at, created_at 
                FROM blog_posts 
                WHERE status = 'published' AND published_at IS NULL
                LIMIT 10
            ''')
            null_rows = cursor.fetchall()
            
            self.stdout.write('Blogs with published_at IS NULL:')
            self.stdout.write(f'Count: {len(null_rows)}')
            for row in null_rows:
                self.stdout.write(f'  ID: {row[0]}, Title: {row[1]}')
            
            # Get blogs ordered by published_at DESC
            cursor.execute('''
                SELECT id, title, published_at, created_at 
                FROM blog_posts 
                WHERE status = 'published'
                ORDER BY published_at DESC
                LIMIT 10
            ''')
            ordered_rows = cursor.fetchall()
            
            self.stdout.write('\nBlogs ordered by published_at DESC:')
            self.stdout.write('-' * 120)
            
            for i, row in enumerate(ordered_rows, 1):
                id, title, published_at, created_at = row
                pub_str = str(published_at) if published_at else 'NULL'
                
                self.stdout.write(
                    f'{i:3d}. ID: {id:4d} '
                    f'Title: {title[:40]:<40} '
                    f'Published: {pub_str} '
                    f'Created: {created_at}'
                )
            
            # Check specific blog IDs 16, 18, 405
            cursor.execute('''
                SELECT id, title, published_at, created_at 
                FROM blog_posts 
                WHERE id IN (16, 18, 405)
            ''')
            specific_rows = cursor.fetchall()
            
            self.stdout.write('\nSpecific blogs:')
            self.stdout.write('-' * 120)
            
            for row in specific_rows:
                id, title, published_at, created_at = row
                pub_str = str(published_at) if published_at else 'NULL'
                
                self.stdout.write(
                    f'ID: {id:4d} '
                    f'Title: {title[:40]:<40} '
                    f'Published: {pub_str} '
                    f'Created: {created_at}'
                )
