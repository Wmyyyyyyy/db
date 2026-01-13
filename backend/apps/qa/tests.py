"""
Unit tests for Question and Answer models.
Tests model creation, field validation, and foreign key relationships.
"""
import pytest
from apps.users.models import User
from apps.qa.models import Question, Answer


@pytest.mark.django_db
class TestQuestionModel:
    """Test cases for Question model."""
    
    @pytest.fixture
    def author(self):
        """Create a test author."""
        return User.objects.create(
            username='author',
            email='author@example.com',
            password_hash='hash'
        )
    
    def test_create_question_with_required_fields(self, author):
        """Test creating a question with required fields."""
        question = Question.objects.create(
            author=author,
            title='Test Question',
            content_markdown='# Question Content',
            content_html='<h1>Question Content</h1>'
        )
        
        assert question.id is not None
        assert question.author == author
        assert question.title == 'Test Question'
        assert question.content_markdown == '# Question Content'
        assert question.content_html == '<h1>Question Content</h1>'
        assert question.answer_count == 0  # Default
        assert question.view_count == 0  # Default
        assert question.collection_count == 0  # Default
        assert question.has_accepted_answer is False  # Default
        assert question.status == 'active'  # Default
        assert question.created_at is not None
    
    def test_question_default_values(self, author):
        """Test default values for question fields."""
        question = Question.objects.create(
            author=author,
            title='Test Question',
            content_markdown='Content',
            content_html='<p>Content</p>'
        )
        
        assert question.answer_count == 0
        assert question.view_count == 0
        assert question.collection_count == 0
        assert question.has_accepted_answer is False
        assert question.status == 'active'
    
    def test_question_foreign_key_author(self, author):
        """Test foreign key relationship with User."""
        question = Question.objects.create(
            author=author,
            title='Test Question',
            content_markdown='Content',
            content_html='<p>Content</p>'
        )
        
        assert question.author == author
        assert question.author.username == 'author'
        
        # Test reverse relationship
        assert question in author.questions.all()
    
    def test_question_cascade_delete_author(self, author):
        """Test that deleting author cascades to questions."""
        question = Question.objects.create(
            author=author,
            title='Test Question',
            content_markdown='Content',
            content_html='<p>Content</p>'
        )
        question_id = question.id
        
        # Delete the author
        author.delete()
        
        # Question should be deleted
        assert not Question.objects.filter(id=question_id).exists()
    
    def test_question_status_choices(self, author):
        """Test valid status choices."""
        active = Question.objects.create(
            author=author,
            title='Active Question',
            content_markdown='Content',
            content_html='<p>Content</p>',
            status='active'
        )
        assert active.status == 'active'
        
        deleted = Question.objects.create(
            author=author,
            title='Deleted Question',
            content_markdown='Content',
            content_html='<p>Content</p>',
            status='deleted'
        )
        assert deleted.status == 'deleted'
    
    def test_question_str_representation(self, author):
        """Test the string representation of Question."""
        question = Question.objects.create(
            author=author,
            title='My Test Question',
            content_markdown='Content',
            content_html='<p>Content</p>'
        )
        
        assert str(question) == 'My Test Question'
    
    def test_question_ordering(self, author):
        """Test that questions are ordered by created_at descending."""
        question1 = Question.objects.create(
            author=author,
            title='Question 1',
            content_markdown='Content',
            content_html='<p>Content</p>'
        )
        
        question2 = Question.objects.create(
            author=author,
            title='Question 2',
            content_markdown='Content',
            content_html='<p>Content</p>'
        )
        
        questions = list(Question.objects.all())
        assert questions[0].id == question2.id  # Most recent first
        assert questions[1].id == question1.id


@pytest.mark.django_db
class TestAnswerModel:
    """Test cases for Answer model."""
    
    @pytest.fixture
    def author(self):
        """Create a test author."""
        return User.objects.create(
            username='author',
            email='author@example.com',
            password_hash='hash'
        )
    
    @pytest.fixture
    def question(self, author):
        """Create a test question."""
        return Question.objects.create(
            author=author,
            title='Test Question',
            content_markdown='Content',
            content_html='<p>Content</p>'
        )
    
    def test_create_answer_with_required_fields(self, question, author):
        """Test creating an answer with required fields."""
        answer = Answer.objects.create(
            question=question,
            author=author,
            content_markdown='# Answer Content',
            content_html='<h1>Answer Content</h1>'
        )
        
        assert answer.id is not None
        assert answer.question == question
        assert answer.author == author
        assert answer.content_markdown == '# Answer Content'
        assert answer.content_html == '<h1>Answer Content</h1>'
        assert answer.is_accepted is False  # Default
        assert answer.comment_count == 0  # Default
        assert answer.status == 'active'  # Default
        assert answer.created_at is not None
    
    def test_answer_default_values(self, question, author):
        """Test default values for answer fields."""
        answer = Answer.objects.create(
            question=question,
            author=author,
            content_markdown='Content',
            content_html='<p>Content</p>'
        )
        
        assert answer.is_accepted is False
        assert answer.comment_count == 0
        assert answer.status == 'active'
    
    def test_answer_foreign_key_question(self, question, author):
        """Test foreign key relationship with Question."""
        answer = Answer.objects.create(
            question=question,
            author=author,
            content_markdown='Content',
            content_html='<p>Content</p>'
        )
        
        assert answer.question == question
        assert answer.question.title == 'Test Question'
        
        # Test reverse relationship
        assert answer in question.answers.all()
    
    def test_answer_foreign_key_author(self, question, author):
        """Test foreign key relationship with User."""
        answer = Answer.objects.create(
            question=question,
            author=author,
            content_markdown='Content',
            content_html='<p>Content</p>'
        )
        
        assert answer.author == author
        assert answer.author.username == 'author'
        
        # Test reverse relationship
        assert answer in author.answers.all()
    
    def test_answer_cascade_delete_question(self, question, author):
        """Test that deleting question cascades to answers."""
        answer = Answer.objects.create(
            question=question,
            author=author,
            content_markdown='Content',
            content_html='<p>Content</p>'
        )
        answer_id = answer.id
        
        # Delete the question
        question.delete()
        
        # Answer should be deleted
        assert not Answer.objects.filter(id=answer_id).exists()
    
    def test_answer_cascade_delete_author(self, question, author):
        """Test that deleting author cascades to answers."""
        answer = Answer.objects.create(
            question=question,
            author=author,
            content_markdown='Content',
            content_html='<p>Content</p>'
        )
        answer_id = answer.id
        
        # Delete the author
        author.delete()
        
        # Answer should be deleted
        assert not Answer.objects.filter(id=answer_id).exists()
    
    def test_answer_status_choices(self, question, author):
        """Test valid status choices."""
        active = Answer.objects.create(
            question=question,
            author=author,
            content_markdown='Content',
            content_html='<p>Content</p>',
            status='active'
        )
        assert active.status == 'active'
        
        deleted = Answer.objects.create(
            question=question,
            author=author,
            content_markdown='Content',
            content_html='<p>Content</p>',
            status='deleted'
        )
        assert deleted.status == 'deleted'
    
    def test_answer_str_representation(self, question, author):
        """Test the string representation of Answer."""
        answer = Answer.objects.create(
            question=question,
            author=author,
            content_markdown='Content',
            content_html='<p>Content</p>'
        )
        
        assert str(answer) == f'Answer to: {question.title}'
    
    def test_answer_ordering(self, question, author):
        """Test that answers are ordered by is_accepted and created_at descending."""
        answer1 = Answer.objects.create(
            question=question,
            author=author,
            content_markdown='Content 1',
            content_html='<p>Content 1</p>',
            is_accepted=False
        )
        
        answer2 = Answer.objects.create(
            question=question,
            author=author,
            content_markdown='Content 2',
            content_html='<p>Content 2</p>',
            is_accepted=True
        )
        
        answers = list(Answer.objects.all())
        assert answers[0].id == answer2.id  # Accepted answer first
        assert answers[1].id == answer1.id
