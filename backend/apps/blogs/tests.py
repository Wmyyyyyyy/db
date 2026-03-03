"""
Unit tests for BlogPost model.
Tests model creation, field validation, and foreign key relationships.
"""
import pytest
from django.db import IntegrityError
from django.utils import timezone
from apps.users.models import User
from apps.columns.models import Column
from apps.blogs.models import BlogPost


@pytest.mark.django_db
class TestBlogPostModel:
    """Test cases for BlogPost model."""
    
    @pytest.fixture
    def author(self):
        """Create a test author."""
        return User.objects.create(
            username='author',
            email='author@example.com',
            password_hash='hash'
        )
    
    @pytest.fixture
    def column(self, author):
        """Create a test column."""
        return Column.objects.create(
            author=author,
            name='Test Column',
            description='Test column description'
        )
    
    def test_create_blog_post_with_required_fields(self, author):
        """Test creating a blog post with required fields."""
        blog = BlogPost.objects.create(
            author=author,
            title='Test Blog Post',
            content_markdown='# Test Content',
            content_html='<h1>Test Content</h1>'
        )
        
        assert blog.id is not None
        assert blog.author == author
        assert blog.title == 'Test Blog Post'
        assert blog.content_markdown == '# Test Content'
        assert blog.content_html == '<h1>Test Content</h1>'
        assert blog.status == 'draft'  # Default
        assert blog.view_count == 0  # Default
        assert blog.comment_count == 0  # Default
        assert blog.collection_count == 0  # Default
        assert blog.published_at is None
        assert blog.created_at is not None
    
    def test_create_blog_post_with_column(self, author, column):
        """Test creating a blog post with a column."""
        blog = BlogPost.objects.create(
            author=author,
            column=column,
            title='Test Blog Post',
            content_markdown='# Test Content',
            content_html='<h1>Test Content</h1>'
        )
        
        assert blog.column == column
        assert blog.column.name == 'Test Column'
    
    def test_blog_post_default_status(self, author):
        """Test that default status is 'draft'."""
        blog = BlogPost.objects.create(
            author=author,
            title='Test Blog',
            content_markdown='Content',
            content_html='<p>Content</p>'
        )
        
        assert blog.status == 'draft'
    
    def test_blog_post_default_counters(self, author):
        """Test that default counters are 0."""
        blog = BlogPost.objects.create(
            author=author,
            title='Test Blog',
            content_markdown='Content',
            content_html='<p>Content</p>'
        )
        
        assert blog.view_count == 0
        assert blog.comment_count == 0
        assert blog.collection_count == 0
    
    def test_blog_post_foreign_key_author(self, author):
        """Test foreign key relationship with User."""
        blog = BlogPost.objects.create(
            author=author,
            title='Test Blog',
            content_markdown='Content',
            content_html='<p>Content</p>'
        )
        
        assert blog.author == author
        assert blog.author.username == 'author'
        
        # Test reverse relationship
        assert blog in author.blog_posts.all()
    
    def test_blog_post_foreign_key_column_nullable(self, author):
        """Test that column foreign key is nullable."""
        blog = BlogPost.objects.create(
            author=author,
            title='Test Blog',
            content_markdown='Content',
            content_html='<p>Content</p>',
            column=None
        )
        
        assert blog.column is None
    
    def test_blog_post_cascade_delete_author(self, author):
        """Test that deleting author cascades to blog posts."""
        blog = BlogPost.objects.create(
            author=author,
            title='Test Blog',
            content_markdown='Content',
            content_html='<p>Content</p>'
        )
        blog_id = blog.id
        
        # Delete the author
        author.delete()
        
        # Blog post should be deleted
        assert not BlogPost.objects.filter(id=blog_id).exists()
    
    def test_blog_post_set_null_on_column_delete(self, author, column):
        """Test that deleting column sets blog post column to NULL."""
        blog = BlogPost.objects.create(
            author=author,
            column=column,
            title='Test Blog',
            content_markdown='Content',
            content_html='<p>Content</p>'
        )
        
        # Delete the column
        column.delete()
        
        # Refresh blog from database
        blog.refresh_from_db()
        
        # Column should be NULL
        assert blog.column is None
    
    def test_blog_post_status_choices(self, author):
        """Test valid status choices."""
        draft = BlogPost.objects.create(
            author=author,
            title='Draft',
            content_markdown='Content',
            content_html='<p>Content</p>',
            status='draft'
        )
        assert draft.status == 'draft'
        
        published = BlogPost.objects.create(
            author=author,
            title='Published',
            content_markdown='Content',
            content_html='<p>Content</p>',
            status='published'
        )
        assert published.status == 'published'
        
        deleted = BlogPost.objects.create(
            author=author,
            title='Deleted',
            content_markdown='Content',
            content_html='<p>Content</p>',
            status='deleted'
        )
        assert deleted.status == 'deleted'
    
    def test_blog_post_str_representation(self, author):
        """Test the string representation of BlogPost."""
        blog = BlogPost.objects.create(
            author=author,
            title='My Test Blog',
            content_markdown='Content',
            content_html='<p>Content</p>'
        )
        
        assert str(blog) == 'My Test Blog'
    
    def test_blog_post_ordering(self, author):
        """Test that blog posts are ordered by published_at and created_at descending."""
        blog1 = BlogPost.objects.create(
            author=author,
            title='Blog 1',
            content_markdown='Content',
            content_html='<p>Content</p>',
            status='published',
            published_at=timezone.now()
        )
        
        blog2 = BlogPost.objects.create(
            author=author,
            title='Blog 2',
            content_markdown='Content',
            content_html='<p>Content</p>',
            status='published',
            published_at=timezone.now()
        )
        
        blogs = list(BlogPost.objects.all())
        assert blogs[0].id == blog2.id  # Most recent first
        assert blogs[1].id == blog1.id
    
    def test_blog_post_updated_at_auto_update(self, author):
        """Test that updated_at is automatically updated on save."""
        import time
        
        blog = BlogPost.objects.create(
            author=author,
            title='Test Blog',
            content_markdown='Content',
            content_html='<p>Content</p>'
        )
        original_updated_at = blog.updated_at
        
        # Small delay to ensure time difference
        time.sleep(0.01)
        
        # Update the blog
        blog.title = 'Updated Title'
        blog.save()
        
        assert blog.updated_at >= original_updated_at



# ============================================================================
# API Tests
# ============================================================================

from rest_framework.test import APIClient
from apps.users.jwt_utils import JWTUtils
from apps.users.password_utils import PasswordUtils
from apps.common.models import Tag, BlogPostTag
from apps.dynamics.models import Dynamic


@pytest.fixture
def api_client():
    """API客户端"""
    return APIClient()


@pytest.fixture
def test_user(db):
    """创建测试用户"""
    user = User.objects.create(
        username='testuser',
        email='test@example.com',
        password_hash=PasswordUtils.hash_password('testpass123'),
        nickname='Test User',
        role='user',
        status='active'
    )
    return user


@pytest.fixture
def another_user(db):
    """创建另一个测试用户"""
    user = User.objects.create(
        username='anotheruser',
        email='another@example.com',
        password_hash=PasswordUtils.hash_password('testpass123'),
        nickname='Another User',
        role='user',
        status='active'
    )
    return user


@pytest.fixture
def authenticated_client(api_client, test_user):
    """已认证的API客户端"""
    token = JWTUtils.generate_token(test_user.id, test_user.username, test_user.role)
    api_client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
    return api_client


@pytest.fixture
def draft_blog(test_user):
    """创建草稿博客"""
    return BlogPost.objects.create(
        author=test_user,
        title='Draft Blog',
        content_markdown='# Draft Content',
        content_html='<h1>Draft Content</h1>',
        summary='Draft summary',
        status='draft'
    )


@pytest.fixture
def published_blog(test_user):
    """创建已发布博客"""
    return BlogPost.objects.create(
        author=test_user,
        title='Published Blog',
        content_markdown='# Published Content',
        content_html='<h1>Published Content</h1>',
        summary='Published summary',
        status='published',
        published_at=timezone.now()
    )


@pytest.mark.django_db
class TestBlogCreationAPI:
    """测试博客创建API"""
    
    def test_create_blog_requires_authentication(self, api_client):
        """测试创建博客需要认证"""
        data = {
            'title': 'Test Blog',
            'content_markdown': '# Test Content'
        }
        response = api_client.post('/api/v1/blogs/', data)
        assert response.status_code == 401
    
    def test_create_blog_success(self, authenticated_client):
        """测试成功创建博客"""
        data = {
            'title': 'Test Blog',
            'content_markdown': '# Test Content\n\nThis is a test.',
            'summary': 'Test summary',
            'tags': ['python', 'django']
        }
        response = authenticated_client.post('/api/v1/blogs/', data, format='json')
        
        assert response.status_code == 201
        assert response.data['code'] == 201
        assert response.data['data']['title'] == 'Test Blog'
        assert response.data['data']['status'] == 'draft'
        assert '<h1>Test Content</h1>' in response.data['data']['content_html']
        
        # 验证标签创建
        assert Tag.objects.filter(name='python').exists()
        assert Tag.objects.filter(name='django').exists()
    
    def test_create_blog_without_title_fails(self, authenticated_client):
        """测试没有标题创建博客失败"""
        data = {
            'content_markdown': '# Test Content'
        }
        response = authenticated_client.post('/api/v1/blogs/', data, format='json')
        assert response.status_code == 400
    
    def test_create_blog_without_content_fails(self, authenticated_client):
        """测试没有内容创建博客失败"""
        data = {
            'title': 'Test Blog'
        }
        response = authenticated_client.post('/api/v1/blogs/', data, format='json')
        assert response.status_code == 400
    
    def test_create_blog_with_xss_content_sanitized(self, authenticated_client):
        """测试创建博客时XSS内容被清理"""
        data = {
            'title': 'Test Blog',
            'content_markdown': '<script>alert("XSS")</script>\n\n# Safe Content'
        }
        response = authenticated_client.post('/api/v1/blogs/', data, format='json')
        
        assert response.status_code == 201
        # 验证script标签被移除
        assert '<script>' not in response.data['data']['content_html']
        # 验证安全内容保留
        assert '<h1>Safe Content</h1>' in response.data['data']['content_html']


@pytest.mark.django_db
class TestBlogPublishAPI:
    """测试博客发布API"""
    
    def test_publish_blog_requires_authentication(self, api_client, draft_blog):
        """测试发布博客需要认证"""
        response = api_client.post(f'/api/v1/blogs/{draft_blog.id}/publish/')
        assert response.status_code == 401
    
    def test_publish_blog_success(self, authenticated_client, draft_blog):
        """测试成功发布博客"""
        response = authenticated_client.post(f'/api/v1/blogs/{draft_blog.id}/publish/')
        
        assert response.status_code == 200
        assert response.data['code'] == 200
        assert response.data['data']['status'] == 'published'
        assert response.data['data']['published_at'] is not None
        
        # 验证动态记录创建
        assert Dynamic.objects.filter(
            user=draft_blog.author,
            action_type='publish_blog',
            content_type='blog',
            content_id=draft_blog.id
        ).exists()
    
    def test_publish_blog_by_non_author_fails(self, api_client, draft_blog, another_user):
        """测试非作者发布博客失败"""
        token = JWTUtils.generate_token(another_user.id, another_user.username, another_user.role)
        api_client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
        
        response = api_client.post(f'/api/v1/blogs/{draft_blog.id}/publish/')
        assert response.status_code == 403
    
    def test_publish_already_published_blog_fails(self, authenticated_client, published_blog):
        """测试发布已发布的博客失败"""
        response = authenticated_client.post(f'/api/v1/blogs/{published_blog.id}/publish/')
        assert response.status_code == 400


@pytest.mark.django_db
class TestBlogListAPI:
    """测试博客列表API"""
    
    def test_list_blogs_returns_only_published(self, api_client, draft_blog, published_blog):
        """测试博客列表只返回已发布的博客"""
        response = api_client.get('/api/v1/blogs/')
        
        assert response.status_code == 200
        assert response.data['code'] == 200
        assert len(response.data['data']['items']) == 1
        assert response.data['data']['items'][0]['id'] == published_blog.id
    
    def test_list_blogs_with_tag_filter(self, api_client, published_blog):
        """测试按标签过滤博客列表"""
        # 添加标签
        tag = Tag.objects.create(name='python')
        BlogPostTag.objects.create(blog_post=published_blog, tag=tag)
        
        response = api_client.get('/api/v1/blogs/?tag=python')
        
        assert response.status_code == 200
        assert len(response.data['data']['items']) == 1
        assert response.data['data']['items'][0]['id'] == published_blog.id
    
    def test_list_blogs_sort_by_popular(self, api_client, test_user):
        """测试按热度排序博客列表"""
        # 创建两篇博客，一篇浏览量高
        blog1 = BlogPost.objects.create(
            author=test_user,
            title='Blog 1',
            content_markdown='Content 1',
            content_html='<p>Content 1</p>',
            status='published',
            published_at=timezone.now(),
            view_count=100
        )
        blog2 = BlogPost.objects.create(
            author=test_user,
            title='Blog 2',
            content_markdown='Content 2',
            content_html='<p>Content 2</p>',
            status='published',
            published_at=timezone.now(),
            view_count=10
        )
        
        response = api_client.get('/api/v1/blogs/?sort=popular')
        
        assert response.status_code == 200
        assert response.data['data']['items'][0]['id'] == blog1.id
        assert response.data['data']['items'][1]['id'] == blog2.id
    
    def test_list_blogs_pagination(self, api_client, test_user):
        """测试博客列表分页"""
        # 创建多篇博客
        for i in range(25):
            BlogPost.objects.create(
                author=test_user,
                title=f'Blog {i}',
                content_markdown=f'Content {i}',
                content_html=f'<p>Content {i}</p>',
                status='published',
                published_at=timezone.now()
            )
        
        response = api_client.get('/api/v1/blogs/?page=1&page_size=20')
        
        assert response.status_code == 200
        assert len(response.data['data']['items']) == 20
        assert response.data['data']['total'] == 25
        assert response.data['data']['total_pages'] == 2


@pytest.mark.django_db
class TestBlogDetailAPI:
    """测试博客详情API"""
    
    def test_get_published_blog_detail(self, api_client, published_blog):
        """测试获取已发布博客详情"""
        response = api_client.get(f'/api/v1/blogs/{published_blog.id}/')
        
        assert response.status_code == 200
        assert response.data['code'] == 200
        assert response.data['data']['id'] == published_blog.id
        assert response.data['data']['title'] == published_blog.title
    
    def test_get_blog_detail_increases_view_count(self, api_client, published_blog):
        """测试获取博客详情增加浏览计数"""
        initial_count = published_blog.view_count
        
        response = api_client.get(f'/api/v1/blogs/{published_blog.id}/')
        
        assert response.status_code == 200
        assert response.data['data']['view_count'] == initial_count + 1
    
    def test_get_draft_blog_by_non_author_fails(self, api_client, draft_blog):
        """测试非作者获取草稿博客失败"""
        response = api_client.get(f'/api/v1/blogs/{draft_blog.id}/')
        assert response.status_code == 404
    
    def test_get_draft_blog_by_author_success(self, authenticated_client, draft_blog):
        """测试作者可以获取自己的草稿博客"""
        response = authenticated_client.get(f'/api/v1/blogs/{draft_blog.id}/')
        assert response.status_code == 200
        assert response.data['data']['id'] == draft_blog.id


@pytest.mark.django_db
class TestBlogUpdateAPI:
    """测试博客更新API"""
    
    def test_update_blog_requires_authentication(self, api_client, draft_blog):
        """测试更新博客需要认证"""
        data = {'title': 'Updated Title'}
        response = api_client.put(f'/api/v1/blogs/{draft_blog.id}/', data)
        assert response.status_code == 401
    
    def test_update_blog_success(self, authenticated_client, draft_blog):
        """测试成功更新博客"""
        data = {
            'title': 'Updated Title',
            'content_markdown': '# Updated Content',
            'summary': 'Updated summary'
        }
        response = authenticated_client.put(f'/api/v1/blogs/{draft_blog.id}/', data, format='json')
        
        assert response.status_code == 200
        assert response.data['code'] == 200
        assert response.data['data']['title'] == 'Updated Title'
        assert '<h1>Updated Content</h1>' in response.data['data']['content_html']
    
    def test_update_blog_by_non_author_fails(self, api_client, draft_blog, another_user):
        """测试非作者更新博客失败"""
        token = JWTUtils.generate_token(another_user.id, another_user.username, another_user.role)
        api_client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
        
        data = {'title': 'Updated Title'}
        response = api_client.put(f'/api/v1/blogs/{draft_blog.id}/', data, format='json')
        assert response.status_code == 403
    
    def test_update_blog_tags(self, authenticated_client, draft_blog):
        """测试更新博客标签"""
        # 添加初始标签
        tag1 = Tag.objects.create(name='python', usage_count=1)
        BlogPostTag.objects.create(blog_post=draft_blog, tag=tag1)
        
        # 更新标签
        data = {
            'title': draft_blog.title,
            'content_markdown': draft_blog.content_markdown,
            'tags': ['django', 'rest']
        }
        response = authenticated_client.put(f'/api/v1/blogs/{draft_blog.id}/', data, format='json')
        
        assert response.status_code == 200
        
        # 验证旧标签被移除
        assert not BlogPostTag.objects.filter(blog_post=draft_blog, tag=tag1).exists()
        
        # 验证新标签被添加
        assert Tag.objects.filter(name='django').exists()
        assert Tag.objects.filter(name='rest').exists()


@pytest.mark.django_db
class TestBlogDeleteAPI:
    """测试博客删除API"""
    
    def test_delete_blog_requires_authentication(self, api_client, draft_blog):
        """测试删除博客需要认证"""
        response = api_client.delete(f'/api/v1/blogs/{draft_blog.id}/')
        assert response.status_code == 401
    
    def test_delete_blog_success(self, authenticated_client, draft_blog):
        """测试成功删除博客"""
        response = authenticated_client.delete(f'/api/v1/blogs/{draft_blog.id}/')
        
        assert response.status_code == 200
        assert response.data['code'] == 200
        
        # 验证博客被标记为删除
        draft_blog.refresh_from_db()
        assert draft_blog.status == 'deleted'
    
    def test_delete_blog_by_non_author_fails(self, api_client, draft_blog, another_user):
        """测试非作者删除博客失败"""
        token = JWTUtils.generate_token(another_user.id, another_user.username, another_user.role)
        api_client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
        
        response = api_client.delete(f'/api/v1/blogs/{draft_blog.id}/')
        assert response.status_code == 403
