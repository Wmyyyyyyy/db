"""
自定义邮件后端，解决 Python 3.12 与 Django 3.2 SMTP_SSL 兼容性问题

Python 3.12 移除了 SMTP_SSL.__init__() 的 keyfile 和 certfile 参数，
而 Django 3.2 仍然传递这些参数，导致 TypeError。

此模块提供一个兼容的后端，过滤掉不支持的参数。
"""
import smtplib
from django.core.mail.backends.smtp import EmailBackend as DjangoEmailBackend


class CompatibleEmailBackend(DjangoEmailBackend):
    """
    兼容 Python 3.12 的邮件后端
    
    重写 _open_ssl_connection 方法，避免传递 keyfile 和 certfile 参数
    """
    
    def _open_ssl_connection(self):
        """
        使用 SSL 建立连接，但不传递 keyfile 和 certfile 参数
        """
        import ssl
        
        ssl_context = ssl.create_default_context()
        
        if self.ssl_certfile:
            ssl_context.load_cert_chain(self.ssl_certfile, self.ssl_keyfile)
        
        self.connection = smtplib.SMTP_SSL(
            self.host,
            self.port,
            local_hostname=self.local_hostname,
            timeout=self.timeout,
            context=ssl_context
        )
