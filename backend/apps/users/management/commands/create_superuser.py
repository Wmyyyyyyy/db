"""
创建超级管理员命令
"""
from django.core.management.base import BaseCommand
from apps.users.models import User
from apps.users.password_utils import PasswordUtils


class Command(BaseCommand):
    help = '创建超级管理员用户'

    def add_arguments(self, parser):
        parser.add_argument('--username', type=str, help='用户名')
        parser.add_argument('--email', type=str, help='邮箱')
        parser.add_argument('--password', type=str, help='密码')

    def handle(self, *args, **options):
        username = options.get('username')
        email = options.get('email')
        password = options.get('password')

        # 如果没有提供参数，交互式输入
        if not username:
            username = input('用户名: ')
        
        if not email:
            email = input('邮箱: ')
        
        if not password:
            import getpass
            password = getpass.getpass('密码: ')
            password_confirm = getpass.getpass('确认密码: ')
            
            if password != password_confirm:
                self.stdout.write(self.style.ERROR('两次密码不一致'))
                return

        # 检查用户名是否已存在
        if User.objects.filter(username=username).exists():
            self.stdout.write(self.style.ERROR(f'用户名 {username} 已存在'))
            return

        # 检查邮箱是否已存在
        if User.objects.filter(email=email).exists():
            self.stdout.write(self.style.ERROR(f'邮箱 {email} 已存在'))
            return

        # 创建超级管理员
        user = User.objects.create(
            username=username,
            email=email,
            password_hash=PasswordUtils.hash_password(password),
            role='admin',
            status='active',
            nickname=username,
            bio='系统管理员'
        )

        self.stdout.write(self.style.SUCCESS(f'成功创建超级管理员: {username}'))
        self.stdout.write(f'用户ID: {user.id}')
        self.stdout.write(f'邮箱: {user.email}')
        self.stdout.write(f'角色: {user.role}')
