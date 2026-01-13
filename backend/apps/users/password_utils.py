"""
密码加密工具
使用bcrypt进行密码哈希和验证
"""

import bcrypt


class PasswordUtils:
    """密码加密工具类"""
    
    @staticmethod
    def hash_password(password):
        """
        对密码进行哈希加密
        
        Args:
            password: 明文密码字符串
            
        Returns:
            str: 哈希后的密码字符串
        """
        # 生成salt并哈希密码
        password_bytes = password.encode('utf-8')
        salt = bcrypt.gensalt()
        hashed = bcrypt.hashpw(password_bytes, salt)
        
        # 返回字符串形式
        return hashed.decode('utf-8')
    
    @staticmethod
    def verify_password(password, password_hash):
        """
        验证密码是否正确
        
        Args:
            password: 明文密码字符串
            password_hash: 哈希后的密码字符串
            
        Returns:
            bool: 如果密码正确返回True，否则返回False
        """
        try:
            password_bytes = password.encode('utf-8')
            hash_bytes = password_hash.encode('utf-8')
            return bcrypt.checkpw(password_bytes, hash_bytes)
        except Exception:
            return False
