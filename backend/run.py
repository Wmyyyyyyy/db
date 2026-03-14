#!/usr/bin/env python
"""
开发环境服务器启动脚本

启动 Daphne ASGI 服务器和 Celery Worker
支持 WebSocket 连接、实时通信和异步任务处理
"""

import os
import sys
import subprocess
import time
import platform
import signal
from pathlib import Path
from urllib.parse import urlparse

# 项目根目录
BASE_DIR = Path(__file__).resolve().parent

# 添加项目到 Python 路径
sys.path.insert(0, str(BASE_DIR))

# 环境变量配置
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings.development')
os.environ.setdefault('PYTHONUNBUFFERED', '1')

try:
    from dotenv import load_dotenv
    load_dotenv(BASE_DIR / '.env')
    load_dotenv(BASE_DIR / '.env.local', override=True)
except ImportError:
    pass

# 子进程列表
child_processes = []


def cleanup_processes(signum, frame):
    """清理所有子进程"""
    print("\n🛑 正在停止所有服务...")
    for proc in child_processes:
        if proc.poll() is None:
            try:
                proc.terminate()
                proc.wait(timeout=3)
            except:
                proc.kill()
    print("✅ 所有服务已停止")
    sys.exit(0)


# 注册信号处理器
if platform.system() != 'Windows':
    signal.signal(signal.SIGINT, cleanup_processes)
    signal.signal(signal.SIGTERM, cleanup_processes)


def get_redis_runtime_config():
    """Parse REDIS_URL into runtime options used by run.py."""
    redis_url = os.environ.get('REDIS_URL', 'redis://localhost:6379/0')
    parsed = urlparse(redis_url)
    return {
        'url': redis_url,
        'host': parsed.hostname or 'localhost',
        'port': str(parsed.port or 6379),
        'password': parsed.password or '',
    }


def build_redis_cli_ping_cmd(password=''):
    cmd = ['redis-cli']
    if password:
        cmd.extend(['-a', password])
    cmd.append('ping')
    return cmd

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
        import platform
        redis_cfg = get_redis_runtime_config()
        redis_password = redis_cfg['password']
        redis_port = redis_cfg['port']
        
        print("🔍 检查 Redis 服务状态...")
        
        # 检查 Redis 是否已经在运行
        try:
            result = subprocess.run(
                build_redis_cli_ping_cmd(redis_password),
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
        
        # 检查操作系统类型
        system = platform.system()
        redis_cmd = 'redis-server'
        redis_args = ['--port', redis_port]
        if redis_password:
            redis_args = ['--requirepass', redis_password, *redis_args]
        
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
                build_redis_cli_ping_cmd(redis_password),
                capture_output=True,
                text=True,
                timeout=2
            )
            if 'PONG' in result.stdout:
                print("✅ Redis 启动成功")
                print(f"   - 端口: {redis_port}")
                if redis_password:
                    print("   - 密码: 读取自 REDIS_URL")
                else:
                    print("   - 密码: 未设置")
                return True
        except (subprocess.TimeoutExpired, FileNotFoundError):
            pass
        
        print("❌ Redis 启动失败")
        print("💡 请手动启动 Redis:")
        if redis_password:
            print(f"   redis-server --requirepass <password> --port {redis_port}")
        else:
            print(f"   redis-server --port {redis_port}")
        return False
        
    except Exception as e:
        print(f"❌ Redis 启动失败: {e}")
        print("💡 请手动启动 Redis:")
        redis_cfg = get_redis_runtime_config()
        if redis_cfg['password']:
            print(f"   redis-server --requirepass <password> --port {redis_cfg['port']}")
        else:
            print(f"   redis-server --port {redis_cfg['port']}")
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
        redis_cfg = get_redis_runtime_config()
        if redis_cfg['password']:
            print("请确保 Redis 服务正在运行，且密码与 REDIS_URL 一致")
            print(f"启动命令示例: redis-server --requirepass <password> --port {redis_cfg['port']}")
        else:
            print("请确保 Redis 服务正在运行")
            print(f"启动命令示例: redis-server --port {redis_cfg['port']}")
        return False

# 启动 Celery Worker


def start_celery_worker():
    """启动 Celery Worker"""
    print("🚀 启动 Celery Worker...")
    
    # 构建启动命令
    cmd = [
        sys.executable, '-m', 'celery',
        '-A', 'config',
        'worker',
        '--loglevel=info',
        '--concurrency=1',
    ]
    
    # Windows 使用 solo pool
    if platform.system() == 'Windows':
        cmd.append('-P')
        cmd.append('solo')
    
    print(f"📋 Celery Worker 命令: {' '.join(cmd)}")
    
    # 启动 Worker
    try:
        proc = subprocess.Popen(
            cmd,
            cwd=BASE_DIR,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            env=os.environ.copy()
        )
        
        child_processes.append(proc)
        
        # 等待一下让 Worker 启动
        print("⏳ 等待 Celery Worker 启动...")
        time.sleep(3)
        
        if proc.poll() is None:
            print("✅ Celery Worker 已启动")
            print(f"   - 进程 ID: {proc.pid}")
            print(f"   - 并发数: 1")
            if platform.system() == 'Windows':
                print(f"   - 运行模式: solo (Windows)")
            print("\n💡 提示: Celery Worker 输出在后台运行")
            return True
        else:
            print("❌ Celery Worker 启动失败")
            # 尝试读取错误输出
            try:
                output = proc.stdout.read().decode('utf-8', errors='ignore')
                if output:
                    print(f"   错误输出:\n{output}")
            except:
                pass
            return False
            
    except Exception as e:
        print(f"❌ 启动 Celery Worker 失败: {e}")
        import traceback
        traceback.print_exc()
        return False


# 启动 Daphne 服务器


def start_daphne(wait_for_services=True):
    """启动 Daphne ASGI 服务器（在前台运行）"""
    print("🚀 启动 Daphne ASGI 服务器...")
    print(f"📁 项目目录: {BASE_DIR}")
    print("🌍 访问地址:")
    print("   - HTTP: http://localhost:8000")
    print("   - WebSocket: ws://localhost:8000/ws/")
    print()
    print("📋 服务信息:")
    print("   - 配置: 开发环境")
    print("   - 支持: WebSocket, REST API, Celery 异步任务")
    print()
    print("💡 提示:")
    print("   - 按 Ctrl+C 停止所有服务")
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

    # 启动服务器（前台运行）
    try:
        subprocess.run(cmd)
    except KeyboardInterrupt:
        print("\n🛑 收到停止信号...")
        cleanup_processes(None, None)
    except Exception as e:
        print(f"❌ 服务器启动失败: {e}")
        cleanup_processes(None, None)


# 主函数


def main():
    """主函数"""
    print("====================================")
    print("      社区博客开发环境启动器        ")
    print("====================================")
    print(f"日期: {time.strftime('%Y-%m-%d %H:%M:%S')}")
    print()

    # 检查依赖
    if not check_dependencies():
        return

    # 启动 Redis（如果未运行）
    start_redis()

    # 启动 Celery Worker
    celery_started = start_celery_worker()
    if not celery_started:
        print("\n⚠️  Celery Worker 启动失败，但将继续启动 Django 服务器")
        print("   备份功能将使用同步模式")
        print()

    # 启动 Daphne 服务器（前台运行）
    start_daphne()


if __name__ == '__main__':
    main()
