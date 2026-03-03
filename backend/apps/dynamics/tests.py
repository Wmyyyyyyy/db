"""
Unit tests for Dynamic model.
Tests model creation, field validation, and foreign key relationships.
"""
import pytest
from apps.users.models import User
from apps.dynamics.models import Dynamic


@pytest.mark.django_db
class TestDynamicModel:
    """Test cases for Dynamic model."""
    
    @pytest.fixture
    def user(self):
        """Create a test user."""
        return User.objects.create(
            username='user',
            email='user@example.com',
            password_hash='hash'
        )
    
    def test_create_dynamic_with_required_fields(self, user):
        """Test creating a dynamic with required fields."""
        dynamic = Dynamic.objects.create(
            user=user,
            action_type='publish_blog',
            content_type='blog',
            content_id=1
        )
        
        assert dynamic.id is not None
        assert dynamic.user == user
        assert dynamic.action_type == 'publish_blog'
        assert dynamic.content_type == 'blog'
        assert dynamic.content_id == 1
        assert dynamic.created_at is not None
    
    def test_dynamic_foreign_key_user(self, user):
        """Test foreign key relationship with User."""
        dynamic = Dynamic.objects.create(
            user=user,
            action_type='publish_blog',
            content_type='blog',
            content_id=1
        )
        
        assert dynamic.user == user
        assert dynamic.user.username == 'user'
        
        # Test reverse relationship
        assert dynamic in user.dynamics.all()
    
    def test_dynamic_cascade_delete_user(self, user):
        """Test that deleting user cascades to dynamics."""
        dynamic = Dynamic.objects.create(
            user=user,
            action_type='publish_blog',
            content_type='blog',
            content_id=1
        )
        dynamic_id = dynamic.id
        
        # Delete the user
        user.delete()
        
        # Dynamic should be deleted
        assert not Dynamic.objects.filter(id=dynamic_id).exists()
    
    def test_dynamic_action_type_choices(self, user):
        """Test valid action type choices."""
        publish_blog = Dynamic.objects.create(
            user=user,
            action_type='publish_blog',
            content_type='blog',
            content_id=1
        )
        assert publish_blog.action_type == 'publish_blog'
        
        create_comment = Dynamic.objects.create(
            user=user,
            action_type='create_comment',
            content_type='comment',
            content_id=1
        )
        assert create_comment.action_type == 'create_comment'
        
        create_comment_2 = Dynamic.objects.create(
            user=user,
            action_type='create_comment',
            content_type='comment',
            content_id=1
        )
        assert create_comment_2.action_type == 'create_comment'
    
    def test_dynamic_content_type_choices(self, user):
        """Test valid content type choices."""
        blog_dynamic = Dynamic.objects.create(
            user=user,
            action_type='publish_blog',
            content_type='blog',
            content_id=1
        )
        assert blog_dynamic.content_type == 'blog'
        
        comment_dynamic = Dynamic.objects.create(
            user=user,
            action_type='create_comment',
            content_type='comment',
            content_id=1
        )
        assert comment_dynamic.content_type == 'comment'
        
        comment_dynamic_2 = Dynamic.objects.create(
            user=user,
            action_type='create_comment',
            content_type='comment',
            content_id=1
        )
        assert comment_dynamic_2.content_type == 'comment'
    
    def test_dynamic_str_representation(self, user):
        """Test the string representation of Dynamic."""
        dynamic = Dynamic.objects.create(
            user=user,
            action_type='publish_blog',
            content_type='blog',
            content_id=1
        )
        
        assert str(dynamic) == f'{user.username} - publish_blog'
    
    def test_dynamic_ordering(self, user):
        """Test that dynamics are ordered by created_at descending."""
        dynamic1 = Dynamic.objects.create(
            user=user,
            action_type='publish_blog',
            content_type='blog',
            content_id=1
        )
        
        dynamic2 = Dynamic.objects.create(
            user=user,
            action_type='create_comment',
            content_type='comment',
            content_id=1
        )
        
        dynamics = list(Dynamic.objects.all())
        assert dynamics[0].id == dynamic2.id  # Most recent first
        assert dynamics[1].id == dynamic1.id
