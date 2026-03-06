"""
Unit tests for Collection, Follow, and ColumnSubscription models.
Tests model creation, field validation, foreign key relationships, and unique constraints.
"""
import pytest
import time
from django.db import IntegrityError
from apps.users.models import User
from apps.columns.models import Column
from apps.interactions.models import Collection, Follow, ColumnSubscription, Blacklist


@pytest.mark.django_db
class TestCollectionModel:
    """Test cases for Collection model."""
    
    @pytest.fixture
    def user(self):
        """Create a test user."""
        return User.objects.create(
            username='user',
            email='user@example.com',
            password_hash='hash'
        )
    
    def test_create_collection_with_required_fields(self, user):
        """Test creating a collection with required fields."""
        collection = Collection.objects.create(
            user=user,
            content_type='blog',
            content_id=1
        )
        
        assert collection.id is not None
        assert collection.user == user
        assert collection.content_type == 'blog'
        assert collection.content_id == 1
        assert collection.created_at is not None
    
    def test_collection_foreign_key_user(self, user):
        """Test foreign key relationship with User."""
        collection = Collection.objects.create(
            user=user,
            content_type='blog',
            content_id=1
        )
        
        assert collection.user == user
        assert collection.user.username == 'user'
        
        # Test reverse relationship
        assert collection in user.collections.all()
    
    def test_collection_cascade_delete_user(self, user):
        """Test that deleting user cascades to collections."""
        collection = Collection.objects.create(
            user=user,
            content_type='blog',
            content_id=1
        )
        collection_id = collection.id
        
        # Delete the user
        user.delete()
        
        # Collection should be deleted
        assert not Collection.objects.filter(id=collection_id).exists()
    
    def test_collection_unique_constraint(self, user):
        """Test unique constraint on user, content_type, and content_id."""
        Collection.objects.create(
            user=user,
            content_type='blog',
            content_id=1
        )
        
        # Try to create duplicate collection
        with pytest.raises(IntegrityError):
            Collection.objects.create(
                user=user,
                content_type='blog',
                content_id=1
            )
    
    def test_collection_content_type_choices(self, user):
        """Test valid content type choices."""
        blog_collection = Collection.objects.create(
            user=user,
            content_type='blog',
            content_id=1
        )
        assert blog_collection.content_type == 'blog'
        
        dynamic_collection = Collection.objects.create(
            user=user,
            content_type='dynamic',
            content_id=1
        )
        assert dynamic_collection.content_type == 'dynamic'
    
    def test_collection_str_representation(self, user):
        """Test the string representation of Collection."""
        collection = Collection.objects.create(
            user=user,
            content_type='blog',
            content_id=1
        )
        
        assert str(collection) == f'{user.username} collected blog 1'
    
    def test_collection_ordering(self, user):
        """Test that collections are ordered by created_at descending."""
        collection1 = Collection.objects.create(
            user=user,
            content_type='blog',
            content_id=1
        )

        time.sleep(0.001)  # Ensure created_at timestamps differ

        collection2 = Collection.objects.create(
            user=user,
            content_type='blog',
            content_id=2
        )

        collections = list(Collection.objects.all())
        assert collections[0].id == collection2.id  # Most recent first
        assert collections[1].id == collection1.id


@pytest.mark.django_db
class TestFollowModel:
    """Test cases for Follow model."""
    
    @pytest.fixture
    def follower(self):
        """Create a follower user."""
        return User.objects.create(
            username='follower',
            email='follower@example.com',
            password_hash='hash'
        )
    
    @pytest.fixture
    def following(self):
        """Create a following user."""
        return User.objects.create(
            username='following',
            email='following@example.com',
            password_hash='hash'
        )
    
    def test_create_follow_with_required_fields(self, follower, following):
        """Test creating a follow relationship with required fields."""
        follow = Follow.objects.create(
            follower=follower,
            following=following
        )
        
        assert follow.id is not None
        assert follow.follower == follower
        assert follow.following == following
        assert follow.created_at is not None
    
    def test_follow_foreign_key_follower(self, follower, following):
        """Test foreign key relationship with follower User."""
        follow = Follow.objects.create(
            follower=follower,
            following=following
        )
        
        assert follow.follower == follower
        assert follow.follower.username == 'follower'
        
        # Test reverse relationship
        assert follow in follower.following.all()
    
    def test_follow_foreign_key_following(self, follower, following):
        """Test foreign key relationship with following User."""
        follow = Follow.objects.create(
            follower=follower,
            following=following
        )
        
        assert follow.following == following
        assert follow.following.username == 'following'
        
        # Test reverse relationship
        assert follow in following.followers.all()
    
    def test_follow_cascade_delete_follower(self, follower, following):
        """Test that deleting follower cascades to follow relationships."""
        follow = Follow.objects.create(
            follower=follower,
            following=following
        )
        follow_id = follow.id
        
        # Delete the follower
        follower.delete()
        
        # Follow should be deleted
        assert not Follow.objects.filter(id=follow_id).exists()
    
    def test_follow_cascade_delete_following(self, follower, following):
        """Test that deleting following cascades to follow relationships."""
        follow = Follow.objects.create(
            follower=follower,
            following=following
        )
        follow_id = follow.id
        
        # Delete the following user
        following.delete()
        
        # Follow should be deleted
        assert not Follow.objects.filter(id=follow_id).exists()
    
    def test_follow_unique_constraint(self, follower, following):
        """Test unique constraint on follower and following."""
        Follow.objects.create(
            follower=follower,
            following=following
        )
        
        # Try to create duplicate follow
        with pytest.raises(IntegrityError):
            Follow.objects.create(
                follower=follower,
                following=following
            )
    
    def test_follow_str_representation(self, follower, following):
        """Test the string representation of Follow."""
        follow = Follow.objects.create(
            follower=follower,
            following=following
        )
        
        assert str(follow) == f'{follower.username} follows {following.username}'
    
    def test_follow_ordering(self, follower):
        """Test that follows are ordered by created_at descending."""
        following1 = User.objects.create(
            username='following1',
            email='following1@example.com',
            password_hash='hash'
        )
        following2 = User.objects.create(
            username='following2',
            email='following2@example.com',
            password_hash='hash'
        )

        follow1 = Follow.objects.create(
            follower=follower,
            following=following1
        )

        time.sleep(0.001)  # Ensure created_at timestamps differ

        follow2 = Follow.objects.create(
            follower=follower,
            following=following2
        )

        follows = list(Follow.objects.all())
        assert follows[0].id == follow2.id  # Most recent first
        assert follows[1].id == follow1.id


@pytest.mark.django_db
class TestColumnSubscriptionModel:
    """Test cases for ColumnSubscription model."""
    
    @pytest.fixture
    def user(self):
        """Create a test user."""
        return User.objects.create(
            username='user',
            email='user@example.com',
            password_hash='hash'
        )
    
    @pytest.fixture
    def author(self):
        """Create a column author."""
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
            name='Test Column'
        )
    
    def test_create_subscription_with_required_fields(self, user, column):
        """Test creating a subscription with required fields."""
        subscription = ColumnSubscription.objects.create(
            user=user,
            column=column
        )
        
        assert subscription.id is not None
        assert subscription.user == user
        assert subscription.column == column
        assert subscription.created_at is not None
    
    def test_subscription_foreign_key_user(self, user, column):
        """Test foreign key relationship with User."""
        subscription = ColumnSubscription.objects.create(
            user=user,
            column=column
        )
        
        assert subscription.user == user
        assert subscription.user.username == 'user'
        
        # Test reverse relationship
        assert subscription in user.column_subscriptions.all()
    
    def test_subscription_foreign_key_column(self, user, column):
        """Test foreign key relationship with Column."""
        subscription = ColumnSubscription.objects.create(
            user=user,
            column=column
        )
        
        assert subscription.column == column
        assert subscription.column.name == 'Test Column'
        
        # Test reverse relationship
        assert subscription in column.subscriptions.all()
    
    def test_subscription_cascade_delete_user(self, user, column):
        """Test that deleting user cascades to subscriptions."""
        subscription = ColumnSubscription.objects.create(
            user=user,
            column=column
        )
        subscription_id = subscription.id
        
        # Delete the user
        user.delete()
        
        # Subscription should be deleted
        assert not ColumnSubscription.objects.filter(id=subscription_id).exists()
    
    def test_subscription_cascade_delete_column(self, user, column):
        """Test that deleting column cascades to subscriptions."""
        subscription = ColumnSubscription.objects.create(
            user=user,
            column=column
        )
        subscription_id = subscription.id
        
        # Delete the column
        column.delete()
        
        # Subscription should be deleted
        assert not ColumnSubscription.objects.filter(id=subscription_id).exists()
    
    def test_subscription_unique_constraint(self, user, column):
        """Test unique constraint on user and column."""
        ColumnSubscription.objects.create(
            user=user,
            column=column
        )
        
        # Try to create duplicate subscription
        with pytest.raises(IntegrityError):
            ColumnSubscription.objects.create(
                user=user,
                column=column
            )
    
    def test_subscription_str_representation(self, user, column):
        """Test the string representation of ColumnSubscription."""
        subscription = ColumnSubscription.objects.create(
            user=user,
            column=column
        )
        
        assert str(subscription) == f'{user.username} subscribed to {column.name}'
    
    def test_subscription_ordering(self, user, author):
        """Test that subscriptions are ordered by created_at descending."""
        column1 = Column.objects.create(
            author=author,
            name='Column 1'
        )
        column2 = Column.objects.create(
            author=author,
            name='Column 2'
        )
        
        sub1 = ColumnSubscription.objects.create(
            user=user,
            column=column1
        )
        
        sub2 = ColumnSubscription.objects.create(
            user=user,
            column=column2
        )
        
        subscriptions = list(ColumnSubscription.objects.all())
        assert subscriptions[0].id == sub2.id  # Most recent first
        assert subscriptions[1].id == sub1.id


@pytest.mark.django_db
class TestBlacklistModel:
    """Test cases for Blacklist model."""

    @pytest.fixture
    def user(self):
        """Create a test user."""
        return User.objects.create(
            username='user',
            email='user@example.com',
            password_hash='hash'
        )

    def test_create_blacklist_user_block(self, user):
        """Test creating a blacklist entry for user block."""
        blacklist = Blacklist.objects.create(
            user=user,
            block_type='user',
            target_id=123,
            reason='骚扰'
        )

        assert blacklist.id is not None
        assert blacklist.user == user
        assert blacklist.block_type == 'user'
        assert blacklist.target_id == 123
        assert blacklist.reason == '骚扰'
        assert blacklist.created_at is not None

    def test_create_blacklist_keyword_block(self, user):
        """Test creating a blacklist entry for keyword block."""
        blacklist = Blacklist.objects.create(
            user=user,
            block_type='keyword',
            target_content='广告',
            reason='垃圾信息'
        )

        assert blacklist.block_type == 'keyword'
        assert blacklist.target_content == '广告'
        assert blacklist.reason == '垃圾信息'
        assert blacklist.target_id is None


    def test_blacklist_foreign_key_user(self, user):
        """Test foreign key relationship with User."""
        blacklist = Blacklist.objects.create(
            user=user,
            block_type='user',
            target_id=123
        )

        assert blacklist.user == user
        assert blacklist.user.username == 'user'

        # Test reverse relationship
        assert blacklist in user.blacklisted_items.all()


    def test_blacklist_cascade_delete_user(self, user):
        """Test that deleting user cascades to blacklist entries."""
        blacklist = Blacklist.objects.create(
            user=user,
            block_type='user',
            target_id=123
        )
        blacklist_id = blacklist.id

        # Delete the user
        user.delete()

        # Blacklist should be deleted
        assert not Blacklist.objects.filter(id=blacklist_id).exists()


    def test_blacklist_unique_constraint(self, user):
        """Test unique constraint on user, block_type and target_id."""
        Blacklist.objects.create(
            user=user,
            block_type='user',
            target_id=123
        )

        # Try to create duplicate blacklist
        with pytest.raises(IntegrityError):
            Blacklist.objects.create(
                user=user,
                block_type='user',
                target_id=123
            )


    def test_blacklist_str_representation(self, user):
        """Test the string representation of Blacklist."""
        blacklist = Blacklist.objects.create(
            user=user,
            block_type='user',
            target_id=123
        )

        assert str(blacklist) == f'{user.username} blocked user 123'


    def test_blacklist_ordering(self, user):
        """Test that blacklists are ordered by created_at descending."""
        blacklist1 = Blacklist.objects.create(
            user=user,
            block_type='user',
            target_id=1
        )

        blacklist2 = Blacklist.objects.create(
            user=user,
            block_type='user',
            target_id=2
        )

        blacklists = list(Blacklist.objects.all())
        assert blacklists[0].id == blacklist2.id  # Most recent first
        assert blacklists[1].id == blacklist1.id
