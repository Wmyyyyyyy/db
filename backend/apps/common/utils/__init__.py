"""
公共工具函数
"""

import os
import uuid
from django.core.exceptions import ValidationError
from PIL import Image
from io import BytesIO
from django.core.files.uploadedfile import InMemoryUploadedFile
import bleach
import markdown


# 允许的图片类型
ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.gif', '.webp']
MAX_IMAGE_SIZE = 5 * 1024 * 1024  # 5MB


def validate_image(file):
    """
    验证上传的图片

    Args:
        file: 上传的文件对象

    Returns:
        file: 验证通过的文件对象

    Raises:
        ValidationError: 验证失败时抛出
    """
    # 检查文件大小
    if file.size > MAX_IMAGE_SIZE:
        raise ValidationError('文件大小不能超过5MB')

    # 检查扩展名
    ext = os.path.splitext(file.name)[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise ValidationError(f'不支持的文件类型: {ext}')

    # 检查文件内容类型
    if hasattr(file, 'content_type'):
        if file.content_type not in ALLOWED_IMAGE_TYPES:
            raise ValidationError(f'不支持的文件类型: {file.content_type}')

    # 尝试打开图片验证是否为有效图片
    try:
        img = Image.open(file)
        img.verify()
        file.seek(0)  # 重置文件指针
    except Exception as e:
        raise ValidationError('无效的图片文件')

    return file


def process_image(file, max_width=800, max_height=800):
    """
    处理图片：调整大小、优化

    Args:
        file: 上传的文件对象
        max_width: 最大宽度
        max_height: 最大高度

    Returns:
        processed_file: 处理后的文件对象
    """
    # 打开图片
    img = Image.open(file)

    # 转换RGBA为RGB（如果需要）
    if img.mode in ('RGBA', 'LA', 'P'):
        background = Image.new('RGB', img.size, (255, 255, 255))
        if img.mode == 'P':
            img = img.convert('RGBA')
        background.paste(img, mask=img.split()
                         [-1] if img.mode == 'RGBA' else None)
        img = background

    # 调整大小（保持宽高比）
    img.thumbnail((max_width, max_height), Image.Resampling.LANCZOS)

    # 保存到BytesIO
    output = BytesIO()
    img_format = 'JPEG'
    if file.name.lower().endswith('.png'):
        img_format = 'PNG'

    img.save(output, format=img_format, quality=85, optimize=True)
    output.seek(0)

    # 创建新的文件对象
    processed_file = InMemoryUploadedFile(
        output,
        'ImageField',
        file.name,
        f'image/{img_format.lower()}',
        output.getbuffer().nbytes,
        None
    )

    return processed_file


def generate_unique_filename(original_filename):
    """
    生成唯一的文件名

    Args:
        original_filename: 原始文件名

    Returns:
        unique_filename: 唯一的文件名
    """
    ext = os.path.splitext(original_filename)[1]
    unique_name = f'{uuid.uuid4()}{ext}'
    return unique_name


def validate_email(email):
    """
    验证邮箱格式
    """
    import re
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return re.match(pattern, email) is not None


# HTML清理配置
ALLOWED_TAGS = [
    'p', 'br', 'strong', 'em', 'u', 'del', 's',
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    'ul', 'ol', 'li',
    'a', 'img',
    'code', 'pre', 'blockquote',
    'table', 'thead', 'tbody', 'tr', 'th', 'td',
    'hr', 'span', 'div'
]

ALLOWED_ATTRS = {
    'a': ['href', 'title', 'target'],
    'img': ['src', 'alt', 'title', 'width', 'height'],
    'code': ['class'],
    'pre': ['class'],
    'span': ['class'],
    'div': ['class']
}

ALLOWED_PROTOCOLS = ['http', 'https', 'mailto']


def sanitize_html(html_content):
    """
    清理HTML内容，防止XSS攻击

    使用bleach库清理HTML，只保留白名单中的标签和属性

    Args:
        html_content: 待清理的HTML内容

    Returns:
        clean_html: 清理后的安全HTML内容
    """
    if not html_content:
        return ''

    # 使用bleach清理HTML
    clean_html = bleach.clean(
        html_content,
        tags=ALLOWED_TAGS,
        attributes=ALLOWED_ATTRS,
        protocols=ALLOWED_PROTOCOLS,
        strip=True  # 移除不允许的标签而不是转义
    )

    # 链接处理：为外部链接添加rel="noopener noreferrer"
    clean_html = bleach.linkify(
        clean_html,
        callbacks=[lambda attrs, new: attrs if attrs.get((None, 'href'), '').startswith(
            '/') else {**attrs, (None, 'rel'): 'noopener noreferrer', (None, 'target'): '_blank'}]
    )

    return clean_html


def render_markdown(markdown_content):
    """
    将Markdown内容渲染为HTML并清理

    Args:
        markdown_content: Markdown格式的内容

    Returns:
        clean_html: 渲染并清理后的HTML内容
    """
    if not markdown_content:
        return ''

    # 配置Markdown扩展
    extensions = [
        'markdown.extensions.extra',      # 额外功能（表格、代码块等）
        'markdown.extensions.codehilite',  # 代码高亮
        'markdown.extensions.fenced_code',  # 围栏代码块
        'markdown.extensions.tables',     # 表格
        'markdown.extensions.nl2br',      # 换行转<br>
        'markdown.extensions.sane_lists',  # 更好的列表处理
    ]

    # 渲染Markdown为HTML
    html_content = markdown.markdown(
        markdown_content,
        extensions=extensions,
        output_format='html5'
    )

    # 清理HTML内容
    clean_html = sanitize_html(html_content)

    return clean_html
