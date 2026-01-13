"""
Unit tests for Comment model.
Tests model creation, field validation, and foreign key relationships including self-referential.
"""
import pytest
from apps.users.models import User
from apps.comments.models import Comment


@pytest.mark.django_db
class TestCommentModel:
    """Test cases for Comment model."""
    
    @pytest.fixture
    def author(self):
        """Create a test author."""
        return User.objects.create(
            username='author',
            email='author@example.com',
            password_hash='hash'
        )
    
    def test_create_comment_with_required_fields(self, author):
        """Test creating a comment with required fields."""
        comment = Comment.objects.create(
            author=author,
            content_type='blog',
            content_id=1,
            content='This is a test comment'
        )
        
        assert comment.id is not None
        assert comment.author == author
        assert comment.content_type == 'blog'
        assert comment.content_id == 1
        assert comment.parent is None
        assert comment.content == 'This is a test comment'
        assert comment.status == 'active'  # Default
        assert comment.created_at is not None
    
    def test_comment_default_status(self, author):
        """Test that default status is 'active'."""
        comment = Comment.objects.create(
            author=author,
            content_type='question',
            content_id=1,
            content='Test comment'
        )
        
        assert comment.status == 'active'
    
    def test_comment_foreign_key_author(self, author):
        """Test foreign key relationship with User."""
        comment = Comment.objects.create(
            author=author,
            content_type='blog',
            content_id=1,
            content='Test comment'
        )
        
        assert comment.author == author
        assert comment.author.username == 'author'
        
        # Test reverse relationship
        assert comment in author.comments.all()
    
    def test_comment_self_referential_foreign_key(self, author):
        """Test self-referential foreign key for nested comments."""
        parent_comment = Comment.objects.create(
            author=author,
            content_type='blog',
            content_id=1,
            content='Parent comment'
        )
        
        child_comment = Comment.objects.create(
            author=author,
            content_type='blog',
            content_id=1,
            parent=parent_comment,
            content='Child comment'
        )
        
        assert child_comment.parent == parent_comment
        assert child_comment in parent_comment.replies.all()
    
    def test_comment_cascade_delete_author(self, author):
        """Test that deleting author cascades to comments."""
        comment = Comment.objects.create(
            author=author,
            content_type='blog',
            content_id=1,
            content='Test comment'
        )
        comment_id = comment.id
        
        # Delete the author
        author.delete()
        
        # Comment should be deleted
        assert not Comment.objects.filter(id=comment_id).exists()
    
    def test_comment_cascade_delete_parent(self, author):
        """Test that deleting parent comment cascades to child comments."""
        parent_comment = Comment.objects.create(
            author=author,
            content_type='blog',
            content_id=1,
            content='Parent comment'
        )
        
        child_comment = Comment.objects.create(
            author=author,
            content_type='blog',
            content_id=1,
            parent=parent_comment,
            content='Child comment'
        )
        child_id = child_comment.id
        
        # Delete the parent comment
        parent_comment.delete()
        
        # Child comment should be deleted
        assert not Comment.objects.filter(id=child_id).exists()
    
    def test_comment_content_type_choices(self, author):
        """Test valid content type choices."""
        blog_comment = Comment.objects.create(
            author=author,
            content_type='blog',
            content_id=1,
            content='Blog comment'
        )
        assert blog_comment.content_type == 'blog'
        
        question_comment = Comment.objects.create(
            author=author,
            content_type='question',
            content_id=1,
            content='Question comment'
        )
        assert question_comment.content_type == 'question'
        
        answer_comment = Comment.objects.create(
            author=author,
            content_type='answer',
            content_id=1,
            content='Answer comment'
        )
        assert answer_comment.content_type == 'answer'
    
    def test_comment_status_choices(self, author):
        """Test valid status choices."""
        active = Comment.objects.create(
            author=author,
            content_type='blog',
            content_id=1,
            content='Active comment',
            status='active'
        )
        assert active.status == 'active'
        
        deleted = Comment.objects.create(
            author=author,
            content_type='blog',
            content_id=1,
            content='Deleted comment',
            status='deleted'
        )
        assert deleted.status == 'deleted'
    
    def test_comment_str_representation(self, author):
        """Test the string representation of Comment."""
        comment = Comment.objects.create(
            author=author,
            content_type='blog',
            content_id=1,
            content='Test comment'
        )
        
        assert str(comment) == f'Comment by {author.username}'
    
    def test_comment_ordering(self, author):
        """Test that comments are ordered by created_at ascending."""
        comment1 = Comment.objects.create(
            author=author,
            content_type='blog',
            content_id=1,
            content='Comment 1'
        )
        
        comment2 = Comment.objects.create(
            author=author,
            content_type='blog',
            content_id=1,
            content='Comment 2'
        )
        
        comments = list(Comment.objects.all())
        assert comments[0].id == comment1.id  # Oldest first
        assert comments[1].id == comment2.id
