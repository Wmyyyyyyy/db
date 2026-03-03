"""
专栏模块测试
"""

import pytest
from django.urls import reverse
from apps.columns.models import Column
from apps.blogs.models import BlogPost
from apps.users.models import User


@pytest.mark.django_db
class TestColumnStats:
    """测试专栏统计功能"""
    
    def test_post_count_updates_on_blog_create(self):
        """测试创建博客时更新专栏文章数"""
        # 创建用户和专栏
        user = User.objects.create(
            username='testuser',
            email='test@example.com',
            password_hash='hashed_password'
        )
        column = Column.objects.create(
            author=user,
            name='测试专栏',
            description='测试描述'
        )
        
        # 初始文章数应该为0
        assert column.post_count == 0
        
        # 创建已发布的博客
        BlogPost.objects.create(
            author=user,
            column=column,
            title='测试博客1',
            content_markdown='测试内容',
            content_html='<p>测试内容</p>',
            status='published'
        )
        
        # 刷新专栏数据
        column.refresh_from_db()
        
        # 文章数应该更新为1
        assert column.post_count == 1
        
        # 创建第二篇已发布的博客
        BlogPost.objects.create(
            author=user,
            column=column,
            title='测试博客2',
            content_markdown='测试内容2',
            content_html='<p>测试内容2</p>',
            status='published'
        )
        
        # 刷新专栏数据
        column.refresh_from_db()
        
        # 文章数应该更新为2
        assert column.post_count == 2
    
    def test_post_count_ignores_draft_blogs(self):
        """测试草稿博客不计入文章数"""
        # 创建用户和专栏
        user = User.objects.create(
            username='testuser2',
            email='test2@example.com',
            password_hash='hashed_password'
        )
        column = Column.objects.create(
            author=user,
            name='测试专栏2',
            description='测试描述'
        )
        
        # 创建草稿博客
        BlogPost.objects.create(
            author=user,
            column=column,
            title='草稿博客',
            content_markdown='测试内容',
            content_html='<p>测试内容</p>',
            status='draft'
        )
        
        # 刷新专栏数据
        column.refresh_from_db()
        
        # 文章数应该仍为0
        assert column.post_count == 0
        
        # 创建已发布的博客
        BlogPost.objects.create(
            author=user,
            column=column,
            title='已发布博客',
            content_markdown='测试内容',
            content_html='<p>测试内容</p>',
            status='published'
        )
        
        # 刷新专栏数据
        column.refresh_from_db()
        
        # 文章数应该为1
        assert column.post_count == 1
    
    def test_post_count_updates_on_blog_delete(self):
        """测试删除博客时更新专栏文章数"""
        # 创建用户和专栏
        user = User.objects.create(
            username='testuser3',
            email='test3@example.com',
            password_hash='hashed_password'
        )
        column = Column.objects.create(
            author=user,
            name='测试专栏3',
            description='测试描述'
        )
        
        # 创建两篇已发布的博客
        blog1 = BlogPost.objects.create(
            author=user,
            column=column,
            title='测试博客1',
            content_markdown='测试内容',
            content_html='<p>测试内容</p>',
            status='published'
        )
        blog2 = BlogPost.objects.create(
            author=user,
            column=column,
            title='测试博客2',
            content_markdown='测试内容2',
            content_html='<p>测试内容2</p>',
            status='published'
        )
        
        # 刷新专栏数据
        column.refresh_from_db()
        assert column.post_count == 2
        
        # 删除一篇博客
        blog1.delete()
        
        # 刷新专栏数据
        column.refresh_from_db()
        
        # 文章数应该更新为1
        assert column.post_count == 1
    
    def test_post_count_updates_on_column_change(self):
        """测试博客更换专栏时更新文章数"""
        # 创建用户和两个专栏
        user = User.objects.create(
            username='testuser4',
            email='test4@example.com',
            password_hash='hashed_password'
        )
        column1 = Column.objects.create(
            author=user,
            name='测试专栏A',
            description='测试描述'
        )
        column2 = Column.objects.create(
            author=user,
            name='测试专栏B',
            description='测试描述'
        )
        
        # 在专栏1中创建博客
        blog = BlogPost.objects.create(
            author=user,
            column=column1,
            title='测试博客',
            content_markdown='测试内容',
            content_html='<p>测试内容</p>',
            status='published'
        )
        
        # 刷新专栏数据
        column1.refresh_from_db()
        column2.refresh_from_db()
        
        # 专栏1应该有1篇文章，专栏2应该有0篇
        assert column1.post_count == 1
        assert column2.post_count == 0
        
        # 将博客移动到专栏2
        blog.column = column2
        blog.save()
        
        # 刷新专栏数据
        column1.refresh_from_db()
        column2.refresh_from_db()
        
        # 专栏1应该有0篇文章，专栏2应该有1篇
        assert column1.post_count == 0
        assert column2.post_count == 1


@pytest.mark.django_db
class TestColumnAPI:
    """测试专栏API"""
    
    def test_column_list_includes_stats(self, api_client):
        """测试专栏列表包含统计信息"""
        # 创建用户和专栏
        user = User.objects.create(
            username='testuser5',
            email='test5@example.com',
            password_hash='hashed_password'
        )
        column = Column.objects.create(
            author=user,
            name='测试专栏',
            description='测试描述',
            post_count=5,
            subscriber_count=10
        )
        
        # 获取专栏列表
        response = api_client.get('/api/v1/columns/')
        
        assert response.status_code == 200
        assert response.data['code'] == 200
        
        # 检查统计信息
        items = response.data['data']['items']
        assert len(items) > 0
        
        column_data = next((item for item in items if item['id'] == column.id), None)
        assert column_data is not None
        assert column_data['post_count'] == 5
        assert column_data['subscriber_count'] == 10
