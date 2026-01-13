from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from django.shortcuts import get_object_or_404
from django.http import HttpResponse
from apps.common.response_utils import APIResponse
from apps.blogs.models import BlogPost
from apps.qa.models import Question
from apps.columns.models import Column
from apps.users.models import User
from .models import ShareRecord
from .serializers import ShareRecordSerializer
from .qrcode_utils import generate_qrcode, generate_share_qrcode


@api_view(['GET'])
@permission_classes([AllowAny])
def get_share_info(request, content_type, content_id):
    """获取分享信息（优化版）"""
    # 根据内容类型获取对象
    if content_type == 'blog' or content_type == 'dynamic':
        obj = get_object_or_404(BlogPost, id=content_id, status='published')
        
        # 优化标题
        title = obj.title
        if len(title) > 50:
            title = title[:50] + '...'
        
        # 优化描述
        if obj.summary:
            description = obj.summary
        else:
            # 从markdown内容中提取纯文本
            import re
            content = re.sub(r'[#*`\[\]()]', '', obj.content_markdown)
            description = content[:150]
        
        if len(description) > 150:
            description = description[:150] + '...'
        
        # 添加作者信息
        description = f'{description}\n\n作者：{obj.author.nickname or obj.author.username}'
        
        # 图片优先使用封面图
        image = obj.cover_image.url if obj.cover_image else ''
        
        # 分享文案
        share_text = f'【{title}】\n\n{description}\n\n来自静心启慧社区'
        
        url = f'/blogs/{content_id}'
        
    elif content_type == 'question':
        obj = get_object_or_404(Question, id=content_id)
        
        # 优化标题
        title = obj.title
        if len(title) > 50:
            title = title[:50] + '...'
        
        # 优化描述
        import re
        content = re.sub(r'[#*`\[\]()]', '', obj.content_markdown)
        description = content[:150]
        if len(description) > 150:
            description = description[:150] + '...'
        
        # 添加问题统计
        description = f'{description}\n\n{obj.answer_count}个回答 · {obj.view_count}次浏览'
        
        image = ''
        
        # 分享文案
        share_text = f'【问答】{title}\n\n{description}\n\n来自静心启慧社区'
        
        url = f'/questions/{content_id}'
        
    elif content_type == 'column':
        obj = get_object_or_404(Column, id=content_id)
        
        title = obj.name
        description = obj.description or '精彩专栏，值得关注'
        
        if len(description) > 150:
            description = description[:150] + '...'
        
        # 添加专栏统计
        description = f'{description}\n\n{obj.blog_count}篇文章 · {obj.subscriber_count}人订阅'
        
        image = obj.cover_image.url if obj.cover_image else ''
        
        # 分享文案
        share_text = f'【专栏】{title}\n\n{description}\n\n来自静心启慧社区'
        
        url = f'/columns/{content_id}'
        
    elif content_type == 'user':
        obj = get_object_or_404(User, id=content_id)
        
        title = f'{obj.nickname or obj.username}的主页'
        description = obj.bio or f'{obj.nickname or obj.username}在静心启慧社区分享知识与见解'
        
        if len(description) > 150:
            description = description[:150] + '...'
        
        image = obj.avatar.url if obj.avatar else ''
        
        # 分享文案
        share_text = f'【用户】{title}\n\n{description}\n\n来自静心启慧社区'
        
        url = f'/users/{content_id}'
    else:
        return APIResponse.error(message='不支持的内容类型', code=400)
    
    # 获取分享次数
    share_count = ShareRecord.objects.filter(
        content_type=content_type,
        content_id=content_id
    ).count()
    
    # 构建完整URL
    base_url = request.build_absolute_uri('/')[:-1]
    full_url = base_url + url
    
    # 生成二维码URL
    qrcode_url = f'{base_url}/api/v1/share/qrcode/{content_type}/{content_id}/'
    
    return APIResponse.success(data={
        'title': title,
        'description': description,
        'image': image,
        'url': full_url,
        'share_text': share_text,
        'qrcode_url': qrcode_url,
        'share_count': share_count,
        'platforms': {
            'wechat': {
                'name': '微信',
                'icon': 'wechat',
                'enabled': True
            },
            'weibo': {
                'name': '微博',
                'icon': 'weibo',
                'enabled': True
            },
            'qq': {
                'name': 'QQ',
                'icon': 'qq',
                'enabled': True
            },
            'link': {
                'name': '复制链接',
                'icon': 'link',
                'enabled': True
            }
        }
    })


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def record_share(request):
    """记录分享"""
    content_type = request.data.get('content_type')
    content_id = request.data.get('content_id')
    platform = request.data.get('platform')
    
    if not all([content_type, content_id, platform]):
        return APIResponse.error(message='缺少必要参数', code=400)
    
    # 验证内容类型
    valid_types = ['blog', 'question', 'column','dynamics', 'user']
    if content_type not in valid_types:
        return APIResponse.error(message='不支持的内容类型', code=400)
    
    # 验证平台
    valid_platforms = ['wechat', 'weibo', 'qq', 'link']
    if platform not in valid_platforms:
        return APIResponse.error(message='不支持的分享平台', code=400)
    
    # 创建分享记录
    share_record = ShareRecord.objects.create(
        user=request.user,
        content_type=content_type,
        content_id=content_id,
        platform=platform
    )
    
    return APIResponse.success(
        data=ShareRecordSerializer(share_record).data,
        message='分享记录成功'
    )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def my_share_records(request):
    """我的分享记录"""
    records = ShareRecord.objects.filter(user=request.user)[:50]
    serializer = ShareRecordSerializer(records, many=True)
    
    return APIResponse.success(data={
        'items': serializer.data,
        'total': records.count()
    })



@api_view(['GET'])
@permission_classes([AllowAny])
def generate_share_qrcode_view(request, content_type, content_id):
    """生成分享二维码"""
    # 根据内容类型获取对象
    title = ''
    description = ''
    
    if content_type == 'blog' or content_type == 'dynamics':
        obj = get_object_or_404(BlogPost, id=content_id, status='published')
        title = obj.title
        description = obj.summary or ''
    elif content_type == 'question':
        obj = get_object_or_404(Question, id=content_id)
        title = obj.title
        description = '问答'
    elif content_type == 'column':
        obj = get_object_or_404(Column, id=content_id)
        title = obj.name
        description = obj.description or ''
    elif content_type == 'user':
        obj = get_object_or_404(User, id=content_id)
        title = f'{obj.username}的主页'
        description = obj.bio or ''
    else:
        return HttpResponse('不支持的内容类型', status=400)
    
    # 构建完整URL
    base_url = request.build_absolute_uri('/')[:-1]
    if content_type == 'blog':
        url = f'{base_url}/blogs/{content_id}'
    elif content_type == 'question':
        url = f'{base_url}/questions/{content_id}'
    elif content_type == 'column':
        url = f'{base_url}/columns/{content_id}'
    elif content_type == 'user':
        url = f'{base_url}/users/{content_id}'
    
    # 生成二维码
    try:
        qr_buffer = generate_share_qrcode(url, title, description)
        
        # 返回图片
        response = HttpResponse(qr_buffer.getvalue(), content_type='image/png')
        response['Content-Disposition'] = f'inline; filename="qrcode_{content_type}_{content_id}.png"'
        return response
    except Exception as e:
        return HttpResponse(f'生成二维码失败: {str(e)}', status=500)


@api_view(['GET'])
@permission_classes([AllowAny])
def generate_simple_qrcode_view(request):
    """生成简单二维码"""
    url = request.query_params.get('url')
    
    if not url:
        return HttpResponse('缺少url参数', status=400)
    
    # 生成二维码
    try:
        qr_buffer = generate_qrcode(url)
        
        # 返回图片
        response = HttpResponse(qr_buffer.getvalue(), content_type='image/png')
        response['Content-Disposition'] = 'inline; filename="qrcode.png"'
        return response
    except Exception as e:
        return HttpResponse(f'生成二维码失败: {str(e)}', status=500)
