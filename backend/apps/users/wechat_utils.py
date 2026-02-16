"""
微信登录工具类
"""
import requests
import logging
from django.conf import settings

logger = logging.getLogger(__name__)


class WechatAuthError(Exception):
    """微信认证错误"""
    pass


class WechatAuth:
    """微信认证工具类"""
    
    # 小程序登录接口
    MINIPROGRAM_LOGIN_URL = 'https://api.weixin.qq.com/sns/jscode2session'
    
    @classmethod
    def get_session_info(cls, code):
        """
        通过code获取session信息
        
        Args:
            code: 小程序登录凭证
            
        Returns:
            dict: {
                'openid': 'xxx',
                'session_key': 'xxx',
                'unionid': 'xxx'  # 可选
            }
            
        Raises:
            WechatAuthError: 认证失败
        """
        # 检查配置
        appid = getattr(settings, 'WECHAT_MINIPROGRAM_APPID', '')
        secret = getattr(settings, 'WECHAT_MINIPROGRAM_SECRET', '')
        
        if not appid or not secret:
            logger.error('微信小程序配置未设置')
            raise WechatAuthError('微信登录功能未配置，请联系管理员')
        
        try:
            params = {
                'appid': appid,
                'secret': secret,
                'js_code': code,
                'grant_type': 'authorization_code'
            }
            
            logger.info(f'调用微信登录API: appid={appid[:8]}...')
            
            # 增加重试机制和更长的超时时间
            max_retries = 3
            timeout = 30  # 增加到30秒
            
            for attempt in range(max_retries):
                try:
                    response = requests.get(
                        cls.MINIPROGRAM_LOGIN_URL, 
                        params=params, 
                        timeout=timeout,
                        verify=True  # 验证SSL证书
                    )
                    
                    data = response.json()
                    logger.info(f'微信API响应: {data}')
                    
                    # 检查错误
                    if 'errcode' in data and data['errcode'] != 0:
                        error_msg = data.get('errmsg', '未知错误')
                        logger.error(f'微信登录失败: {error_msg}')
                        raise WechatAuthError(f'微信登录失败: {error_msg}')
                    
                    return {
                        'openid': data.get('openid'),
                        'session_key': data.get('session_key'),
                        'unionid': data.get('unionid')
                    }
                    
                except requests.Timeout:
                    logger.warning(f'微信API请求超时 (尝试 {attempt + 1}/{max_retries})')
                    if attempt == max_retries - 1:
                        raise WechatAuthError('微信服务响应超时，请稍后重试')
                    continue
                    
                except requests.ConnectionError as e:
                    logger.warning(f'微信API连接失败 (尝试 {attempt + 1}/{max_retries}): {str(e)}')
                    if attempt == max_retries - 1:
                        raise WechatAuthError('无法连接到微信服务器，请检查网络连接')
                    continue
            
        except requests.RequestException as e:
            logger.error(f'微信API请求失败: {str(e)}', exc_info=True)
            raise WechatAuthError(f'微信服务暂时不可用: {str(e)}')
    
    @classmethod
    def decrypt_user_info(cls, encrypted_data, iv, session_key):
        """
        解密用户信息
        
        Args:
            encrypted_data: 加密数据
            iv: 初始向量
            session_key: 会话密钥
            
        Returns:
            dict: 用户信息
        """
        from Crypto.Cipher import AES
        import base64
        import json
        
        try:
            session_key = base64.b64decode(session_key)
            encrypted_data = base64.b64decode(encrypted_data)
            iv = base64.b64decode(iv)
            
            cipher = AES.new(session_key, AES.MODE_CBC, iv)
            decrypted = cipher.decrypt(encrypted_data)
            
            # 去除padding
            decrypted = decrypted[:-decrypted[-1]]
            
            user_info = json.loads(decrypted.decode('utf-8'))
            return user_info
            
        except Exception as e:
            logger.error(f'解密用户信息失败: {str(e)}')
            raise WechatAuthError('解密用户信息失败')
