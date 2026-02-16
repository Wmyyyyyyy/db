"""
图片处理工具类
提供图片压缩、格式转换、尺寸调整等功能
"""

import os
import io
from PIL import Image, ImageOps
from django.core.files.base import ContentFile
from django.conf import settings
import logging

logger = logging.getLogger(__name__)

class ImageProcessor:
    """图片处理器"""
    
    # 支持的图片格式
    SUPPORTED_FORMATS = ['JPEG', 'PNG', 'WEBP', 'GIF']
    
    # 默认压缩质量
    DEFAULT_QUALITY = 80
    
    # 预设尺寸
    PRESET_SIZES = {
        'thumbnail': (150, 150),      # 缩略图
        'small': (300, 300),          # 小图
        'medium': (600, 600),         # 中图
        'large': (1200, 1200),        # 大图
        'cover': (1200, 630),         # 封面图 (1.91:1)
        'avatar': (200, 200),         # 头像
    }
    
    @classmethod
    def compress_image(cls, image_file, quality=None, format='WEBP', max_size=None):
        """
        压缩图片
        
        Args:
            image_file: 图片文件对象
            quality: 压缩质量 (1-100)
            format: 输出格式 ('WEBP', 'JPEG', 'PNG')
            max_size: 最大尺寸 (width, height)
            
        Returns:
            ContentFile: 压缩后的图片文件
        """
        if quality is None:
            quality = cls.DEFAULT_QUALITY
            
        try:
            # 打开图片
            with Image.open(image_file) as img:
                # 转换为RGB模式（WebP需要）
                if img.mode in ('RGBA', 'LA', 'P'):
                    # 保持透明度
                    if format == 'WEBP':
                        img = img.convert('RGBA')
                    else:
                        # 创建白色背景
                        background = Image.new('RGB', img.size, (255, 255, 255))
                        if img.mode == 'P':
                            img = img.convert('RGBA')
                        background.paste(img, mask=img.split()[-1] if img.mode == 'RGBA' else None)
                        img = background
                elif img.mode != 'RGB' and format != 'WEBP':
                    img = img.convert('RGB')
                
                # 自动旋转（根据EXIF信息）
                img = ImageOps.exif_transpose(img)
                
                # 调整尺寸
                if max_size:
                    img.thumbnail(max_size, Image.Resampling.LANCZOS)
                
                # 压缩图片
                output = io.BytesIO()
                
                if format == 'WEBP':
                    img.save(output, format='WEBP', quality=quality, optimize=True)
                    extension = '.webp'
                elif format == 'JPEG':
                    img.save(output, format='JPEG', quality=quality, optimize=True)
                    extension = '.jpg'
                elif format == 'PNG':
                    img.save(output, format='PNG', optimize=True)
                    extension = '.png'
                else:
                    raise ValueError(f'不支持的格式: {format}')
                
                output.seek(0)
                
                # 生成文件名
                original_name = getattr(image_file, 'name', 'image')
                name_without_ext = os.path.splitext(original_name)[0]
                compressed_name = f"{name_without_ext}_compressed{extension}"
                
                return ContentFile(output.getvalue(), name=compressed_name)
                
        except Exception as e:
            logger.error(f"图片压缩失败: {str(e)}")
            raise ValueError(f"图片处理失败: {str(e)}")
    
    @classmethod
    def generate_multiple_sizes(cls, image_file, sizes=None, quality=None):
        """
        生成多种尺寸的图片
        
        Args:
            image_file: 原始图片文件
            sizes: 尺寸字典 {'size_name': (width, height)}
            quality: 压缩质量
            
        Returns:
            dict: {'size_name': ContentFile}
        """
        if sizes is None:
            sizes = cls.PRESET_SIZES
            
        if quality is None:
            quality = cls.DEFAULT_QUALITY
            
        results = {}
        
        try:
            with Image.open(image_file) as img:
                # 自动旋转
                img = ImageOps.exif_transpose(img)
                
                for size_name, (width, height) in sizes.items():
                    # 复制图片
                    img_copy = img.copy()
                    
                    # 调整尺寸
                    img_copy.thumbnail((width, height), Image.Resampling.LANCZOS)
                    
                    # 转换格式
                    if img_copy.mode in ('RGBA', 'LA', 'P'):
                        img_copy = img_copy.convert('RGBA')
                    elif img_copy.mode != 'RGB':
                        img_copy = img_copy.convert('RGB')
                    
                    # 保存为WebP
                    output = io.BytesIO()
                    img_copy.save(output, format='WEBP', quality=quality, optimize=True)
                    output.seek(0)
                    
                    # 生成文件名
                    original_name = getattr(image_file, 'name', 'image')
                    name_without_ext = os.path.splitext(original_name)[0]
                    sized_name = f"{name_without_ext}_{size_name}.webp"
                    
                    results[size_name] = ContentFile(output.getvalue(), name=sized_name)
                    
        except Exception as e:
            logger.error(f"多尺寸图片生成失败: {str(e)}")
            raise ValueError(f"图片处理失败: {str(e)}")
            
        return results
    
    @classmethod
    def get_image_info(cls, image_file):
        """
        获取图片信息
        
        Args:
            image_file: 图片文件
            
        Returns:
            dict: 图片信息
        """
        try:
            with Image.open(image_file) as img:
                return {
                    'format': img.format,
                    'mode': img.mode,
                    'size': img.size,
                    'width': img.width,
                    'height': img.height,
                    'has_transparency': img.mode in ('RGBA', 'LA', 'P'),
                }
        except Exception as e:
            logger.error(f"获取图片信息失败: {str(e)}")
            return None
    
    @classmethod
    def validate_image(cls, image_file, max_size_mb=5):
        """
        验证图片文件
        
        Args:
            image_file: 图片文件
            max_size_mb: 最大文件大小(MB)
            
        Returns:
            bool: 是否有效
        """
        try:
            # 检查文件大小
            if hasattr(image_file, 'size') and image_file.size > max_size_mb * 1024 * 1024:
                raise ValueError(f"图片文件过大，最大允许 {max_size_mb}MB")
            
            # 检查图片格式
            with Image.open(image_file) as img:
                if img.format not in cls.SUPPORTED_FORMATS:
                    raise ValueError(f"不支持的图片格式: {img.format}")
                
                # 检查图片尺寸
                if img.width > 4000 or img.height > 4000:
                    raise ValueError("图片尺寸过大，最大支持 4000x4000")
                
                if img.width < 10 or img.height < 10:
                    raise ValueError("图片尺寸过小，最小支持 10x10")
                    
            return True
            
        except Exception as e:
            logger.error(f"图片验证失败: {str(e)}")
            raise ValueError(str(e))


class ImageUploadHandler:
    """图片上传处理器"""
    
    @classmethod
    def process_upload(cls, image_file, upload_type='general', generate_sizes=True):
        """
        处理图片上传
        
        Args:
            image_file: 上传的图片文件
            upload_type: 上传类型 ('avatar', 'cover', 'content', 'general')
            generate_sizes: 是否生成多尺寸
            
        Returns:
            dict: 处理结果
        """
        try:
            # 验证图片
            ImageProcessor.validate_image(image_file)
            
            # 获取图片信息
            image_info = ImageProcessor.get_image_info(image_file)
            
            results = {
                'original_info': image_info,
                'compressed': None,
                'sizes': {}
            }
            
            # 压缩原图
            compressed_image = ImageProcessor.compress_image(
                image_file,
                quality=80,
                format='WEBP'
            )
            results['compressed'] = compressed_image
            
            # 生成多尺寸（如果需要）
            if generate_sizes:
                if upload_type == 'avatar':
                    sizes = {'thumbnail': (150, 150), 'medium': (300, 300)}
                elif upload_type == 'cover':
                    sizes = {'small': (600, 315), 'medium': (1200, 630)}
                else:
                    sizes = ImageProcessor.PRESET_SIZES
                
                size_results = ImageProcessor.generate_multiple_sizes(
                    image_file,
                    sizes=sizes,
                    quality=80
                )
                results['sizes'] = size_results
            
            return results
            
        except Exception as e:
            logger.error(f"图片上传处理失败: {str(e)}")
            raise ValueError(str(e))