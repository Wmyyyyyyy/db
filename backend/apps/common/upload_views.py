"""
文件上传相关视图
"""

import os
import uuid
from PIL import Image
from io import BytesIO
from django.core.files.uploadedfile import InMemoryUploadedFile
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from django.conf import settings


class ImageUploadView(APIView):
    """
    图片上传视图
    支持单张或多张图片上传
    """
    permission_classes = [IsAuthenticated]
    
    # 允许的图片格式
    ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'webp']
    
    # 最大文件大小（5MB）
    MAX_FILE_SIZE = 5 * 1024 * 1024
    
    # 图片压缩质量
    COMPRESS_QUALITY = 85
    
    # 最大尺寸
    MAX_WIDTH = 1920
    MAX_HEIGHT = 1920
    
    def post(self, request):
        """
        上传图片
        
        支持两种方式：
        1. 单张图片：file字段
        2. 多张图片：files字段（数组）
        
        返回：
        {
            "code": 200,
            "message": "success",
            "data": {
                "url": "图片URL",  # 单张
                "urls": ["URL1", "URL2"]  # 多张
            }
        }
        """
        # 检查是单张还是多张
        files = request.FILES.getlist('files')
        single_file = request.FILES.get('file')
        
        if single_file:
            # 单张图片上传
            result = self._upload_single_image(single_file, request)
            if result['success']:
                return Response({
                    'code': 200,
                    'message': '上传成功',
                    'data': {
                        'url': result['url']
                    }
                })
            else:
                return Response({
                    'code': 400,
                    'message': result['error']
                }, status=status.HTTP_400_BAD_REQUEST)
        
        elif files:
            # 多张图片上传
            if len(files) > 9:
                return Response({
                    'code': 400,
                    'message': '最多只能上传9张图片'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            urls = []
            errors = []
            
            for file in files:
                result = self._upload_single_image(file, request)
                if result['success']:
                    urls.append(result['url'])
                else:
                    errors.append(result['error'])
            
            if urls:
                return Response({
                    'code': 200,
                    'message': f'成功上传{len(urls)}张图片',
                    'data': {
                        'urls': urls,
                        'errors': errors if errors else None
                    }
                })
            else:
                return Response({
                    'code': 400,
                    'message': '所有图片上传失败',
                    'data': {
                        'errors': errors
                    }
                }, status=status.HTTP_400_BAD_REQUEST)
        
        else:
            return Response({
                'code': 400,
                'message': '请选择要上传的图片'
            }, status=status.HTTP_400_BAD_REQUEST)
    
    def _upload_single_image(self, file, request=None):
        """
        上传单张图片
        
        返回：
        {
            'success': True/False,
            'url': '图片URL',
            'error': '错误信息'
        }
        """
        try:
            # 验证文件扩展名
            file_ext = file.name.split('.')[-1].lower()
            if file_ext not in self.ALLOWED_EXTENSIONS:
                return {
                    'success': False,
                    'error': f'不支持的文件格式：{file_ext}'
                }
            
            # 验证文件大小
            if file.size > self.MAX_FILE_SIZE:
                return {
                    'success': False,
                    'error': f'文件大小超过限制（最大5MB）'
                }
            
            # 打开图片
            try:
                image = Image.open(file)
            except Exception as e:
                return {
                    'success': False,
                    'error': '无效的图片文件'
                }
            
            # 转换RGBA为RGB（处理PNG透明背景）
            if image.mode in ('RGBA', 'LA', 'P'):
                background = Image.new('RGB', image.size, (255, 255, 255))
                if image.mode == 'P':
                    image = image.convert('RGBA')
                background.paste(image, mask=image.split()[-1] if image.mode == 'RGBA' else None)
                image = background
            
            # 调整图片尺寸（如果超过最大尺寸）
            if image.width > self.MAX_WIDTH or image.height > self.MAX_HEIGHT:
                image.thumbnail((self.MAX_WIDTH, self.MAX_HEIGHT), Image.Resampling.LANCZOS)
            
            # 压缩图片
            output = BytesIO()
            image.save(output, format='JPEG', quality=self.COMPRESS_QUALITY, optimize=True)
            output.seek(0)
            
            # 生成唯一文件名
            filename = f'{uuid.uuid4()}.jpg'
            
            # 创建上传目录
            upload_dir = os.path.join(settings.MEDIA_ROOT, 'uploads', 'images')
            os.makedirs(upload_dir, exist_ok=True)
            
            # 保存文件
            file_path = os.path.join(upload_dir, filename)
            with open(file_path, 'wb') as f:
                f.write(output.read())
            
            # 生成完整URL（包含域名）
            if request:
                # 使用请求的域名
                scheme = 'https' if request.is_secure() else 'http'
                host = request.get_host()
                url = f'{scheme}://{host}{settings.MEDIA_URL}uploads/images/{filename}'
            else:
                # 降级方案：返回相对路径
                url = f'{settings.MEDIA_URL}uploads/images/{filename}'
            
            return {
                'success': True,
                'url': url
            }
        
        except Exception as e:
            return {
                'success': False,
                'error': f'上传失败：{str(e)}'
            }


class AvatarUploadView(APIView):
    """
    头像上传视图
    专门用于用户头像上传，会裁剪为正方形
    """
    permission_classes = [IsAuthenticated]
    
    # 头像尺寸
    AVATAR_SIZE = 400
    
    # 压缩质量
    COMPRESS_QUALITY = 90
    
    def post(self, request):
        """
        上传头像
        
        请求：
        - file: 图片文件
        
        返回：
        {
            "code": 200,
            "message": "success",
            "data": {
                "url": "头像URL"
            }
        }
        """
        file = request.FILES.get('file')
        
        if not file:
            return Response({
                'code': 400,
                'message': '请选择要上传的图片'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            # 打开图片
            image = Image.open(file)
            
            # 转换为RGB
            if image.mode != 'RGB':
                image = image.convert('RGB')
            
            # 裁剪为正方形（取中心区域）
            width, height = image.size
            size = min(width, height)
            left = (width - size) // 2
            top = (height - size) // 2
            right = left + size
            bottom = top + size
            image = image.crop((left, top, right, bottom))
            
            # 调整大小
            image = image.resize((self.AVATAR_SIZE, self.AVATAR_SIZE), Image.Resampling.LANCZOS)
            
            # 压缩
            output = BytesIO()
            image.save(output, format='JPEG', quality=self.COMPRESS_QUALITY, optimize=True)
            output.seek(0)
            
            # 生成文件名
            filename = f'avatar_{request.user.id}_{uuid.uuid4()}.jpg'
            
            # 创建目录
            upload_dir = os.path.join(settings.MEDIA_ROOT, 'uploads', 'avatars')
            os.makedirs(upload_dir, exist_ok=True)
            
            # 保存文件
            file_path = os.path.join(upload_dir, filename)
            with open(file_path, 'wb') as f:
                f.write(output.read())
            
            # 生成完整URL（包含域名）
            scheme = 'https' if request.is_secure() else 'http'
            host = request.get_host()
            url = f'{scheme}://{host}{settings.MEDIA_URL}uploads/avatars/{filename}'
            
            # 更新用户头像
            request.user.avatar_url = url
            request.user.save()
            
            return Response({
                'code': 200,
                'message': '头像上传成功',
                'data': {
                    'url': url
                }
            })
        
        except Exception as e:
            return Response({
                'code': 400,
                'message': f'上传失败：{str(e)}'
            }, status=status.HTTP_400_BAD_REQUEST)
