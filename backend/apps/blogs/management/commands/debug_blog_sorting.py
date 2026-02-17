from django.core.management.base import BaseCommand
from apps.blogs.models import BlogPost


class Command(BaseCommand):
    help = 'Check blog sorting order with detailed debugging'

    def handle(self, *args, **options):
        # Get blogs with published_at None
        blogs_none = BlogPost.objects.filter(
            status='published',
            published_at__isnull=True
        )
        
        self.stdout.write(f'Blogs with published_at None: {blogs_none.count()}')
        
        # Get blogs ordered by published_at descending
        blogs_ordered = BlogPost.objects.filter(
            status='published'
        ).order_by('-published_at')[:20]
        
        self.stdout.write('\nBlogs ordered by -published_at:')
        self.stdout.write('-' * 120)
        
        for i, blog in enumerate(blogs_ordered, 1):
            pub_date = blog.published_at
            pub_str = pub_date.strftime('%Y-%m-%d %H:%M:%S') if pub_date else 'None'
            
            self.stdout.write(
                f'{i:3d}. ID: {blog.id:4d} '
                f'Title: {blog.title[:40]:<40} '
                f'Published: {pub_str} '
                f'Created: {blog.created_at.strftime("%Y-%m-%d %H:%M:%S")}'
            )
        
        # Check specific blog ID 405
        try:
            blog_405 = BlogPost.objects.get(id=405)
            self.stdout.write(f'\nBlog 405 details:')
            self.stdout.write(f'  ID: {blog_405.id}')
            self.stdout.write(f'  Title: {blog_405.title}')
            self.stdout.write(f'  Published: {blog_405.published_at}')
            self.stdout.write(f'  Created: {blog_405.created_at}')
            self.stdout.write(f'  Status: {blog_405.status}')
        except BlogPost.DoesNotExist:
            self.stdout.write('\nBlog 405 not found')
