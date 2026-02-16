"""
Locust 压力测试 - 邮箱验证码和注册
"""
from locust import HttpUser, task, between, events
from locust.runners import MasterRunner
import random
import string

BASE_URL = "http://localhost:8000"

# 测试邮箱列表（使用测试邮箱域名）
TEST_EMAILS = [
    f"test{i}@example.com" for i in range(100)
]

# 验证码存储（模拟）
verification_codes = {}


class EmailVerificationUser(HttpUser):
    """邮箱验证码测试用户"""
    
    wait_time = between(1, 3)
    
    def on_start(self):
        """用户启动时初始化"""
        self.email = random.choice(TEST_EMAILS)
        self.username = f"testuser_{random.randint(10000, 99999)}"
        self.password = "Test123456"
    
    @task(3)
    def send_verification_code(self):
        """发送验证码"""
        response = self.client.post(
            "/api/v1/auth/send-verification-code/",
            json={
                "email": self.email
            },
            name="发送验证码"
        )
        
        # 记录验证码发送情况
        if response.status_code == 200:
            data = response.json()
            code = data.get("code")
            if code:
                verification_codes[self.email] = code
                events.request.fire(
                    request_type="verification_code_received",
                    name="验证码接收成功",
                    response_time=response.elapsed.total_seconds() * 1000,
                    response_length=len(response.content),
                    exception=None,
                    context={"email": self.email, "code": code}
                )
        elif response.status_code == 429:
            # 频率限制
            events.request.fire(
                request_type="rate_limit",
                name="触发频率限制",
                response_time=response.elapsed.total_seconds() * 1000,
                response_length=len(response.content),
                exception=None,
                context={"email": self.email}
            )
    
    @task(2)
    def register_with_code(self):
        """使用验证码注册"""
        # 检查是否有验证码
        code = verification_codes.get(self.email)
        if not code:
            code = "123456"  # 使用默认测试码
        
        response = self.client.post(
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
        
        if response.status_code == 201:
            events.request.fire(
                request_type="registration_success",
                name="注册成功",
                response_time=response.elapsed.total_seconds() * 1000,
                response_length=len(response.content),
                exception=None,
                context={"username": self.username, "email": self.email}
            )
    
    @task(1)
    def verify_code(self):
        """验证验证码"""
        code = verification_codes.get(self.email)
        if not code:
            code = "123456"
        
        response = self.client.post(
            "/api/v1/auth/verify-code/",
            json={
                "email": self.email,
                "code": code
            },
            name="验证验证码"
        )
    
    @task(1)
    def resend_verification_code(self):
        """重新发送验证码"""
        response = self.client.post(
            "/api/v1/auth/send-verification-code/",
            json={
                "email": self.email
            },
            name="重新发送验证码"
        )


class HighVolumeUser(HttpUser):
    """高并发用户 - 模拟大量用户同时发送验证码"""
    
    wait_time = between(0.5, 2)
    
    @task(10)
    def rapid_send_codes(self):
        """快速发送验证码 - 测试频率限制"""
        email = f"rapid{random.randint(1000, 9999)}@test.com"
        
        response = self.client.post(
            "/api/v1/auth/send-verification-code/",
            json={
                "email": email
            },
            name="快速发送验证码"
        )


def on_locust_test_stop(environment, **kwargs):
    """测试结束回调"""
    if isinstance(environment.runner, MasterRunner):
        print("\n" + "=" * 60)
        print("邮箱验证码压力测试完成")
        print("=" * 60)
        
        stats = environment.stats.total
        
        print(f"\n测试统计:")
        print(f"  总请求数: {stats.num_requests}")
        print(f"  失败请求数: {stats.num_failures}")
        print(f"  错误率: {stats.fail_ratio:.2%}")
        print(f"  平均响应时间: {stats.avg_response_time:.2f}ms")
        print(f"  95%响应时间: {stats.get_response_time_percentile(0.95):.2f}ms")
        print(f"  RPS: {stats.total_rps:.2f}")
        
        # 统计验证码相关
        print(f"\n验证码统计:")
        print(f"  成功接收验证码数: {len(verification_codes)}")
        
        print("=" * 60)


events.test_stop += on_locust_test_stop


if __name__ == "__main__":
    # 运行测试
    import locust
    
    # Web界面模式
    locust -f __file__, --host=BASE_URL, --users=100, --spawn-rate=10
