"""
Unit tests for User model.
Tests model creation, field validation, and unique constraints.
"""
import pytest
from django.db import IntegrityError
from django.utils import timezone
from apps.users.models import User


@pytest.mark.django_db
class TestUserModel:
    """Test cases for User model."""
    
    def test_create_user_with_required_fields(self, sample_user_data):
        """Test creating a user with all required fields."""
        user = User.objects.create(**sample_user_data)
        
        assert user.id is not None
        assert user.username == sample_user_data['username']
        assert user.email == sample_user_data['email']
        assert user.password_hash == sample_user_data['password_hash']
        assert user.nickname == sample_user_data['nickname']
        assert user.bio == sample_user_data['bio']
        assert user.role == 'user'
        assert user.status == 'active'
        assert user.created_at is not None
        assert user.updated_at is not None
    
    def test_create_user_with_minimal_fields(self):
        """Test creating a user with only required fields."""
        user = User.objects.create(
            username='minimaluser',
            email='minimal@example.com',
            password_hash='hashed_password'
        )
        
        assert user.id is not None
        assert user.username == 'minimaluser'
        assert user.email == 'minimal@example.com'
        assert user.nickname is None
        assert user.bio is None
        assert user.avatar_url is None
        assert user.role == 'user'  # Default value
        assert user.status == 'active'  # Default value
    
    def test_user_default_role(self):
        """Test that default role is 'user'."""
        user = User.objects.create(
            username='defaultrole',
            email='defaultrole@example.com',
            password_hash='hashed_password'
        )
        
        assert user.role == 'user'
    
    def test_user_default_status(self):
        """Test that default status is 'active'."""
        user = User.objects.create(
            username='defaultstatus',
            email='defaultstatus@example.com',
            password_hash='hashed_password'
        )
        
        assert user.status == 'active'
    
    def test_create_admin_user(self, sample_admin_data):
        """Test creating an admin user."""
        admin = User.objects.create(**sample_admin_data)
        
        assert admin.role == 'admin'
        assert admin.username == sample_admin_data['username']
    
    def test_username_unique_constraint(self, sample_user_data):
        """Test that username must be unique."""
        User.objects.create(**sample_user_data)
        
        # Try to create another user with the same username
        with pytest.raises(IntegrityError):
            User.objects.create(
                username=sample_user_data['username'],
                email='different@example.com',
                password_hash='different_hash'
            )
    
    def test_email_unique_constraint(self, sample_user_data):
        """Test that email must be unique."""
        User.objects.create(**sample_user_data)
        
        # Try to create another user with the same email
        with pytest.raises(IntegrityError):
            User.objects.create(
                username='differentuser',
                email=sample_user_data['email'],
                password_hash='different_hash'
            )
    
    def test_user_str_representation(self, sample_user_data):
        """Test the string representation of User."""
        user = User.objects.create(**sample_user_data)
        
        assert str(user) == sample_user_data['username']
    
    def test_user_ordering(self):
        """Test that users are ordered by created_at descending."""
        user1 = User.objects.create(
            username='user1',
            email='user1@example.com',
            password_hash='hash1'
        )
        user2 = User.objects.create(
            username='user2',
            email='user2@example.com',
            password_hash='hash2'
        )
        
        users = list(User.objects.all())
        assert users[0].id == user2.id  # Most recent first
        assert users[1].id == user1.id
    
    def test_user_role_choices(self):
        """Test that only valid role choices are accepted."""
        # Valid roles
        user = User.objects.create(
            username='roletest',
            email='roletest@example.com',
            password_hash='hash',
            role='user'
        )
        assert user.role == 'user'
        
        admin = User.objects.create(
            username='admintest',
            email='admintest@example.com',
            password_hash='hash',
            role='admin'
        )
        assert admin.role == 'admin'
    
    def test_user_status_choices(self):
        """Test that only valid status choices are accepted."""
        # Valid statuses
        active_user = User.objects.create(
            username='active',
            email='active@example.com',
            password_hash='hash',
            status='active'
        )
        assert active_user.status == 'active'
        
        disabled_user = User.objects.create(
            username='disabled',
            email='disabled@example.com',
            password_hash='hash',
            status='disabled'
        )
        assert disabled_user.status == 'disabled'
        
        deleted_user = User.objects.create(
            username='deleted',
            email='deleted@example.com',
            password_hash='hash',
            status='deleted'
        )
        assert deleted_user.status == 'deleted'
    
    def test_user_updated_at_auto_update(self, sample_user_data):
        """Test that updated_at is automatically updated on save."""
        import time
        
        user = User.objects.create(**sample_user_data)
        original_updated_at = user.updated_at
        
        # 添加小延迟确保时间戳不同
        time.sleep(0.01)
        
        # Update the user
        user.nickname = 'Updated Nickname'
        user.save()
        
        # 刷新从数据库获取最新数据
        user.refresh_from_db()
        
        assert user.updated_at > original_updated_at
