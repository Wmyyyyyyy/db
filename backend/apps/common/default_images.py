"""
默认图片管理工具
"""

import os
import random
from pathlib import Path
from django.conf import settings


class DefaultImageManager:
    """默认图片管理器"""
    
    # 默认图片目录
    DEFAULTS_DIR = Path(settings.MEDIA_ROOT) / 'defaults'
    COLUMNS_DIR = DEFAULTS_DIR / 'columns'
    AVATARS_DIR = DEFAULTS_DIR / 'avatars'
    
    # 默认图片列表（相对于MEDIA_ROOT的路径）
    COLUMN_IMAGES = [
        'defaults/columns/column_default_1.jpg',
        'defaults/columns/column_default_2.jpg',
        'defaults/columns/column_default_3.jpg',
        'defaults/columns/column_default_4.jpg',
        'defaults/columns/column_default_5.jpg',
        'defaults/columns/column_default_6.jpg',
        'defaults/columns/column_default_7.jpg',
        'defaults/columns/column_default_8.jpg',
    ]
    
    AVATAR_IMAGES = [
        'defaults/avatars/avatar_default_1.png',
        'defaults/avatars/avatar_default_2.png',
        'defaults/avatars/avatar_default_3.png',
        'defaults/avatars/avatar_default_4.png',
        'defaults/avatars/avatar_default_5.png',
        'defaults/avatars/avatar_default_6.png',
        'defaults/avatars/avatar_default_7.png',
        'defaults/avatars/avatar_default_8.png',
        'defaults/avatars/avatar_default_9.png',
        'defaults/avatars/avatar_default_10.png',
    ]
    
    @classmethod
    def get_random_column_image(cls):
        """
        获取随机专栏封面图
        
        Returns:
            str: 图片相对路径（相对于MEDIA_ROOT）
        """
        return random.choice(cls.COLUMN_IMAGES)
    
    @classmethod
    def get_random_avatar(cls):
        """
        获取随机用户头像
        
        Returns:
            str: 图片相对路径（相对于MEDIA_ROOT）
        """
        return random.choice(cls.AVATAR_IMAGES)
    
    @classmethod
    def get_column_image_url(cls, image_path=None):
        """
        获取专栏封面图的完整URL
        
        Args:
            image_path: 图片路径，如果为None则返回随机图片
            
        Returns:
            str: 图片完整URL
        """
        if not image_path:
            # 临时方案：如果专栏图片不存在，使用头像图片
            image_path = cls.get_random_avatar()
        
        # 如果已经是完整URL，直接返回
        if image_path.startswith('http'):
            return image_path
        
        # 如果路径已经包含MEDIA_URL前缀，直接返回
        if image_path.startswith(settings.MEDIA_URL):
            return image_path
        
        # 否则添加MEDIA_URL前缀
        # 确保路径以/开头
        if not image_path.startswith('/'):
            image_path = f"/{image_path}"
        
        return f"{settings.MEDIA_URL.rstrip('/')}{image_path}"
    
    @classmethod
    def get_avatar_url(cls, avatar_path=None):
        """
        获取用户头像的完整URL
        
        Args:
            avatar_path: 头像路径，如果为None则返回随机头像
            
        Returns:
            str: 头像完整URL
        """
        if not avatar_path:
            avatar_path = cls.get_random_avatar()
        
        # 如果已经是完整URL，直接返回
        if avatar_path.startswith('http'):
            return avatar_path
        
        # 如果路径已经包含MEDIA_URL前缀，直接返回
        if avatar_path.startswith(settings.MEDIA_URL):
            return avatar_path
        
        # 否则添加MEDIA_URL前缀
        # 确保路径以/开头
        if not avatar_path.startswith('/'):
            avatar_path = f"/{avatar_path}"
        
        return f"{settings.MEDIA_URL.rstrip('/')}{avatar_path}"
    
    @classmethod
    def ensure_defaults_exist(cls):
        """
        确保默认图片目录和文件存在
        
        Returns:
            dict: 检查结果
        """
        result = {
            'columns_dir_exists': cls.COLUMNS_DIR.exists(),
            'avatars_dir_exists': cls.AVATARS_DIR.exists(),
            'column_images_count': 0,
            'avatar_images_count': 0,
            'missing_files': []
        }
        
        # 检查专栏图片
        for img_path in cls.COLUMN_IMAGES:
            full_path = Path(settings.MEDIA_ROOT) / img_path
            if full_path.exists():
                result['column_images_count'] += 1
            else:
                result['missing_files'].append(img_path)
        
        # 检查头像图片
        for img_path in cls.AVATAR_IMAGES:
            full_path = Path(settings.MEDIA_ROOT) / img_path
            if full_path.exists():
                result['avatar_images_count'] += 1
            else:
                result['missing_files'].append(img_path)
        
        return result
