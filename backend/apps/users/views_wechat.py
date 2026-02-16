"""
微信登录相关视图
"""
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework import status
from django.db import transaction
from django.conf import settings
from apps.common.response_utils import APIResponse
from apps.users.models import User
from apps.users.models_wechat import WechatUser
from apps.users.wechat_utils import WechatAuth, WechatAuthError
from apps.users.jwt_utils import JWTUtils
from apps.users.password_utils import PasswordUtils
import logging

logger = logging.getLogger(__name__)


@api_view(['GET'])
@permission_classes([AllowAny])
def wechat_config_test(request):
    """测试微信配置"""
    return APIResponse.success(data={
        'appid': getattr(settings, 'WECHAT_MINIPROGRAM_APPID', 'NOT_SET'),
        'secret_set': bool(getattr(settings, 'WECHAT_MINIPROGRAM_SECRET', '')),
        'debug': settings.DEBUG
    })


@api_view(['POST'])
@permission_classes([AllowAny])
def wechat_login(request):
    """
    微信小程序登录
    
    请求参数:
        code: 小程序登录凭证
        user_info: 用户信息（可选，用于首次登录）
            - nickname: 昵称
            - avatar_url: 头像
    
    响应:
        - is_new: 是否新用户
        - need_bind: 是否需要绑定账号
        - token: JWT令牌
        - user: 用户信息
    """
    code = request.data.get('code')
    user_info = request.data.get('user_info', {})
    
    if not code:
        return APIResponse.error(message='缺少登录凭证', code=400)
    
    # 开发环境特殊处理
    if settings.DEBUG and code == 'test_code_for_development':
        # 创建测试用户
        test_openid = 'test_openid_12345'
        
        # 查找或创建测试用户
        wechat_user = WechatUser.objects.filter(
            openid=test_openid,
            platform='miniprogram'
        ).select_related('user').first()
        
        if not wechat_user:
            # 创建测试用户
            with transaction.atomic():
                user = User.objects.create(
                    username=f'test_user_{test_openid[:8]}',
                    email=f'{test_openid}@test.com',
                    password_hash=PasswordUtils.hash_password('test_password'),
                    nickname='测试用户',
                    role='user',
                    status='active'
                )
                
                wechat_user = WechatUser.objects.create(
                    user=user,
                    platform='miniprogram',
                    openid=test_openid,
                    session_key='test_session_key',
                    nickname='测试用户'
                )
        
        user = wechat_user.user
        token = JWTUtils.generate_token(user.id, user.username, user.role)
        
        from apps.users.serializers import UserSerializer
        return APIResponse.success(data={
            'is_new': False,
            'need_bind': False,
            'token': token,
            'user': UserSerializer(user).data
        })
    
    try:
        # 1. 获取微信session信息
        session_info = WechatAuth.get_session_info(code)
        openid = session_info['openid']
        session_key = session_info['session_key']
        unionid = session_info.get('unionid')
        
        # 2. 查找是否已绑定用户
        wechat_user = WechatUser.objects.filter(
            openid=openid,
            platform='miniprogram'
        ).select_related('user').first()
        
        if wechat_user:
            # 已绑定，直接登录
            user = wechat_user.user
            
            # 更新session_key
            wechat_user.session_key = session_key
            if unionid:
                wechat_user.unionid = unionid
            wechat_user.save()
            
            # 生成token
            token = JWTUtils.generate_token(
                user.id,
                user.username,
                user.role
            )
            
            from apps.users.serializers import UserSerializer
            return APIResponse.success(data={
                'is_new': False,
                'need_bind': False,
                'token': token,
                'user': UserSerializer(user).data
            })
        
        else:
            # 未绑定，创建新用户
            with transaction.atomic():
                # 生成唯一用户名
                username = f'wx_{openid[:16]}'
                email = f'{openid}@wechat.temp'
                
                # 创建用户
                user = User.objects.create(
                    username=username,
                    email=email,
                    password_hash=PasswordUtils.hash_password(openid),  # 临时密码
                    nickname=user_info.get('nickname', f'微信用户{openid[:8]}'),
                    avatar_url=user_info.get('avatar_url'),
                    role='user',
                    status='active'
                )
                
                # 创建微信绑定
                WechatUser.objects.create(
                    user=user,
                    platform='miniprogram',
                    openid=openid,
                    unionid=unionid,
                    session_key=session_key,
                    nickname=user_info.get('nickname'),
                    avatar_url=user_info.get('avatar_url')
                )
                
                # 生成token
                token = JWTUtils.generate_token(
                    user.id,
                    user.username,
                    user.role
                )
                
                from apps.users.serializers import UserSerializer
                return APIResponse.success(data={
                    'is_new': True,
                    'need_bind': True,  # 新用户建议绑定账号
                    'token': token,
                    'user': UserSerializer(user).data
                })
    
    except WechatAuthError as e:
        return APIResponse.error(message=str(e), code=400)
    except Exception as e:
        logger.error(f'微信登录失败: {str(e)}')
        return APIResponse.error(message='登录失败，请稍后重试', code=500)



@api_view(['POST'])
def bind_account(request):
    """
    绑定已有账号
    
    请求参数:
        username: 用户名
        password: 密码
    
    响应:
        - success: 是否成功
        - token: 新的JWT令牌
        - user: 用户信息
    """
    username = request.data.get('username')
    password = request.data.get('password')
    
    if not username or not password:
        return APIResponse.error(message='用户名和密码不能为空', code=400)
    
    try:
        # 1. 验证账号密码
        target_user = User.objects.filter(username=username).first()
        if not target_user:
            return APIResponse.error(message='用户名或密码错误', code=401)
        
        if not PasswordUtils.verify_password(password, target_user.password_hash):
            return APIResponse.error(message='用户名或密码错误', code=401)
        
        # 2. 获取当前微信用户
        current_user = request.user
        wechat_user = WechatUser.objects.filter(
            user=current_user,
            platform='miniprogram'
        ).first()
        
        if not wechat_user:
            return APIResponse.error(message='未找到微信绑定信息', code=400)
        
        # 3. 检查目标账号是否已绑定微信
        existing_binding = WechatUser.objects.filter(
            user=target_user,
            platform='miniprogram'
        ).first()
        
        if existing_binding:
            return APIResponse.error(message='该账号已绑定其他微信', code=400)
        
        # 4. 转移绑定
        with transaction.atomic():
            # 保存临时用户ID
            temp_user_id = current_user.id
            temp_user_email = current_user.email
            
            # 更新微信绑定到目标用户
            wechat_user.user = target_user
            wechat_user.save()
            
            # 删除临时用户（如果是临时创建的）
            if temp_user_email.endswith('@wechat.temp'):
                User.objects.filter(id=temp_user_id).delete()
            
            # 生成新token（使用目标用户信息）
            token = JWTUtils.generate_token(
                target_user.id,
                target_user.username,
                target_user.role
            )
            
            from apps.users.serializers import UserSerializer
            return APIResponse.success(data={
                'success': True,
                'token': token,
                'user': UserSerializer(target_user).data
            }, message='绑定成功')
    
    except Exception as e:
        logger.error(f'绑定账号失败: {str(e)}', exc_info=True)
        return APIResponse.error(message='绑定失败，请稍后重试', code=500)


@api_view(['POST'])
def unbind_wechat(request):
    """
    解绑微信
    
    请求参数:
        password: 密码（验证身份）
    
    响应:
        - success: 是否成功
    """
    password = request.data.get('password')
    
    if not password:
        return APIResponse.error(message='请输入密码', code=400)
    
    user = request.user
    
    # 验证密码
    if not PasswordUtils.verify_password(password, user.password_hash):
        return APIResponse.error(message='密码错误', code=401)
    
    # 检查是否绑定了微信
    wechat_user = WechatUser.objects.filter(
        user=user,
        platform='miniprogram'
    ).first()
    
    if not wechat_user:
        return APIResponse.error(message='未绑定微信', code=400)
    
    # 解绑
    wechat_user.delete()
    
    return APIResponse.success(
        data={'success': True},
        message='解绑成功'
    )


@api_view(['GET'])
def wechat_binding_status(request):
    """
    获取微信绑定状态
    
    响应:
        - is_bound: 是否已绑定
        - wechat_info: 微信信息（如果已绑定）
    """
    user = request.user
    
    wechat_user = WechatUser.objects.filter(
        user=user,
        platform='miniprogram'
    ).first()
    
    if wechat_user:
        return APIResponse.success(data={
            'is_bound': True,
            'wechat_info': {
                'nickname': wechat_user.nickname,
                'avatar_url': wechat_user.avatar_url,
                'bound_at': wechat_user.created_at.isoformat()
            }
        })
    else:
        return APIResponse.success(data={
            'is_bound': False,
            'wechat_info': None
        })
