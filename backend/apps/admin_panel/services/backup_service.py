"""
备份服务模块
提供数据库和媒体文件的备份、恢复、清理等功能
"""
import os
import tarfile
import hashlib
import subprocess
import shutil
import sqlite3
from datetime import datetime
from django.conf import settings
from django.utils import timezone
from pathlib import Path
import logging

logger = logging.getLogger(__name__)


class BackupService:
    """备份服务类"""
    
    def __init__(self):
        self.backup_dir = Path(settings.BACKUP_DIR)
        self._ensure_backup_dir()
    
    def _ensure_backup_dir(self):
        """确保备份目录存在"""
        if not self.backup_dir.exists():
            self.backup_dir.mkdir(parents=True, exist_ok=True)
            logger.info(f'Created backup directory: {self.backup_dir}')
    
    def generate_backup_filename(self, backup_type='full'):
        """生成备份文件名"""
        timestamp = timezone.now().strftime('%Y%m%d_%H%M%S')
        return f'backup_{timestamp}_{backup_type}.tar.gz'
    
    def calculate_checksum(self, file_path):
        """计算文件SHA256校验码"""
        sha256_hash = hashlib.sha256()
        with open(file_path, 'rb') as f:
            for byte_block in iter(lambda: f.read(4096), b''):
                sha256_hash.update(byte_block)
        return sha256_hash.hexdigest()
    
    def backup_database(self, backup_path):
        """
        备份数据库
        
        Args:
            backup_path: 临时备份文件路径
            
        Returns:
            str: 数据库备份文件路径
        """
        db_settings = settings.DATABASES['default']
        db_engine = db_settings['ENGINE']
        
        if 'postgresql' in db_engine:
            return self._backup_postgresql(backup_path, db_settings)
        elif 'sqlite' in db_engine:
            return self._backup_sqlite(backup_path, db_settings)
        else:
            raise ValueError(f'Unsupported database engine: {db_engine}')
    
    def _backup_postgresql(self, backup_path, db_settings):
        """备份PostgreSQL数据库"""
        db_name = db_settings['NAME']
        db_user = db_settings['USER']
        db_password = db_settings.get('PASSWORD', '')
        db_host = db_settings.get('HOST', 'localhost')
        db_port = db_settings.get('PORT', '5432')
        
        sql_file = backup_path.with_suffix('.sql')
        
        env = os.environ.copy()
        if db_password:
            env['PGPASSWORD'] = db_password
        
        cmd = [
            'pg_dump',
            '-h', db_host,
            '-p', str(db_port),
            '-U', db_user,
            '-d', db_name,
            '-f', str(sql_file)
        ]
        
        try:
            result = subprocess.run(
                cmd,
                env=env,
                capture_output=True,
                text=True,
                check=True
            )
            logger.info(f'PostgreSQL backup completed: {sql_file}')
            return sql_file
        except subprocess.CalledProcessError as e:
            logger.error(f'PostgreSQL backup failed: {e.stderr}')
            raise Exception(f'Database backup failed: {e.stderr}')
    
    def _backup_sqlite(self, backup_path, db_settings):
        """备份SQLite数据库"""
        db_name = db_settings['NAME']
        sql_file = backup_path.with_suffix('.sqlite')
        
        try:
            # Use SQLite online backup API for a consistent snapshot (WAL-safe).
            with sqlite3.connect(str(db_name), timeout=30) as source_connection:
                with sqlite3.connect(str(sql_file), timeout=30) as destination_connection:
                    source_connection.backup(destination_connection)
            logger.info(f'SQLite backup completed: {sql_file}')
            return sql_file
        except Exception as e:
            logger.error(f'SQLite backup failed: {e}')
            raise Exception(f'Database backup failed: {e}')
    
    def backup_media_files(self, backup_path):
        """
        备份媒体文件
        
        Args:
            backup_path: 临时备份文件路径
            
        Returns:
            str: 媒体文件备份路径
        """
        media_root = Path(settings.MEDIA_ROOT)
        
        if not media_root.exists():
            logger.warning('Media directory does not exist, skipping media backup')
            return None
        
        media_tar = backup_path.parent / f'{backup_path.stem}_media.tar'
        
        try:
            with tarfile.open(media_tar, 'w') as tar:
                tar.add(media_root, arcname='media')
            logger.info(f'Media backup completed: {media_tar}')
            return media_tar
        except Exception as e:
            logger.error(f'Media backup failed: {e}')
            raise Exception(f'Media backup failed: {e}')
    
    def create_full_backup(self, backup_filename, description=None):
        """
        创建完整备份（数据库 + 媒体文件）
        
        Args:
            backup_filename: 备份文件名
            description: 备份描述
            
        Returns:
            dict: 备份信息
        """
        backup_path = self.backup_dir / backup_filename
        temp_dir = self.backup_dir / 'temp'
        temp_dir.mkdir(exist_ok=True)
        
        temp_backup_path = temp_dir / Path(backup_filename).stem
        
        try:
            db_file = self.backup_database(temp_backup_path)
            media_file = self.backup_media_files(temp_backup_path)
            
            with tarfile.open(backup_path, 'w:gz') as tar:
                tar.add(db_file, arcname=db_file.name)
                if media_file:
                    tar.add(media_file, arcname=media_file.name)
            
            file_size = backup_path.stat().st_size
            checksum = self.calculate_checksum(backup_path)
            
            logger.info(f'Full backup created: {backup_path} ({file_size} bytes)')
            
            return {
                'file_path': str(backup_path),
                'file_name': backup_filename,
                'file_size': file_size,
                'checksum': checksum
            }
            
        finally:
            if temp_dir.exists():
                shutil.rmtree(temp_dir)
    
    def create_database_backup(self, backup_filename, description=None):
        """
        创建仅数据库备份
        
        Args:
            backup_filename: 备份文件名
            description: 备份描述
            
        Returns:
            dict: 备份信息
        """
        backup_path = self.backup_dir / backup_filename
        temp_dir = self.backup_dir / 'temp'
        temp_dir.mkdir(exist_ok=True)
        
        temp_backup_path = temp_dir / Path(backup_filename).stem
        
        try:
            db_file = self.backup_database(temp_backup_path)
            
            with tarfile.open(backup_path, 'w:gz') as tar:
                tar.add(db_file, arcname=db_file.name)
            
            file_size = backup_path.stat().st_size
            checksum = self.calculate_checksum(backup_path)
            
            logger.info(f'Database backup created: {backup_path} ({file_size} bytes)')
            
            return {
                'file_path': str(backup_path),
                'file_name': backup_filename,
                'file_size': file_size,
                'checksum': checksum
            }
            
        finally:
            if temp_dir.exists():
                shutil.rmtree(temp_dir)
    
    def create_media_backup(self, backup_filename, description=None):
        """
        创建仅媒体文件备份
        
        Args:
            backup_filename: 备份文件名
            description: 备份描述
            
        Returns:
            dict: 备份信息
        """
        backup_path = self.backup_dir / backup_filename
        temp_dir = self.backup_dir / 'temp'
        temp_dir.mkdir(exist_ok=True)
        
        temp_backup_path = temp_dir / Path(backup_filename).stem
        
        try:
            media_file = self.backup_media_files(temp_backup_path)
            
            if not media_file:
                raise Exception('No media files to backup')
            
            with tarfile.open(backup_path, 'w:gz') as tar:
                tar.add(media_file, arcname=media_file.name)
            
            file_size = backup_path.stat().st_size
            checksum = self.calculate_checksum(backup_path)
            
            logger.info(f'Media backup created: {backup_path} ({file_size} bytes)')
            
            return {
                'file_path': str(backup_path),
                'file_name': backup_filename,
                'file_size': file_size,
                'checksum': checksum
            }
            
        finally:
            if temp_dir.exists():
                shutil.rmtree(temp_dir)
    
    def delete_backup(self, file_path):
        """
        删除备份文件
        
        Args:
            file_path: 备份文件路径
        """
        path = Path(file_path)
        if path.exists():
            path.unlink()
            logger.info(f'Backup deleted: {file_path}')
        else:
            logger.warning(f'Backup file not found: {file_path}')
    
    def cleanup_old_backups(self, retention_days=30):
        """
        清理过期备份
        
        Args:
            retention_days: 保留天数
        """
        from apps.admin_panel.models import Backup
        from django.db import transaction
        
        cutoff_date = timezone.now() - timezone.timedelta(days=retention_days)
        
        old_backups = Backup.objects.filter(created_at__lt=cutoff_date)
        
        deleted_count = 0
        for backup in old_backups:
            try:
                with transaction.atomic():
                    file_path = backup.file_path
                    backup.delete()
                    
                    if file_path:
                        try:
                            self.delete_backup(file_path)
                        except Exception as e:
                            logger.warning(f'Failed to delete backup file {file_path}: {e}')
                    
                    deleted_count += 1
            except Exception as e:
                logger.error(f'Failed to delete backup {backup.id}: {e}')
        
        logger.info(f'Cleaned up {deleted_count} old backups')
        return deleted_count
    
    def get_backup_stats(self):
        """
        获取备份统计信息
        
        Returns:
            dict: 统计信息
        """
        from apps.admin_panel.models import Backup
        
        total_backups = Backup.objects.count()
        completed_backups = Backup.objects.filter(status='completed')
        running_backups = Backup.objects.filter(status='running')
        failed_backups = Backup.objects.filter(status='failed')
        
        total_size = sum(b.file_size or 0 for b in completed_backups)
        last_backup = completed_backups.order_by('-created_at').first()
        
        return {
            'total_count': total_backups,
            'completed_count': completed_backups.count(),
            'running_count': running_backups.count(),
            'failed_count': failed_backups.count(),
            'total_size': total_size,
            'last_backup_time': last_backup.created_at if last_backup else None,
            'last_backup_id': last_backup.id if last_backup else None
        }


backup_service = BackupService()
