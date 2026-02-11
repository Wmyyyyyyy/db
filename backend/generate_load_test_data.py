"""
压力测试数据生成脚本
"""
import os
import sys
import django
import random
import string
from faker import Faker
from concurrent.futures import ThreadPoolExecutor, as_completed
from threading import Lock

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings.development')
django.setup()

from apps.users.models import User
from apps.blogs.models import BlogPost
from apps.common.models import Tag
from apps.columns.models import Column
from apps.dynamics.models import Dynamic
from apps.comments.models import Comment
from apps.interactions.models import Like, Collection
from apps.users.password_utils import PasswordUtils
from django.contrib.contenttypes.models import ContentType

fake = Faker('zh_CN')
lock = Lock()


def generate_random_string(length=10):
    """生成随机字符串"""
    return ''.join(random.choices(string.ascii_letters + string.digits, k=length))


def create_single_user(index):
    """创建单个用户"""
    username = f"testuser_{generate_random_string(8)}"
    email = f"{username}@test.com"
    password = "test123456"
    
    user = User(
        username=username,
        email=email,
        nickname=fake.name(),
        bio=fake.text(max_nb_chars=100),
        role='user',
        status='active',
        password_hash=PasswordUtils.hash_password(password)
    )
    user.save()
    return user


def create_test_users(count=100):
    """创建测试用户（多线程）"""
    print(f"开始创建 {count} 个测试用户（多线程）...")
    users = []
    
    with ThreadPoolExecutor(max_workers=10) as executor:
        futures = [executor.submit(create_single_user, i) for i in range(count)]
        
        for i, future in enumerate(as_completed(futures), 1):
            try:
                user = future.result()
                users.append(user)
                if i % 10 == 0:
                    print(f"已创建 {i}/{count} 个用户")
            except Exception as e:
                print(f"创建用户失败: {e}")
    
    print(f"✓ 创建了 {len(users)} 个测试用户")
    return users


def create_test_tags(count=20):
    """创建测试标签"""
    print(f"开始创建 {count} 个测试标签...")
    tags = []
    tag_names = [
        "技术", "编程", "生活", "随笔", "学习", "分享", "经验",
        "教程", "笔记", "总结", "思考", "感悟", "记录", "成长",
        "开发", "设计", "架构", "优化", "测试", "部署"
    ]
    
    for i in range(count):
        if i < len(tag_names):
            tag_name = tag_names[i]
        else:
            tag_name = fake.word()
        
        tag, created = Tag.objects.get_or_create(
            name=tag_name,
            defaults={
                'usage_count': 0
            }
        )
        if created:
            tags.append(tag)
    
    print(f"✓ 创建了 {len(tags)} 个测试标签")
    return tags


def create_test_columns(users, count=30):
    """创建测试专栏"""
    print(f"开始创建 {count} 个测试专栏...")
    columns = []
    for i in range(count):
        author = random.choice(users)
        column = Column(
            name=fake.sentence(nb_words=4)[:-1],
            description=fake.text(max_nb_chars=200),
            author=author
        )
        column.save()
        columns.append(column)
        
        if (i + 1) % 10 == 0:
            print(f"已创建 {i + 1}/{count} 个专栏")
    
    print(f"✓ 创建了 {len(columns)} 个测试专栏")
    return columns


def create_test_blogs(users, columns, tags, count=200):
    """创建测试博客"""
    print(f"开始创建 {count} 个测试博客...")
    blogs = []
    
    # 确保有足够的标签，如果没有标签则不设置标签
    has_tags = tags and len(tags) > 0
    
    for i in range(count):
        author = random.choice(users)
        column = random.choice(columns) if columns and random.random() > 0.3 else None
        
        blog = BlogPost(
            title=fake.sentence(nb_words=8)[:-1],
            content_markdown=fake.text(max_nb_chars=2000),
            content_html=fake.text(max_nb_chars=2000),
            author=author,
            column=column,
            status='published'
        )
        blog.save()
        
        # 如果有标签，则添加标签
        if has_tags:
            num_tags = min(random.randint(1, 3), len(tags))
            blog_tags = random.sample(tags, k=num_tags)
            blog.tags.set(blog_tags)
        
        blogs.append(blog)
        
        if (i + 1) % 50 == 0:
            print(f"已创建 {i + 1}/{count} 个博客")
    
    print(f"✓ 创建了 {len(blogs)} 个测试博客")
    return blogs


def create_test_dynamics(users, blogs, count=150):
    """创建测试动态"""
    print(f"开始创建 {count} 个测试动态...")
    dynamics = []
    
    # 获取 BlogPost 的 ContentType
    blog_content_type = ContentType.objects.get_for_model(BlogPost)
    
    for i in range(count):
        author = random.choice(users)
        content_type = random.choice(['status', 'blog'])
        
        if content_type == 'blog' and blogs:
            related_blog = random.choice(blogs)
            dynamic = Dynamic(
                user=author,
                type='blog',
                content_type=blog_content_type,
                object_id=related_blog.id,
                content=fake.sentence()
            )
        else:
            dynamic = Dynamic(
                user=author,
                type='status',
                content=fake.text(max_nb_chars=300)
            )
        
        dynamic.save()
        dynamics.append(dynamic)
        
        if (i + 1) % 50 == 0:
            print(f"已创建 {i + 1}/{count} 个动态")
    
    print(f"✓ 创建了 {len(dynamics)} 个测试动态")
    return dynamics


def create_test_comments(users, blogs, count=300):
    """创建测试评论"""
    print(f"开始创建 {count} 个测试评论...")
    comments = []
    
    # 确保有博客
    if not blogs:
        print("警告：没有博客，无法创建评论")
        return comments
    
    for i in range(count):
        author = random.choice(users)
        blog = random.choice(blogs)
        
        comment = Comment(
            author=author,
            content_type='blog',
            content_id=blog.id,
            content=fake.text(max_nb_chars=500)
        )
        comment.save()
        comments.append(comment)
        
        if (i + 1) % 50 == 0:
            print(f"已创建 {i + 1}/{count} 个评论")
    
    print(f"✓ 创建了 {len(comments)} 个测试评论")
    return comments


def create_test_likes(users, blogs, count=500):
    """创建测试点赞"""
    print(f"开始创建 {count} 个测试点赞...")
    likes = []
    
    # 确保有博客
    if not blogs:
        print("警告：没有博客，无法创建点赞")
        return likes
    
    for i in range(count):
        user = random.choice(users)
        blog = random.choice(blogs)
        
        like, created = Like.objects.get_or_create(
            user=user,
            content_type='blog',
            content_id=blog.id
        )
        if created:
            likes.append(like)
        
        if (i + 1) % 100 == 0:
            print(f"已创建 {i + 1}/{count} 个点赞")
    
    print(f"✓ 创建了 {len(likes)} 个测试点赞")
    return likes


def create_test_collections(users, blogs, count=300):
    """创建测试收藏"""
    print(f"开始创建 {count} 个测试收藏...")
    collections = []
    
    # 确保有博客
    if not blogs:
        print("警告：没有博客，无法创建收藏")
        return collections
    
    for i in range(count):
        user = random.choice(users)
        blog = random.choice(blogs)
        
        collection, created = Collection.objects.get_or_create(
            user=user,
            content_type='blog',
            content_id=blog.id
        )
        if created:
            collections.append(collection)
        
        if (i + 1) % 50 == 0:
            print(f"已创建 {i + 1}/{count} 个收藏")
    
    print(f"✓ 创建了 {len(collections)} 个测试收藏")
    return collections


def main():
    """主函数"""
    print("=" * 60)
    print("压力测试数据生成脚本")
    print("=" * 60)
    
    # 创建测试用户
    users = create_test_users(count=100)
    
    # 创建测试标签
    tags = create_test_tags(count=20)
    
    # 创建测试专栏
    columns = create_test_columns(users, count=30)
    
    # 创建测试博客
    blogs = create_test_blogs(users, columns, tags, count=200)
    
    # 创建测试动态
    dynamics = create_test_dynamics(users, blogs, count=150)
    
    # 创建测试评论
    comments = create_test_comments(users, blogs, count=300)
    
    # 创建测试点赞
    likes = create_test_likes(users, blogs, count=500)
    
    # 创建测试收藏
    collections = create_test_collections(users, blogs, count=300)
    
    print("\n" + "=" * 60)
    print("数据生成完成！")
    print("=" * 60)
    print(f"用户数: {User.objects.filter(username__startswith='testuser').count()}")
    print(f"标签数: {Tag.objects.count()}")
    print(f"专栏数: {Column.objects.count()}")
    print(f"博客数: {BlogPost.objects.count()}")
    print(f"动态数: {Dynamic.objects.count()}")
    print(f"评论数: {Comment.objects.count()}")
    print(f"点赞数: {Like.objects.count()}")
    print(f"收藏数: {Collection.objects.count()}")


if __name__ == '__main__':
    main()
