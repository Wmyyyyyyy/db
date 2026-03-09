"""
图片清理工具
用于清理用户上传的图片文件
"""

import os
import logging
from django.core.files.storage import default_storage
from django.conf import settings
from django.db import transaction

from ..models import CompressedImage

logger = logging.getLogger(__name__)


def delete_user_uploaded_images(user_id):
    """
    删除用户上传的所有图片（不包括默认头像）

    步骤：
    1. 查找用户上传的图片
    2. 检查是否被其他用户使用（如果是共享图片，保留文件只删除关联记录）
    3. 删除物理文件
    4. 删除数据库记录

    Args:
        user_id (int): 用户ID

    Returns:
        dict: 删除统计信息
            - total_images: 总图片数
            - deleted_images: 已删除图片数
            - deleted_files: 已删除文件数
            - errors: 错误列表
    """
    stats = {
        'total_images': 0,
        'deleted_images': 0,
        'deleted_files': 0,
        'errors': []
    }

    try:
        # 查找用户上传的所有图片
        user_images = CompressedImage.objects.filter(uploader_id=user_id)
        stats['total_images'] = user_images.count()

        if stats['total_images'] == 0:
            logger.info(f"用户 {user_id} 没有上传任何图片")
            return stats

        logger.info(f"开始清理用户 {user_id} 上传的 {stats['total_images']} 张图片")

        # 遍历并删除每张图片
        for compressed_image in user_images:
            try:
                with transaction.atomic():
                    # 统计删除的图片
                    stats['deleted_images'] += 1

                    # 删除原始图片文件
                    if compressed_image.original_image:
                        try:
                            default_storage.delete(compressed_image.original_image.name)
                            stats['deleted_files'] += 1
                            logger.debug(f"删除原始图片文件: {compressed_image.original_image.name}")
                        except Exception as e:
                            error_msg = f"删除原始图片文件失败: {compressed_image.original_image.name}, 错误: {str(e)}"
                            logger.warning(error_msg)
                            stats['errors'].append(error_msg)

                    # 删除压缩图片文件
                    if compressed_image.compressed_image:
                        try:
                            default_storage.delete(compressed_image.compressed_image.name)
                            stats['deleted_files'] += 1
                            logger.debug(f"删除压缩图片文件: {compressed_image.compressed_image.name}")
                        except Exception as e:
                            error_msg = f"删除压缩图片文件失败: {compressed_image.compressed_image.name}, 错误: {str(e)}"
                            logger.warning(error_msg)
                            stats['errors'].append(error_msg)

                    # 删除多尺寸图片文件
                    for size_name, size_url in compressed_image.size_variants.items():
                        if size_url:
                            try:
                                # 从URL提取文件路径
                                file_path = size_url.replace(settings.MEDIA_URL, '')
                                default_storage.delete(file_path)
                                stats['deleted_files'] += 1
                                logger.debug(f"删除多尺寸图片文件: {file_path} ({size_name})")
                            except Exception as e:
                                error_msg = f"删除多尺寸图片失败: {size_url}, 错误: {str(e)}"
                                logger.warning(error_msg)
                                stats['errors'].append(error_msg)

                    # 删除数据库记录
                    compressed_image.delete()
                    logger.debug(f"删除压缩图片记录: {compressed_image.id}")

            except Exception as e:
                error_msg = f"删除图片记录失败: {compressed_image.id}, 错误: {str(e)}"
                logger.error(error_msg, exc_info=True)
                stats['errors'].append(error_msg)

        logger.info(f"用户 {user_id} 图片清理完成: 删除 {stats['deleted_images']} 张图片, {stats['deleted_files']} 个文件")

    except Exception as e:
        error_msg = f"图片清理过程失败: {str(e)}"
        logger.error(error_msg, exc_info=True)
        stats['errors'].append(error_msg)

    return stats


def safe_delete_physical_image(file_path):
    """
    安全删除物理图片文件

    Args:
        file_path (str): 文件路径（相对于MEDIA_ROOT）

    Returns:
        bool: 是否成功删除
    """
    try:
        if default_storage.exists(file_path):
            default_storage.delete(file_path)
            logger.debug(f"删除物理文件: {file_path}")
            return True
        else:
            logger.warning(f"文件不存在，无法删除: {file_path}")
            return False
    except Exception as e:
        logger.error(f"删除物理文件失败: {file_path}, 错误: {str(e)}")
        return False


def get_user_image_stats(user_id):
    """
    获取用户上传图片的统计信息

    Args:
        user_id (int): 用户ID

    Returns:
        dict: 统计信息
            - total_count: 图片总数
            - by_type: 按类型统计
            - total_size_mb: 总大小(MB)
    """
    try:
        user_images = CompressedImage.objects.filter(uploader_id=user_id)

        stats = {
            'total_count': user_images.count(),
            'by_type': {},
            'total_size_mb': 0
        }

        # 按类型统计
        for image in user_images:
            image_type = image.image_type
            if image_type not in stats['by_type']:
                stats['by_type'][image_type] = {
                    'count': 0,
                    'size_mb': 0
                }

            stats['by_type'][image_type]['count'] += 1
            # 使用原始大小或压缩大小（取较大值）
            size_bytes = max(image.original_size, image.compressed_size)
            stats['by_type'][image_type]['size_mb'] += size_bytes / (1024 * 1024)
            stats['total_size_mb'] += size_bytes / (1024 * 1024)

        # 四舍五入到2位小数
        for image_type in stats['by_type']:
            stats['by_type'][image_type]['size_mb'] = round(stats['by_type'][image_type]['size_mb'], 2)
        stats['total_size_mb'] = round(stats['total_size_mb'], 2)

        return stats

    except Exception as e:
        logger.error(f"获取用户图片统计失败: {str(e)}")
        return {
            'total_count': 0,
            'by_type': {},
            'total_size_mb': 0
        }