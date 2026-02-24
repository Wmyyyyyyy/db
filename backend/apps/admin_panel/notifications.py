"""
举报通知工具函数
"""
from django.core.mail import send_mail
from django.conf import settings


def notify_reporter_about_result(report):
    """
    通知举报者处理结果
    
    Args:
        report: 举报记录对象
    
    Returns:
        bool: 是否发送成功
    """
    try:
        # 获取举报者信息
        reporter = report.reporter
        
        # 构建通知内容
        subject = '您的举报已被处理'
        
        # 根据处理状态构建消息（兼容历史状态值）
        if report.status in ('resolved', 'processed'):
            status_text = '已处理'
        elif report.status in ('rejected', 'ignored'):
            status_text = '已驳回'
        elif report.status == 'reviewing':
            status_text = '处理中'
        else:
            status_text = report.status
        
        # 构建内容类型描述
        content_type_map = {
            'blog': '博客文章',
            'comment': '评论',
            'user': '用户',
            'column': '专栏',
            'dynamic': '动态',
        }
        content_type_text = content_type_map.get(report.content_type, '内容')
        
        message = f"""
尊敬的 {reporter.username}：

您好！

您于 {report.created_at.strftime('%Y-%m-%d %H:%M:%S')} 提交的举报已被处理。

举报内容：{content_type_text} (ID: {report.content_id})
举报原因：{report.reason}

处理状态：{status_text}
处理结果：{report.get_handle_result_display() if report.handle_result else '无'}
处理时间：{report.handled_at.strftime('%Y-%m-%d %H:%M:%S') if report.handled_at else '未知'}

感谢您对社区的贡献！

此致
社区管理团队
        """
        
        # TODO: 实际发送邮件
        # 在生产环境中，需要配置邮件服务器
        # send_mail(
        #     subject=subject,
        #     message=message,
        #     from_email=settings.DEFAULT_FROM_EMAIL,
        #     recipient_list=[reporter.email],
        #     fail_silently=False,
        # )
        
        # 目前只打印日志
        print(f"[通知] 向用户 {reporter.username} ({reporter.email}) 发送举报处理通知")
        print(f"[通知内容] {message}")
        
        # TODO: 也可以实现站内消息通知
        # 创建站内消息记录，用户登录后可以查看
        
        return True
        
    except Exception as e:
        print(f"发送举报处理通知失败: {str(e)}")
        return False


def notify_admin_about_feedback(feedback):
    """
    通知管理员收到新的反馈建议
    
    Args:
        feedback: 反馈建议对象
    
    Returns:
        bool: 是否发送成功
    """
    try:
        subject = f'收到新的反馈建议 - {feedback.get_type_display()}'
        
        message = f"""
尊敬的管理员：

您好！

系统收到了一条新的反馈建议。

反馈详情：
-----------------------------------------
反馈用户：{feedback.user.username if feedback.user else '匿名用户'}
联系邮箱：{feedback.email or '无'}
反馈类型：{feedback.get_type_display()}
提交时间：{feedback.created_at.strftime('%Y-%m-%d %H:%M:%S')}

反馈内容：
{feedback.content}
-----------------------------------------

请登录后台管理系统及时处理。

此致
系统通知
        """
        
        # 目标管理员邮箱
        admin_email = '1127606459@qq.com'
        
        # 实际发送邮件
        send_mail(
            subject=subject,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[admin_email],
            fail_silently=False,
        )
        
        print(f"[通知] 已向管理员发送反馈通知: {admin_email}")
        return True
        
    except Exception as e:
        print(f"发送管理员反馈通知失败: {str(e)}")
        return False


def notify_reporter_via_system_message(report):
    """
    通过站内消息通知举报者
    
    Args:
        report: 举报记录对象
    
    Returns:
        bool: 是否创建成功
    """
    try:
        # TODO: 实现站内消息系统
        # 这里需要创建一个消息模型来存储站内消息
        # 示例结构：
        # SystemMessage.objects.create(
        #     user=report.reporter,
        #     title='您的举报已被处理',
        #     content=f'您举报的{report.content_type}已被处理...',
        #     type='report_result',
        #     related_id=report.id,
        #     is_read=False
        # )
        
        print(f"[站内消息] 向用户 {report.reporter.username} 发送举报处理站内消息")
        return True
        
    except Exception as e:
        print(f"发送站内消息失败: {str(e)}")
        return False
