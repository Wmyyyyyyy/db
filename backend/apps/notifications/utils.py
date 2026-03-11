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
        'comment': '评论',
        'status': '动态',
    }
    
    # 链接映射（与前端路由匹配）
    link_map = {
        'blog': f'/blog/{content_id}',
        'comment': f'/blog/{content_id}',
        'status': f'/dynamics/{content_id}',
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
        'status': '动态',
    }
    
    # 链接映射（与前端路由匹配）
    link_map = {
        'blog': f'/blog/{content_id}',
        'status': f'/dynamics/{content_id}',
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


def create_sensitive_word_replaced_notification(recipient, content_type, content_title, content_id, replaced_words, replacement_log_id=None):
    """创建敏感词替换通知"""
    # 构建被替换的敏感词文本
    replaced_words_text = ', '.join([w['original'] if isinstance(w, dict) else w for w in replaced_words[:5]])
    if len(replaced_words) > 5:
        replaced_words_text += f" 等{len(replaced_words)}个"

    type_map = {
        'blog': '博客',
        'blog_title': '博客标题',
        'blog_content': '博客内容',
        'comment': '评论',
        'dynamic': '动态',
    }

    content_type_name = type_map.get(content_type, '内容')
    title = f'您的{content_type_name}包含敏感词已被替换'
    content = f'《{content_title}》中包含敏感词：{replaced_words_text}，已自动替换为****。'

    # 如果有替换日志ID，可以添加到链接中
    link = ''
    if content_type == 'blog' and content_id:
        link = f'/blog/{content_id}'
    elif content_type == 'comment' and content_id:
        link = f'/comment/{content_id}'

    # 可以添加申诉链接
    if replacement_log_id:
        content += f'\n如果您认为这是误判，可以提交申诉。'

    return create_notification(
        recipient=recipient,
        notification_type='sensitive_word_replaced',
        title=title,
        content=content,
        link=link,
        priority='normal'
    )


def create_appeal_submitted_notification(recipient, appeal_id, original_word):
    """创建申诉已提交通知"""
    title = f'您的申诉已提交'
    content = f'针对敏感词"{original_word}"的申诉已提交，请等待处理。'
    link = f'/appeals/{appeal_id}'

    return create_notification(
        recipient=recipient,
        notification_type='appeal_submitted',
        title=title,
        content=content,
        link=link,
        priority='normal'
    )


def create_appeal_processed_notification(recipient, appeal_id, original_word, status, review_note=''):
    """创建申诉处理结果通知"""
    status_map = {
        'approved': '通过',
        'rejected': '驳回',
        'withdrawn': '已撤回',
    }

    status_name = status_map.get(status, status)
    title = f'您的申诉处理结果：{status_name}'
    content = f'针对敏感词"{original_word}"的申诉已被{status_name}。'

    if review_note:
        content += f'\n审核意见：{review_note}'

    link = f'/appeals/{appeal_id}'

    return create_notification(
        recipient=recipient,
        notification_type='appeal_processed',
        title=title,
        content=content,
        link=link,
        priority='normal'
    )


def create_false_positive_report_notification(recipient, word, content_type, content_id):
    """创建误判报告通知（给管理员）"""
    title = f'收到误判报告：{word}'
    content = f'用户报告敏感词"{word}"为误判，内容类型：{content_type}，内容ID：{content_id}'
    link = f'/admin/sensitive-words/false-positives/'

    return create_notification(
        recipient=recipient,
        notification_type='false_positive_report',
        title=title,
        content=content,
        link=link,
        priority='high'
    )
