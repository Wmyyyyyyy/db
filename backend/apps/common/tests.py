"""
Unit tests for common models (Tag, BlogPostTag, QuestionTag).
Tests model creation, field validation, foreign key relationships, and unique constraints.
"""
import pytest
from django.db import IntegrityError
from apps.users.models import User
from apps.blogs.models import BlogPost
from apps.qa.models import Question
from apps.common.models import Tag, BlogPostTag, QuestionTag
from apps.common.utils import sanitize_html, render_markdown


@pytest.mark.django_db
class TestTagModel:
    """Test cases for Tag model."""
    
    def test_create_tag_with_required_fields(self):
        """Test creating a tag with required fields."""
        tag = Tag.objects.create(
            name='Python'
        )
        
        assert tag.id is not None
        assert tag.name == 'Python'
        assert tag.usage_count == 0  # Default
        assert tag.created_at is not None
    
    def test_tag_default_usage_count(self):
        """Test that default usage_count is 0."""
        tag = Tag.objects.create(
            name='Django'
        )
        
        assert tag.usage_count == 0
    
    def test_tag_with_usage_count(self):
        """Test creating a tag with usage count."""
        tag = Tag.objects.create(
            name='JavaScript',
            usage_count=10
        )
        
        assert tag.usage_count == 10
    
    def test_tag_unique_name_constraint(self):
        """Test unique constraint on tag name."""
        Tag.objects.create(name='Python')
        
        # Try to create another tag with the same name
        with pytest.raises(IntegrityError):
            Tag.objects.create(name='Python')
    
    def test_tag_str_representation(self):
        """Test the string representation of Tag."""
        tag = Tag.objects.create(name='Python')
        
        assert str(tag) == 'Python'
    
    def test_tag_ordering(self):
        """Test that tags are ordered by usage_count descending and name ascending."""
        tag1 = Tag.objects.create(name='Python', usage_count=5)
        tag2 = Tag.objects.create(name='JavaScript', usage_count=10)
        tag3 = Tag.objects.create(name='Django', usage_count=10)
        
        tags = list(Tag.objects.all())
        # Higher usage count first, then alphabetically
        assert tags[0].name == 'Django'  # usage_count=10, alphabetically first
        assert tags[1].name == 'JavaScript'  # usage_count=10
        assert tags[2].name == 'Python'  # usage_count=5


@pytest.mark.django_db
class TestBlogPostTagModel:
    """Test cases for BlogPostTag model."""
    
    @pytest.fixture
    def author(self):
        """Create a test author."""
        return User.objects.create(
            username='author',
            email='author@example.com',
            password_hash='hash'
        )
    
    @pytest.fixture
    def blog_post(self, author):
        """Create a test blog post."""
        return BlogPost.objects.create(
            author=author,
            title='Test Blog',
            content_markdown='Content',
            content_html='<p>Content</p>'
        )
    
    @pytest.fixture
    def tag(self):
        """Create a test tag."""
        return Tag.objects.create(name='Python')
    
    def test_create_blog_post_tag_with_required_fields(self, blog_post, tag):
        """Test creating a blog post tag with required fields."""
        blog_post_tag = BlogPostTag.objects.create(
            blog_post=blog_post,
            tag=tag
        )
        
        assert blog_post_tag.id is not None
        assert blog_post_tag.blog_post == blog_post
        assert blog_post_tag.tag == tag
        assert blog_post_tag.created_at is not None
    
    def test_blog_post_tag_foreign_key_blog_post(self, blog_post, tag):
        """Test foreign key relationship with BlogPost."""
        blog_post_tag = BlogPostTag.objects.create(
            blog_post=blog_post,
            tag=tag
        )
        
        assert blog_post_tag.blog_post == blog_post
        assert blog_post_tag.blog_post.title == 'Test Blog'
        
        # Test reverse relationship
        assert blog_post_tag in blog_post.tags.all()
    
    def test_blog_post_tag_foreign_key_tag(self, blog_post, tag):
        """Test foreign key relationship with Tag."""
        blog_post_tag = BlogPostTag.objects.create(
            blog_post=blog_post,
            tag=tag
        )
        
        assert blog_post_tag.tag == tag
        assert blog_post_tag.tag.name == 'Python'
        
        # Test reverse relationship
        assert blog_post_tag in tag.blog_posts.all()
    
    def test_blog_post_tag_cascade_delete_blog_post(self, blog_post, tag):
        """Test that deleting blog post cascades to blog post tags."""
        blog_post_tag = BlogPostTag.objects.create(
            blog_post=blog_post,
            tag=tag
        )
        blog_post_tag_id = blog_post_tag.id
        
        # Delete the blog post
        blog_post.delete()
        
        # BlogPostTag should be deleted
        assert not BlogPostTag.objects.filter(id=blog_post_tag_id).exists()
    
    def test_blog_post_tag_cascade_delete_tag(self, blog_post, tag):
        """Test that deleting tag cascades to blog post tags."""
        blog_post_tag = BlogPostTag.objects.create(
            blog_post=blog_post,
            tag=tag
        )
        blog_post_tag_id = blog_post_tag.id
        
        # Delete the tag
        tag.delete()
        
        # BlogPostTag should be deleted
        assert not BlogPostTag.objects.filter(id=blog_post_tag_id).exists()
    
    def test_blog_post_tag_unique_constraint(self, blog_post, tag):
        """Test unique constraint on blog_post and tag."""
        BlogPostTag.objects.create(
            blog_post=blog_post,
            tag=tag
        )
        
        # Try to create duplicate blog post tag
        with pytest.raises(IntegrityError):
            BlogPostTag.objects.create(
                blog_post=blog_post,
                tag=tag
            )
    
    def test_blog_post_tag_str_representation(self, blog_post, tag):
        """Test the string representation of BlogPostTag."""
        blog_post_tag = BlogPostTag.objects.create(
            blog_post=blog_post,
            tag=tag
        )
        
        assert str(blog_post_tag) == f'{blog_post.title} - {tag.name}'


@pytest.mark.django_db
class TestQuestionTagModel:
    """Test cases for QuestionTag model."""
    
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
    
    @pytest.fixture
    def tag(self):
        """Create a test tag."""
        return Tag.objects.create(name='Django')
    
    def test_create_question_tag_with_required_fields(self, question, tag):
        """Test creating a question tag with required fields."""
        question_tag = QuestionTag.objects.create(
            question=question,
            tag=tag
        )
        
        assert question_tag.id is not None
        assert question_tag.question == question
        assert question_tag.tag == tag
        assert question_tag.created_at is not None
    
    def test_question_tag_foreign_key_question(self, question, tag):
        """Test foreign key relationship with Question."""
        question_tag = QuestionTag.objects.create(
            question=question,
            tag=tag
        )
        
        assert question_tag.question == question
        assert question_tag.question.title == 'Test Question'
        
        # Test reverse relationship
        assert question_tag in question.tags.all()
    
    def test_question_tag_foreign_key_tag(self, question, tag):
        """Test foreign key relationship with Tag."""
        question_tag = QuestionTag.objects.create(
            question=question,
            tag=tag
        )
        
        assert question_tag.tag == tag
        assert question_tag.tag.name == 'Django'
        
        # Test reverse relationship
        assert question_tag in tag.questions.all()
    
    def test_question_tag_cascade_delete_question(self, question, tag):
        """Test that deleting question cascades to question tags."""
        question_tag = QuestionTag.objects.create(
            question=question,
            tag=tag
        )
        question_tag_id = question_tag.id
        
        # Delete the question
        question.delete()
        
        # QuestionTag should be deleted
        assert not QuestionTag.objects.filter(id=question_tag_id).exists()
    
    def test_question_tag_cascade_delete_tag(self, question, tag):
        """Test that deleting tag cascades to question tags."""
        question_tag = QuestionTag.objects.create(
            question=question,
            tag=tag
        )
        question_tag_id = question_tag.id
        
        # Delete the tag
        tag.delete()
        
        # QuestionTag should be deleted
        assert not QuestionTag.objects.filter(id=question_tag_id).exists()
    
    def test_question_tag_unique_constraint(self, question, tag):
        """Test unique constraint on question and tag."""
        QuestionTag.objects.create(
            question=question,
            tag=tag
        )
        
        # Try to create duplicate question tag
        with pytest.raises(IntegrityError):
            QuestionTag.objects.create(
                question=question,
                tag=tag
            )
    
    def test_question_tag_str_representation(self, question, tag):
        """Test the string representation of QuestionTag."""
        question_tag = QuestionTag.objects.create(
            question=question,
            tag=tag
        )
        
        assert str(question_tag) == f'{question.title} - {tag.name}'



class TestHTMLSanitization:
    """
    Test cases for HTML content sanitization.
    
    Property 22: HTML内容清理（后端）
    验证需求: Requirements 16.6, 20.3
    """
    
    def test_sanitize_html_removes_script_tags(self):
        """测试XSS脚本被清理 - script标签"""
        malicious_html = '<p>Hello</p><script>alert("XSS")</script>'
        clean_html = sanitize_html(malicious_html)
        
        # Script tag should be removed (bleach strips tags but may keep content)
        assert '<script>' not in clean_html
        assert '<p>Hello</p>' in clean_html
    
    def test_sanitize_html_removes_onclick_attributes(self):
        """测试XSS脚本被清理 - onclick属性"""
        malicious_html = '<a href="#" onclick="alert(\'XSS\')">Click</a>'
        clean_html = sanitize_html(malicious_html)
        
        assert 'onclick' not in clean_html
        # Link should be preserved with security attributes added
        assert '<a href="#"' in clean_html
        assert 'Click</a>' in clean_html
    
    def test_sanitize_html_removes_javascript_protocol(self):
        """测试XSS脚本被清理 - javascript协议"""
        malicious_html = '<a href="javascript:alert(\'XSS\')">Click</a>'
        clean_html = sanitize_html(malicious_html)
        
        assert 'javascript:' not in clean_html
    
    def test_sanitize_html_removes_onerror_attributes(self):
        """测试XSS脚本被清理 - onerror属性"""
        malicious_html = '<img src="x" onerror="alert(\'XSS\')">'
        clean_html = sanitize_html(malicious_html)
        
        assert 'onerror' not in clean_html
        assert 'alert' not in clean_html
    
    def test_sanitize_html_preserves_safe_tags(self):
        """测试合法HTML标签保留"""
        safe_html = '''
        <h1>Title</h1>
        <p>Paragraph with <strong>bold</strong> and <em>italic</em> text.</p>
        <ul>
            <li>Item 1</li>
            <li>Item 2</li>
        </ul>
        <a href="https://example.com">Link</a>
        <img src="https://example.com/image.jpg" alt="Image">
        <code>code snippet</code>
        <pre>preformatted text</pre>
        <blockquote>Quote</blockquote>
        '''
        clean_html = sanitize_html(safe_html)
        
        assert '<h1>Title</h1>' in clean_html
        assert '<strong>bold</strong>' in clean_html
        assert '<em>italic</em>' in clean_html
        assert '<ul>' in clean_html
        assert '<li>Item 1</li>' in clean_html
        # External links get security attributes added
        assert '<a href="https://example.com"' in clean_html
        assert 'Link</a>' in clean_html
        assert '<img' in clean_html
        assert 'src="https://example.com/image.jpg"' in clean_html
        assert '<code>code snippet</code>' in clean_html
        assert '<pre>preformatted text</pre>' in clean_html
        assert '<blockquote>Quote</blockquote>' in clean_html
    
    def test_sanitize_html_preserves_safe_attributes(self):
        """测试合法HTML属性保留"""
        safe_html = '''
        <a href="https://example.com" title="Example">Link</a>
        <img src="image.jpg" alt="Image" title="Image Title" width="100" height="100">
        '''
        clean_html = sanitize_html(safe_html)
        
        assert 'href="https://example.com"' in clean_html
        assert 'title="Example"' in clean_html
        assert 'src="image.jpg"' in clean_html
        assert 'alt="Image"' in clean_html
        assert 'width="100"' in clean_html
        assert 'height="100"' in clean_html
    
    def test_sanitize_html_removes_dangerous_tags(self):
        """测试危险标签被移除"""
        dangerous_html = '''
        <p>Safe content</p>
        <iframe src="evil.com"></iframe>
        <object data="evil.swf"></object>
        <embed src="evil.swf">
        <style>body { display: none; }</style>
        '''
        clean_html = sanitize_html(dangerous_html)
        
        assert '<p>Safe content</p>' in clean_html
        assert '<iframe' not in clean_html
        assert '<object' not in clean_html
        assert '<embed' not in clean_html
        assert '<style>' not in clean_html
    
    def test_sanitize_html_handles_empty_input(self):
        """测试空输入处理"""
        assert sanitize_html('') == ''
        assert sanitize_html(None) == ''
    
    def test_sanitize_html_handles_nested_xss(self):
        """测试嵌套XSS攻击被清理"""
        malicious_html = '<div><p>Text</p><script>alert("XSS")</script></div>'
        clean_html = sanitize_html(malicious_html)
        
        # Script tag should be removed
        assert '<script>' not in clean_html
        assert '<div>' in clean_html
        assert '<p>Text</p>' in clean_html
    
    def test_sanitize_html_removes_data_attributes(self):
        """测试data属性被移除（不在白名单中）"""
        html_with_data = '<div data-user-id="123">Content</div>'
        clean_html = sanitize_html(html_with_data)
        
        assert 'data-user-id' not in clean_html
        assert '<div>Content</div>' in clean_html


class TestMarkdownRendering:
    """
    Test cases for Markdown rendering and sanitization.
    
    验证需求: Requirements 16.2, 16.3, 16.6, 20.3
    """
    
    def test_render_markdown_basic_formatting(self):
        """测试基本Markdown格式渲染"""
        markdown_content = '''
# Heading 1
## Heading 2

This is a paragraph with **bold** and *italic* text.

- List item 1
- List item 2

[Link](https://example.com)
        '''
        html = render_markdown(markdown_content)
        
        assert '<h1>Heading 1</h1>' in html
        assert '<h2>Heading 2</h2>' in html
        assert '<strong>bold</strong>' in html
        assert '<em>italic</em>' in html
        assert '<ul>' in html
        assert '<li>List item 1</li>' in html
        # External links get security attributes
        assert '<a href="https://example.com"' in html
        assert 'Link</a>' in html
    
    def test_render_markdown_code_blocks(self):
        """测试代码块渲染"""
        markdown_content = '''
Inline `code` here.

```python
def hello():
    print("Hello, World!")
```
        '''
        html = render_markdown(markdown_content)
        
        assert '<code>code</code>' in html
        assert '<pre>' in html or '<code>' in html
        # Code highlighting may add spans, so just check for key parts
        assert 'hello' in html
        assert 'print' in html
    
    def test_render_markdown_sanitizes_xss(self):
        """测试Markdown渲染后清理XSS"""
        markdown_content = '''
# Title

<script>alert("XSS")</script>

Normal paragraph.

<img src="x" onerror="alert('XSS')">
        '''
        html = render_markdown(markdown_content)
        
        # Script tags should be removed
        assert '<script>' not in html
        assert '<h1>Title</h1>' in html
        assert 'Normal paragraph' in html
        # onerror attribute should be removed
        assert 'onerror' not in html
    
    def test_render_markdown_preserves_safe_html(self):
        """测试Markdown中的安全HTML被保留"""
        markdown_content = '''
# Title

<p>This is a <strong>safe</strong> paragraph.</p>

<a href="https://example.com">Safe link</a>
        '''
        html = render_markdown(markdown_content)
        
        assert '<h1>Title</h1>' in html
        assert '<strong>safe</strong>' in html
        # External links get security attributes
        assert '<a href="https://example.com"' in html
        assert 'Safe link</a>' in html
    
    def test_render_markdown_tables(self):
        """测试表格渲染"""
        markdown_content = '''
| Header 1 | Header 2 |
|----------|----------|
| Cell 1   | Cell 2   |
| Cell 3   | Cell 4   |
        '''
        html = render_markdown(markdown_content)
        
        assert '<table>' in html
        assert '<thead>' in html
        assert '<tbody>' in html
        assert '<tr>' in html
        assert '<th>' in html
        assert '<td>' in html
    
    def test_render_markdown_handles_empty_input(self):
        """测试空输入处理"""
        assert render_markdown('') == ''
        assert render_markdown(None) == ''
    
    def test_render_markdown_blockquotes(self):
        """测试引用块渲染"""
        markdown_content = '''
> This is a quote.
> It spans multiple lines.
        '''
        html = render_markdown(markdown_content)
        
        assert '<blockquote>' in html
        assert 'This is a quote.' in html
    
    def test_render_markdown_mixed_content(self):
        """测试混合内容渲染和清理"""
        markdown_content = '''
# Article Title

This is a paragraph with **bold** text.

```javascript
console.log("Hello");
```

<script>alert("XSS")</script>

- Item 1
- Item 2

[Safe Link](https://example.com)
<a href="javascript:alert('XSS')">Malicious Link</a>
        '''
        html = render_markdown(markdown_content)
        
        # 验证安全内容被保留
        assert '<h1>Article Title</h1>' in html
        assert '<strong>bold</strong>' in html
        # Code highlighting may add spans
        assert 'console' in html
        assert 'log' in html
        assert '<ul>' in html
        assert '<a href="https://example.com"' in html
        assert 'Safe Link</a>' in html
        
        # 验证危险内容被移除
        assert '<script>' not in html
        assert 'javascript:' not in html
