#!/usr/bin/env python
"""
清理所有迁移文件并重新生成

警告：此脚本将删除所有迁移文件和数据库！
仅用于开发环境！
"""

import os
import shutil
import sys
from pathlib import Path

# 获取项目根目录
BASE_DIR = Path(__file__).resolve().parent
APPS_DIR = BASE_DIR / 'apps'


def confirm_action():
    """确认操作"""
    print("=" * 60)
    print("清理所有迁移文件并重新生成")
    print("=" * 60)
    print()
    print("警告：此操作将删除所有迁移文件和数据库！")
    print("请确保：")
    print("1. 这是开发环境")
    print("2. 数据库可以重建")
    print("3. 已备份重要数据")
    print()
    
    response = input("确认继续？(yes/no): ").strip().lower()
    return response == 'yes'


def delete_database():
    """删除数据库文件"""
    print("\n[1/5] 删除数据库文件...")
    db_file = BASE_DIR / 'db.sqlite3'
    
    if db_file.exists():
        try:
            db_file.unlink()
            print(f"✓ 已删除: {db_file}")
        except Exception as e:
            print(f"✗ 删除失败: {e}")
            return False
    else:
        print("✓ 数据库文件不存在")
    
    return True


def delete_migrations():
    """删除所有迁移文件（保留__init__.py）"""
    print("\n[2/5] 删除所有应用的迁移文件...")
    
    if not APPS_DIR.exists():
        print(f"✗ apps目录不存在: {APPS_DIR}")
        return False
    
    deleted_count = 0
    
    for app_dir in APPS_DIR.iterdir():
        if not app_dir.is_dir():
            continue
        
        migrations_dir = app_dir / 'migrations'
        if not migrations_dir.exists():
            continue
        
        print(f"\n处理: {app_dir.name}/migrations")
        
        # 删除迁移文件
        for migration_file in migrations_dir.glob('*.py'):
            if migration_file.name != '__init__.py':
                try:
                    migration_file.unlink()
                    print(f"  ✓ 删除: {migration_file.name}")
                    deleted_count += 1
                except Exception as e:
                    print(f"  ✗ 删除失败: {migration_file.name} - {e}")
        
        # 删除__pycache__
        pycache_dir = migrations_dir / '__pycache__'
        if pycache_dir.exists():
            try:
                shutil.rmtree(pycache_dir)
                print(f"  ✓ 删除: __pycache__")
            except Exception as e:
                print(f"  ✗ 删除__pycache__失败: {e}")
    
    print(f"\n✓ 共删除 {deleted_count} 个迁移文件")
    return True


def clean_pycache():
    """清理所有__pycache__目录"""
    print("\n[3/5] 清理所有__pycache__目录...")
    
    cleaned_count = 0
    for pycache_dir in APPS_DIR.rglob('__pycache__'):
        try:
            shutil.rmtree(pycache_dir)
            cleaned_count += 1
        except Exception as e:
            print(f"✗ 清理失败: {pycache_dir} - {e}")
    
    print(f"✓ 清理了 {cleaned_count} 个缓存目录")
    return True


def make_migrations():
    """生成新的迁移文件"""
    print("\n[4/5] 生成新的迁移文件...")
    
    result = os.system('python manage.py makemigrations')
    
    if result == 0:
        print("✓ 迁移文件生成成功")
        return True
    else:
        print("✗ 迁移文件生成失败")
        return False


def migrate():
    """执行迁移"""
    print("\n[5/5] 执行迁移...")
    
    result = os.system('python manage.py migrate')
    
    if result == 0:
        print("✓ 迁移执行成功")
        return True
    else:
        print("✗ 迁移执行失败")
        return False


def main():
    """主函数"""
    # 确认操作
    if not confirm_action():
        print("\n操作已取消")
        return
    
    # 执行清理步骤
    steps = [
        delete_database,
        delete_migrations,
        clean_pycache,
        make_migrations,
        migrate
    ]
    
    for step in steps:
        if not step():
            print(f"\n✗ 步骤失败: {step.__name__}")
            sys.exit(1)
    
    # 完成
    print("\n" + "=" * 60)
    print("完成！")
    print("=" * 60)
    print("\n下一步：")
    print("1. 创建超级用户: python manage.py createsuperuser")
    print("2. 创建初始数据: python manage.py create_hot_keywords")
    print()


if __name__ == '__main__':
    main()
