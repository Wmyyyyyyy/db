"""
自定义邮件后端，解决 Python 3.12 与 Django 3.2 SMTP_SSL 兼容性问题

Python 3.12 移除了 SMTP_SSL.__init__() 的 keyfile 和 certfile 参数，
而 Django 3.2 仍然传递这些参数，导致 TypeError。

此模块提供一个兼容的后端，过滤掉不支持的参数。
"""
import smtplib
import ssl
from django.core.mail.backends.smtp import EmailBackend as DjangoEmailBackend


class CompatibleEmailBackend(DjangoEmailBackend):
    """
    兼容 Python 3.12 的邮件后端
    
    重写 open 方法，避免传递 keyfile 和 certfile 参数
    """
    
    def open(self):
        """
        重写 open 方法，使用 SSL context 代替 keyfile/certfile 参数
        """
        if self.connection:
            return False
        
        connection_params = {}
        if self.timeout is not None:
            connection_params['timeout'] = self.timeout
        if self.local_hostname is not None:
            connection_params['local_hostname'] = self.local_hostname

        if self.use_ssl:
            ssl_context = ssl.create_default_context()
            if self.ssl_certfile:
                ssl_context.load_cert_chain(self.ssl_certfile, self.ssl_keyfile)
            connection_params['context'] = ssl_context
            try:
                self.connection = smtplib.SMTP_SSL(
                    self.host, self.port, **connection_params
                )
            except Exception:
                if not self.fail_silently:
                    raise
        else:
            try:
                self.connection = smtplib.SMTP(
                    self.host, self.port, **connection_params
                )
            except Exception:
                if not self.fail_silently:
                    raise
            else:
                if self.use_tls:
                    self.connection.ehlo()
                    self.connection.starttls()
                    self.connection.ehlo()

        if self.username and self.password:
            self.connection.login(self.username, self.password)
        
        return True
