"""通知工具函数"""
from .models import Notification


def create_notification(recipient, notification_type, title, content, link='', sender=None, priority='normal'):
    """
    创建通知
    
    Args:
        recipient: 接收者用户对象
        notification_type: 通知类型
        title: 通知标题
        content: 通知内容
        link: 跳转链接
        sender: 发送者用户对象（可选）
        priority: 优先级（low/normal/high）
    
    Returns:
        Notification对象
    """
    notification = Notification.objects.create(
        recipient=recipient,
        sender=sender,
        notification_type=notification_type,
        title=title,
        content=content,
        link=link,
        priority=priority
    )
    return notification


def create_like_notification(recipient, sender, content_type, content_title, content_id):
    """创建点赞通知"""
    type_map = {
        'blog': '博客',
        'question': '问题',
        'answer': '回答',
        'comment': '评论'
    }
    
    # 链接映射（与前端路由匹配）
    link_map = {
        'blog': f'/blog/{content_id}',
        'question': f'/qa/{content_id}',
        'answer': f'/qa/{content_id}',  # 回答跳转到问题详情
        'comment': f'/blog/{content_id}'  # 评论跳转到对应内容
    }
    
    content_type_name = type_map.get(content_type, '内容')
    title = f'{sender.username} 点赞了你的{content_type_name}'
    content = f'《{content_title}》'
    link = link_map.get(content_type, '')
    
    return create_notification(
        recipient=recipient,
        sender=sender,
        notification_type='like',
        title=title,
        content=content,
        link=link,
        priority='low'
    )


def create_comment_notification(recipient, sender, content_type, content_title, content_id):
    """创建评论通知"""
    type_map = {
        'blog': '博客',
        'question': '问题',
        'answer': '回答'
    }
    
    # 链接映射（与前端路由匹配）
    link_map = {
        'blog': f'/blog/{content_id}',
        'question': f'/qa/{content_id}',
        'answer': f'/qa/{content_id}'
    }
    
    content_type_name = type_map.get(content_type, '内容')
    title = f'{sender.username} 评论了你的{content_type_name}'
    content = f'《{content_title}》'
    link = link_map.get(content_type, '')
    
    return create_notification(
        recipient=recipient,
        sender=sender,
        notification_type='comment',
        title=title,
        content=content,
        link=link,
        priority='normal'
    )


def create_reply_notification(recipient, sender, comment_content, content_type, content_id):
    """创建回复通知"""
    title = f'{sender.username} 回复了你的评论'
    content = comment_content[:100]  # 截取前100个字符
    
    # 链接映射（与前端路由匹配）
    link_map = {
        'blog': f'/blog/{content_id}',
        'question': f'/qa/{content_id}',
        'answer': f'/qa/{content_id}',
        'dynamic': f'/dynamics/{content_id}'
    }
    
    link = link_map.get(content_type, '')
    
    return create_notification(
        recipient=recipient,
        sender=sender,
        notification_type='reply',
        title=title,
        content=content,
        link=link,
        priority='normal'
    )


def create_answer_notification(recipient, sender, question_title, question_id):
    """创建回答通知"""
    title = f'{sender.username} 回答了你的问题'
    content = f'《{question_title}》'
    link = f'/qa/{question_id}'  # 修正为前端路由格式
    
    return create_notification(
        recipient=recipient,
        sender=sender,
        notification_type='answer',
        title=title,
        content=content,
        link=link,
        priority='normal'
    )


def create_follow_notification(recipient, sender):
    """创建关注通知"""
    title = f'{sender.username} 关注了你'
    content = ''
    link = f'/user/{sender.id}'  # 修正为前端路由格式
    
    return create_notification(
        recipient=recipient,
        sender=sender,
        notification_type='follow',
        title=title,
        content=content,
        link=link,
        priority='normal'
    )


def create_subscribe_notification(recipient, column_name, blog_title, blog_id):
    """创建订阅更新通知"""
    title = f'你订阅的专栏《{column_name}》有新内容'
    content = f'《{blog_title}》'
    link = f'/blog/{blog_id}'  # 修正为前端路由格式
    
    return create_notification(
        recipient=recipient,
        notification_type='subscribe',
        title=title,
        content=content,
        link=link,
        priority='normal'
    )


def create_system_notification(recipient, title, content, link=''):
    """创建系统通知"""
    return create_notification(
        recipient=recipient,
        notification_type='system',
        title=title,
        content=content,
        link=link,
        priority='high'
    )


def create_audit_notification(recipient, content_type, content_title, status, reason=''):
    """创建审核通知"""
    type_map = {
        'blog': '博客',
        'question': '问题',
        'answer': '回答',
        'comment': '评论'
    }
    
    status_map = {
        'approved': '已通过',
        'rejected': '未通过'
    }
    
    content_type_name = type_map.get(content_type, '内容')
    status_name = status_map.get(status, status)
    
    title = f'你的{content_type_name}审核{status_name}'
    content = f'《{content_title}》'
    if reason:
        content += f'\n原因：{reason}'
    
    return create_notification(
        recipient=recipient,
        notification_type='audit',
        title=title,
        content=content,
        priority='high'
    )
