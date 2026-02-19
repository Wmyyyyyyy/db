#!/usr/bin/env python
"""
开发环境 ASGI 服务器启动脚本

使用 Daphne 启动 Django ASGI 应用，默认使用开发环境配置
支持 WebSocket 连接和实时通信
"""

import os
import sys
import subprocess
import time
from pathlib import Path

# 项目根目录
BASE_DIR = Path(__file__).resolve().parent

# 添加项目到 Python 路径
sys.path.insert(0, str(BASE_DIR))

# 环境变量配置
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings.development')
os.environ.setdefault('PYTHONUNBUFFERED', '1')

# 检查依赖


def check_dependencies():
    """检查必要的依赖"""
    try:
        import daphne
        import channels
        import django_redis
        print("✅ 依赖检查通过")
        return True
    except ImportError as e:
        print(f"❌ 缺少依赖: {e}")
        print("正在安装依赖...")
        try:
            subprocess.check_call(
                [sys.executable, '-m', 'pip', 'install',
                    'daphne', 'channels', 'django-redis']
            )
            print("✅ 依赖安装成功")
            return True
        except subprocess.CalledProcessError:
            print("❌ 依赖安装失败，请手动安装")
            return False

# 检查 Redis 连接


def start_redis():
    """启动 Redis 服务"""
    try:
        import subprocess
        import platform
        import os
        
        print("🔍 检查 Redis 服务状态...")
        
        # 检查 Redis 是否已经在运行
        try:
            result = subprocess.run(
                ['redis-cli', '-a', 'qwe112233', 'ping'],
                capture_output=True,
                text=True,
                timeout=2
            )
            if 'PONG' in result.stdout:
                print("✅ Redis 服务已在运行")
                return True
        except (subprocess.TimeoutExpired, FileNotFoundError):
            pass
        
        # Redis 未运行，尝试启动
        print("🚀 启动 Redis 服务...")
        
        # 创建 Redis 配置文件路径
        redis_config_path = BASE_DIR / 'redis.conf'
        
        # 检查操作系统类型
        system = platform.system()
        
        if system == 'Windows':
            # Windows 环境
            redis_cmd = 'redis-server'
            redis_args = ['--requirepass', 'qwe112233', '--port', '6379']
        else:
            # Linux/Mac 环境
            redis_cmd = 'redis-server'
            redis_args = ['--requirepass', 'qwe112233', '--port', '6379']
        
        # 启动 Redis（在后台运行）
        if system == 'Windows':
            # Windows 使用 start 命令在新窗口启动
            subprocess.Popen(
                [redis_cmd] + redis_args,
                creationflags=subprocess.CREATE_NEW_CONSOLE,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL
            )
        else:
            # Linux/Mac 使用 nohup 在后台启动
            subprocess.Popen(
                [redis_cmd] + redis_args,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL
            )
        
        # 等待 Redis 启动
        print("⏳ 等待 Redis 启动...")
        time.sleep(2)
        
        # 验证 Redis 是否启动成功
        try:
            result = subprocess.run(
                ['redis-cli', '-a', 'qwe112233', 'ping'],
                capture_output=True,
                text=True,
                timeout=2
            )
            if 'PONG' in result.stdout:
                print("✅ Redis 启动成功")
                print("   - 密码: qwe112233")
                print("   - 端口: 6379")
                return True
        except (subprocess.TimeoutExpired, FileNotFoundError):
            pass
        
        print("❌ Redis 启动失败")
        print("💡 请手动启动 Redis:")
        print("   redis-server --requirepass qwe112233")
        return False
        
    except Exception as e:
        print(f"❌ Redis 启动失败: {e}")
        print("💡 请手动启动 Redis:")
        print("   redis-server --requirepass qwe112233")
        return False


def check_redis():
    """检查 Redis 连接"""
    try:
        from django.core.cache import cache
        from django.conf import settings

        # 测试 Redis 连接
        test_key = 'runpy_test_connection'
        cache.set(test_key, 'test_value', timeout=10)
        value = cache.get(test_key)

        if value == 'test_value':
            print("✅ Redis 连接成功")
            return True
        else:
            print("❌ Redis 连接失败")
            return False
    except Exception as e:
        print(f"❌ Redis 检查失败: {e}")
        print("请确保 Redis 服务正在运行，密码为: qwe112233")
        print("启动命令示例: redis-server --requirepass qwe112233")
        return False

# 启动 Daphne 服务器


def start_daphne():
    """启动 Daphne ASGI 服务器"""
    print("🚀 启动 Daphne ASGI 服务器...")
    print(f"📁 项目目录: {BASE_DIR}")
    print("🌍 访问地址:")
    print("   - HTTP: http://localhost:8000")
    print("   - WebSocket: ws://localhost:8000/ws/")
    print()
    print("📋 服务信息:")
    print("   - 配置: 开发环境")
    print("   - 支持: WebSocket, REST API")
    print()
    print("💡 提示:")
    print("   - 按 Ctrl+C 停止服务器")
    print("   - WebSocket 连接需要 JWT token")
    print()

    # 启动 Daphne 服务器
    cmd = [
        sys.executable, '-m', 'daphne',
        '-b', '0.0.0.0',  # 绑定到所有网络接口
        '-p', '8000',      # 端口
        '--access-log', '-',  # 访问日志输出到控制台
        'config.asgi:application'  # ASGI 应用
    ]

    print(f"执行命令: {' '.join(cmd)}")
    print()
    print("====================================")
    print("         服务器启动中...          ")
    print("====================================")
    print()

    # 启动服务器
    try:
        subprocess.run(cmd)
    except KeyboardInterrupt:
        print("\n🛑 服务器已停止")
    except Exception as e:
        print(f"❌ 服务器启动失败: {e}")

# 主函数


def main():
    """主函数"""
    print("====================================")
    print("      Django ASGI 服务器启动器      ")
    print("====================================")
    print(f"日期: {time.strftime('%Y-%m-%d %H:%M:%S')}")
    print()

    # 检查依赖
    if not check_dependencies():
        return

    # 启动 Redis（如果未运行）
    start_redis()

    # 启动服务器
    start_daphne()


if __name__ == '__main__':
    main()
