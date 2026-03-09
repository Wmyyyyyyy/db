#!/usr/bin/env python
"""
专栏统计字段性能监控脚本
监控新增统计字段的查询性能
"""
import os
import sys
import time
import django
import psutil
from datetime import datetime, timedelta

# 设置Django环境
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings.development')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

django.setup()

from django.db import connection, reset_queries
from django.db.models import Avg, Sum, Count, Max, Min
from apps.columns.models import Column
from apps.blogs.models import BlogPost
from apps.interactions.models import Like

class ColumnStatsPerformanceMonitor:
    """专栏统计字段性能监控器"""

    def __init__(self):
        self.results = []
        self.start_time = None
        self.end_time = None

    def start_monitoring(self):
        """开始监控"""
        self.start_time = time.time()
        self.results = []
        print("=" * 60)
        print("开始监控专栏统计字段查询性能...")
        print("=" * 60)

    def stop_monitoring(self):
        """停止监控并生成报告"""
        self.end_time = time.time()
        total_time = self.end_time - self.start_time
        print("\n" + "=" * 60)
        print("监控报告")
        print("=" * 60)
        print(f"监控总时长: {total_time:.2f} 秒")
        print(f"执行查询数: {len(self.results)}")

        # 打印详细结果
        for i, result in enumerate(self.results, 1):
            print(f"\n查询 {i}:")
            print(f"  描述: {result['description']}")
            print(f"  执行时间: {result['execution_time']:.4f} 秒")
            print(f"  查询数量: {result['query_count']}")
            if result['query_details']:
                print(f"  详细查询:")
                for j, query in enumerate(result['query_details'][:5], 1):
                    print(f"    {j}. {query[:100]}...")
            if result['memory_mb']:
                print(f"  内存使用: {result['memory_mb']:.2f} MB")

        # 生成性能建议
        self.generate_recommendations()

    def measure_query(self, description, query_func, enable_debug=False):
        """测量查询性能"""
        if enable_debug:
            reset_queries()

        start = time.time()
        process = psutil.Process(os.getpid())
        memory_before = process.memory_info().rss / 1024 / 1024  # MB

        try:
            result = query_func()

            end = time.time()
            memory_after = process.memory_info().rss / 1024 / 1024  # MB

            execution_time = end - start
            memory_used = memory_after - memory_before

            query_details = []
            if enable_debug:
                query_details = [q['sql'] for q in connection.queries]
                query_count = len(connection.queries)
            else:
                query_count = 1  # 简化计数

            self.results.append({
                'description': description,
                'execution_time': execution_time,
                'query_count': query_count,
                'query_details': query_details,
                'memory_mb': memory_used,
                'result': result
            })

            print(f"✓ {description}: {execution_time:.4f}秒, {query_count}个查询")

        except Exception as e:
            end = time.time()
            print(f"✗ {description}: 错误 - {str(e)}")
            self.results.append({
                'description': description,
                'execution_time': end - start,
                'query_count': 0,
                'query_details': [],
                'memory_mb': 0,
                'error': str(e)
            })

    def generate_recommendations(self):
        """生成性能优化建议"""
        print("\n" + "=" * 60)
        print("性能优化建议")
        print("=" * 60)

        slow_queries = [r for r in self.results if r.get('execution_time', 0) > 0.1]

        if slow_queries:
            print("检测到慢查询:")
            for query in slow_queries:
                print(f"  - {query['description']}: {query['execution_time']:.4f}秒")

            print("\n建议:")
            print("1. 检查数据库索引:")
            print("   - 确保view_count字段有索引")
            print("   - 确保quality_score字段有索引")
            print("   - 确保last_activity_at字段有索引")
            print("   - 确保is_system和status字段有复合索引")

            print("\n2. 考虑添加以下索引:")
            print("   - (is_system, view_count)")
            print("   - (is_system, quality_score)")
            print("   - (status, last_activity_at)")

            print("\n3. 查询优化:")
            print("   - 使用select_related/prefetch_related减少查询")
            print("   - 分页查询大数据集")
            print("   - 缓存频繁查询结果")

        else:
            print("所有查询性能良好，无需优化。")

    def run_all_queries(self):
        """运行所有监控查询"""
        # 1. 系统专栏列表查询（带统计字段）
        self.measure_query(
            "获取系统专栏列表（带统计字段）",
            lambda: list(Column.objects.filter(
                is_system=True,
                status='active'
            ).order_by('-view_count')[:50])
        )

        # 2. 按质量分排序查询
        self.measure_query(
            "按质量分排序查询",
            lambda: list(Column.objects.filter(
                is_system=True,
                status='active',
                quality_score__gt=50
            ).order_by('-quality_score')[:20])
        )

        # 3. 统计聚合查询
        self.measure_query(
            "统计聚合查询（平均质量分、总浏览量等）",
            lambda: Column.objects.filter(
                is_system=True,
                status='active'
            ).aggregate(
                avg_quality=Avg('quality_score'),
                total_views=Sum('view_count'),
                avg_likes=Avg('total_likes'),
                total_columns=Count('id')
            )
        )

        # 4. 时间范围查询
        one_month_ago = timezone.now() - timedelta(days=30)
        self.measure_query(
            "最近一个月活跃专栏查询",
            lambda: list(Column.objects.filter(
                is_system=True,
                status='active',
                last_activity_at__gte=one_month_ago
            ).order_by('-last_activity_at')[:20])
        )

        # 5. 复杂查询：统计字段组合查询
        self.measure_query(
            "高互动系统专栏查询",
            lambda: list(Column.objects.filter(
                is_system=True,
                status='active',
                view_count__gt=1000,
                total_likes__gt=50,
                total_comments__gt=20
            ).order_by('-view_count', '-quality_score')[:10])
        )

        # 6. 分页查询性能
        self.measure_query(
            "分页查询（第1页，每页20条）",
            lambda: list(Column.objects.filter(
                is_system=True,
                status='active'
            ).order_by('-created_at')[0:20])
        )

        self.measure_query(
            "分页查询（第10页，每页20条）",
            lambda: list(Column.objects.filter(
                is_system=True,
                status='active'
            ).order_by('-created_at')[180:200])
        )

def check_indexes():
    """检查数据库索引"""
    print("\n" + "=" * 60)
    print("检查数据库索引")
    print("=" * 60)

    # 检查数据库类型
    db_vendor = connection.vendor

    if db_vendor == 'postgresql':
        # PostgreSQL
        with connection.cursor() as cursor:
            cursor.execute("""
                SELECT
                    tablename,
                    indexname,
                    indexdef
                FROM pg_indexes
                WHERE schemaname = 'public'
                AND tablename IN ('columns', 'blog_posts', 'likes', 'comments')
                ORDER BY tablename, indexname;
            """)
            indexes = cursor.fetchall()
    elif db_vendor == 'sqlite':
        # SQLite
        with connection.cursor() as cursor:
            cursor.execute("SELECT name, sql FROM sqlite_master WHERE type='index' AND tbl_name IN ('columns', 'blog_posts', 'likes', 'comments')")
            indexes = cursor.fetchall()
            # 转换格式以匹配PostgreSQL输出
            indexes = [(row[1] if row[1] else 'unknown', row[0], row[1]) for row in indexes]
    else:
        print(f"不支持的数据库类型: {db_vendor}")
        return

    if not indexes:
        print("未找到索引信息")
        return

    print(f"找到 {len(indexes)} 个索引:")

    current_table = None
    for tablename, indexname, indexdef in indexes:
        if tablename != current_table:
            print(f"\n{table}:")
            current_table = tablename
        print(f"  - {indexname}")

    # 检查关键字段是否有索引
    print("\n关键字段索引检查:")
    critical_fields = [
        ('columns', 'view_count'),
        ('columns', 'quality_score'),
        ('columns', 'last_activity_at'),
        ('columns', 'is_system'),
        ('columns', 'status'),
        ('columns', 'is_recommended'),
    ]

    for table, field in critical_fields:
        if db_vendor == 'postgresql':
            with connection.cursor() as cursor:
                cursor.execute("""
                    SELECT COUNT(*)
                    FROM pg_indexes
                    WHERE schemaname = 'public'
                    AND tablename = %s
                    AND indexdef LIKE %s;
                """, [table, f'%{field}%'])
                count = cursor.fetchone()[0]
        elif db_vendor == 'sqlite':
            with connection.cursor() as cursor:
                cursor.execute(
                    "SELECT COUNT(*) FROM sqlite_master WHERE type='index' AND tbl_name=? AND sql LIKE ?",
                    [table, f'%{field}%']
                )
                count = cursor.fetchone()[0]
        else:
            count = 0

        status = "✓" if count > 0 else "✗"
        print(f"  {status} {table}.{field}: {'有索引' if count > 0 else '无索引'}")

def main():
    """主函数"""
    print("专栏统计字段性能监控")
    print("=" * 60)

    # 检查数据库索引
    check_indexes()

    # 运行性能监控
    monitor = ColumnStatsPerformanceMonitor()
    monitor.start_monitoring()
    monitor.run_all_queries()
    monitor.stop_monitoring()

    print("\n监控完成！")

if __name__ == '__main__':
    try:
        main()
    except Exception as e:
        print(f"监控过程中发生错误: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)