"""
Locust 压力测试 - 邮箱验证码和注册
"""
from locust import HttpUser, task, between
import random

BASE_URL = "http://localhost:8000"

TEST_EMAILS = [f"test{i}@example.com" for i in range(100)]
verification_codes = {}


class EmailVerificationUser(HttpUser):
    wait_time = between(1, 3)
    
    def on_start(self):
        self.email = random.choice(TEST_EMAILS)
        self.username = f"testuser_{random.randint(10000, 99999)}"
        self.password = "Test123456"
    
    @task(3)
    def send_verification_code(self):
        response = self.client.post(
            "/api/v1/auth/send-verification-code/",
            json={"email": self.email},
            name="发送验证码"
        )
        
        if response.status_code == 200:
            data = response.json()
            code = data.get("code")
            if code:
                verification_codes[self.email] = code
    
    @task(2)
    def register_with_code(self):
        code = verification_codes.get(self.email)
        if not code:
            code = "123456"
        
        self.client.post(
            "/api/v1/auth/register/",
            json={
                "username": self.username,
                "email": self.email,
                "password": self.password,
                "password_confirm": self.password,
                "verification_code": code
            },
            name="注册账号"
        )
