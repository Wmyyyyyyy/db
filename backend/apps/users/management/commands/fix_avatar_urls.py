"""
修复头像URL路径
"""
from django.core.management.base import BaseCommand
from apps.users.models import User


class Command(BaseCommand):
    help = '修复用户头像URL路径（移除 /media/ 前缀）'

    def handle(self, *args, **options):
        fixed_count = 0
        
        for user in User.objects.all():
            if user.avatar_url and user.avatar_url.startswith('/media/'):
                old_url = user.avatar_url
                user.avatar_url = user.avatar_url.replace('/media/', '')
                user.save()
                self.stdout.write(f'修复用户 {user.username}: {old_url} -> {user.avatar_url}')
                fixed_count += 1
        
        if fixed_count > 0:
            self.stdout.write(self.style.SUCCESS(f'成功修复 {fixed_count} 个用户的头像路径'))
        else:
            self.stdout.write(self.style.SUCCESS('没有需要修复的头像路径'))
