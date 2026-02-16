"""
Locust 压力测试脚本
"""
import random
import time
from locust import HttpUser, task, between, events
from locust.runners import MasterRunner

# 测试账号信息
TEST_USERNAME = "q5879968"
TEST_PASSWORD = "q5879968"

BASE_URL = "http://localhost:8000"


class BlogUser(HttpUser):
    """博客系统用户行为模拟"""
    
    wait_time = between(1, 5)
    host = BASE_URL
    
    def on_start(self):
        """用户启动时登录"""
        self.client.verify = False
        self.login()
    
    def login(self):
        """登录获取Token"""
        response = self.client.post(
            "/api/v1/auth/login/",
            json={
                "username": TEST_USERNAME,
                "password": TEST_PASSWORD
            },
            name="登录"
        )
        
        if response.status_code == 200:
            data = response.json()
            self.token = data.get("access")
            if self.token:
                self.client.headers.update({
                    "Authorization": f"Bearer {self.token}"
                })
        else:
            print(f"登录失败: {response.text}")
    
    @task(5)
    def view_blogs(self):
        """浏览博客列表"""
        self.client.get("/api/v1/blogs/", name="浏览博客列表")
    
    @task(3)
    def view_blog_detail(self):
        """浏览博客详情"""
        self.client.get("/api/v1/blogs/", name="获取博客列表")
        response = self.client.get("/api/v1/blogs/", name="获取博客列表")
        if response.status_code == 200:
            blogs = response.json().get("results", [])
            if blogs:
                blog_id = random.choice(blogs).get("id")
                self.client.get(
                    f"/api/v1/blogs/{blog_id}/",
                    name="浏览博客详情"
                )
    
    @task(2)
    def view_columns(self):
        """浏览专栏"""
        self.client.get("/api/v1/columns/", name="浏览专栏列表")
    
    @task(2)
    def view_dynamics(self):
        """浏览动态"""
        self.client.get("/api/v1/dynamics/", name="浏览动态列表")
    
    @task(1)
    def view_hot_tags(self):
        """浏览热门标签"""
        self.client.get("/api/v1/tags/hot/", name="浏览热门标签")
    
    @task(1)
    def view_hot_keywords(self):
        """浏览热门搜索词"""
        self.client.get("/api/v1/search/hot-keywords/", name="浏览热门搜索")
    
    @task(1)
    def search_blogs(self):
        """搜索博客"""
        keywords = ["技术", "生活", "学习", "分享", "随笔"]
        keyword = random.choice(keywords)
        self.client.get(
            f"/api/v1/blogs/?search={keyword}",
            name="搜索博客"
        )
    
    @task(1)
    def create_blog(self):
        """创建博客"""
        content = f"""
        # 测试博客标题 {random.randint(1000, 9999)}
        
        这是测试博客的内容，用于压力测试。
        
        ## 子标题
        
        这里是一些测试内容。
        """
        
        self.client.post(
            "/api/v1/blogs/",
            json={
                "title": f"测试博客 {random.randint(1000, 9999)}",
                "content_markdown": content,
                "status": "published"
            },
            name="创建博客"
        )
    
    @task(1)
    def create_dynamic(self):
        """创建动态"""
        content = f"这是测试动态内容 {random.randint(1000, 9999)}"
        
        self.client.post(
            "/api/v1/dynamics/",
            json={
                "content_type": "status",
                "content": content
            },
            name="创建动态"
        )
    
    @task(1)
    def like_blog(self):
        """点赞博客"""
        response = self.client.get("/api/v1/blogs/", name="获取博客列表")
        if response.status_code == 200:
            blogs = response.json().get("results", [])
            if blogs:
                blog_id = random.choice(blogs).get("id")
                self.client.post(
                    f"/api/v1/interactions/likes/",
                    json={"blog": blog_id},
                    name="点赞博客"
                )


class ReadUser(HttpUser):
    """只读用户 - 模拟浏览行为"""
    
    wait_time = between(2, 6)
    host = BASE_URL
    
    def on_start(self):
        self.client.verify = False
    
    @task(8)
    def view_blogs(self):
        self.client.get("/api/v1/blogs/", name="浏览博客列表")
    
    @task(5)
    def view_columns(self):
        self.client.get("/api/v1/columns/", name="浏览专栏列表")
    
    @task(5)
    def view_dynamics(self):
        self.client.get("/api/v1/dynamics/", name="浏览动态列表")
    
    @task(2)
    def search_content(self):
        keywords = ["技术", "博客", "专栏"]
        keyword = random.choice(keywords)
        self.client.get(
            f"/api/v1/blogs/?search={keyword}",
            name="搜索内容"
        )


class WriteUser(HttpUser):
    """写作用户 - 模拟发布行为"""
    
    wait_time = between(5, 15)
    host = BASE_URL
    
    def on_start(self):
        self.client.verify = False
        self.login()
    
    def login(self):
        response = self.client.post(
            "/api/v1/auth/login/",
            json={
                "username": TEST_USERNAME,
                "password": TEST_PASSWORD
            },
            name="登录"
        )
        
        if response.status_code == 200:
            data = response.json()
            self.token = data.get("access")
            if self.token:
                self.client.headers.update({
                    "Authorization": f"Bearer {self.token}"
                })
    
    @task(5)
    def create_blog(self):
        content = f"""
        # 压力测试博客 {random.randint(1000, 9999)}
        
        这是压力测试创建的博客内容。
        """
        
        self.client.post(
            "/api/v1/blogs/",
            json={
                "title": f"压力测试博客 {random.randint(1000, 9999)}",
                "content_markdown": content,
                "status": "published"
            },
            name="创建博客"
        )
    
    @task(3)
    def create_dynamic(self):
        content = f"压力测试动态 {random.randint(1000, 9999)}"
        
        self.client.post(
            "/api/v1/dynamics/",
            json={
                "content_type": "status",
                "content": content
            },
            name="创建动态"
        )
    
    @task(2)
    def like_content(self):
        response = self.client.get("/api/v1/blogs/", name="获取博客列表")
        if response.status_code == 200:
            blogs = response.json().get("results", [])
            if blogs:
                blog_id = random.choice(blogs).get("id")
                self.client.post(
                    f"/api/v1/interactions/likes/",
                    json={"blog": blog_id},
                    name="点赞内容"
                )


def on_locust_test_stop(environment, **kwargs):
    """测试结束时的回调"""
    if isinstance(environment.runner, MasterRunner):
        print("\n" + "=" * 60)
        print("压力测试完成")
        print("=" * 60)
        print(f"总请求数: {environment.stats.total.num_requests}")
        print(f"失败请求数: {environment.stats.total.num_failures}")
        print(f"平均响应时间: {environment.stats.total.avg_response_time}ms")
        print(f"95%响应时间: {environment.stats.total.get_response_time_percentile(0.95)}ms")
        print(f"RPS: {environment.stats.total.total_rps}")
        print("=" * 60)


events.test_stop += on_locust_test_stop
