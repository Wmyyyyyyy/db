---
inclusion: always
---

# 测试指南

## 测试原则

### 核心原则

1. **测试应该快速运行**
   - 单元测试应在毫秒级完成
   - 避免在测试中使用真实的外部服务

2. **测试应该独立**
   - 每个测试应该能够独立运行
   - 测试之间不应该有依赖关系
   - 使用fixtures提供测试数据

3. **测试应该可重复**
   - 相同的测试应该产生相同的结果
   - 避免依赖时间、随机数等不确定因素

4. **测试应该有意义**
   - 测试核心业务逻辑
   - 不要为了覆盖率而测试

## 后端测试（Python/Django）

### 测试框架

- **pytest**: 主要测试框架
- **pytest-django**: Django集成
- **pytest-cov**: 代码覆盖率

### 测试文件组织

```
apps/
├── users/
│   ├── models.py
│   ├── views.py
│   ├── serializers.py
│   ├── tests.py              # 模型测试
│   └── test_authentication.py # 认证功能测试
```

### 运行测试

```bash
# 运行所有测试
pytest

# 运行特定模块的测试
pytest apps/users/

# 运行特定测试文件
pytest apps/users/test_authentication.py

# 运行特定测试类
pytest apps/users/test_authentication.py::TestLoginView

# 运行特定测试函数
pytest apps/users/test_authentication.py::TestLoginView::test_login_success

# 显示详细输出
pytest -v

# 显示打印输出
pytest -s

# 生成覆盖率报告
pytest --cov=apps --cov-report=html
```

### 测试配置

**pytest.ini**
```ini
[pytest]
DJANGO_SETTINGS_MODULE = config.settings.test
python_files = tests.py test_*.py *_tests.py
python_classes = Test*
python_functions = test_*
addopts = 
    --verbose
    --strict-markers
    --tb=short
    --disable-warnings
testpaths = apps
markers =
    django_db: mark test as requiring database access
```

**config/settings/test.py**
```python
from .base import *

# 使用内存数据库
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.sqlite3',
        'NAME': ':memory:',
    }
}

# 使用内存缓存
CACHES = {
    'default': {
        'BACKEND': 'django.core.cache.backends.locmem.LocMemCache',
        'LOCATION': 'unique-snowflake',
    }
}

# 禁用调试
DEBUG = False
```

### Fixtures

**conftest.py**
```python
import pytest
from apps.users.models import User
from apps.users.password_utils import PasswordUtils

@pytest.fixture
def test_user(db):
    """创建测试用户"""
    user = User.objects.create(
        username='testuser',
        email='test@example.com',
        password_hash=PasswordUtils.hash_password('testpass123'),
        role='user',
        status='active'
    )
    return user

@pytest.fixture
def admin_user(db):
    """创建管理员用户"""
    user = User.objects.create(
        username='admin',
        email='admin@example.com',
        password_hash=PasswordUtils.hash_password('adminpass123'),
        role='admin',
        status='active'
    )
    return user

@pytest.fixture
def api_client():
    """API客户端"""
    from rest_framework.test import APIClient
    return APIClient()

@pytest.fixture
def authenticated_client(api_client, test_user):
    """已认证的API客户端"""
    from apps.users.jwt_utils import JWTUtils
    token = JWTUtils.generate_token(test_user.id, test_user.username, test_user.role)
    api_client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
    return api_client
```

### 测试示例

#### 模型测试

```python
import pytest
from apps.users.models import User

@pytest.mark.django_db
class TestUserModel:
    """用户模型测试"""
    
    def test_create_user(self):
        """测试创建用户"""
        user = User.objects.create(
            username='testuser',
            email='test@example.com',
            password_hash='hashed_password',
            role='user'
        )
        
        assert user.id is not None
        assert user.username == 'testuser'
        assert user.role == 'user'
        assert user.status == 'active'
        assert user.is_authenticated is True
    
    def test_username_unique(self):
        """测试用户名唯一性"""
        User.objects.create(
            username='testuser',
            email='test1@example.com',
            password_hash='hash1'
        )
        
        with pytest.raises(Exception):
            User.objects.create(
                username='testuser',
                email='test2@example.com',
                password_hash='hash2'
            )
```

#### API测试

```python
import pytest
from rest_framework import status

@pytest.mark.django_db
class TestBlogAPI:
    """博客API测试"""
    
    def test_list_blogs(self, api_client):
        """测试获取博客列表"""
        response = api_client.get('/api/v1/blogs/')
        
        assert response.status_code == status.HTTP_200_OK
        assert 'data' in response.data
        assert 'items' in response.data['data']
    
    def test_create_blog_requires_auth(self, api_client):
        """测试创建博客需要认证"""
        data = {
            'title': 'Test Blog',
            'content_markdown': 'Test content'
        }
        response = api_client.post('/api/v1/blogs/', data)
        
        assert response.status_code == status.HTTP_401_UNAUTHORIZED
    
    def test_create_blog_success(self, authenticated_client):
        """测试成功创建博客"""
        data = {
            'title': 'Test Blog',
            'content_markdown': 'Test content',
            'summary': 'Test summary'
        }
        response = authenticated_client.post('/api/v1/blogs/', data)
        
        assert response.status_code == status.HTTP_201_CREATED
        assert response.data['data']['title'] == 'Test Blog'
```

#### 工具函数测试

```python
import pytest
from apps.users.password_utils import PasswordUtils

class TestPasswordUtils:
    """密码工具测试"""
    
    def test_hash_password(self):
        """测试密码哈希"""
        password = 'testpassword123'
        hashed = PasswordUtils.hash_password(password)
        
        assert hashed != password
        assert isinstance(hashed, str)
        assert len(hashed) > 0
    
    def test_verify_correct_password(self):
        """测试验证正确密码"""
        password = 'testpassword123'
        hashed = PasswordUtils.hash_password(password)
        
        assert PasswordUtils.verify_password(password, hashed) is True
    
    def test_verify_incorrect_password(self):
        """测试验证错误密码"""
        password = 'testpassword123'
        wrong_password = 'wrongpassword'
        hashed = PasswordUtils.hash_password(password)
        
        assert PasswordUtils.verify_password(wrong_password, hashed) is False
```

### 测试最佳实践

1. **使用描述性的测试名称**
   ```python
   # 好的命名
   def test_login_with_valid_credentials_returns_token(self):
       pass
   
   # 不好的命名
   def test_login(self):
       pass
   ```

2. **遵循AAA模式**
   - Arrange（准备）：设置测试数据
   - Act（执行）：执行被测试的操作
   - Assert（断言）：验证结果
   
   ```python
   def test_create_blog(self, authenticated_client):
       # Arrange
       data = {'title': 'Test', 'content': 'Content'}
       
       # Act
       response = authenticated_client.post('/api/v1/blogs/', data)
       
       # Assert
       assert response.status_code == 201
       assert response.data['title'] == 'Test'
   ```

3. **一个测试只测试一件事**
   ```python
   # 好的做法
   def test_user_creation(self):
       user = create_user()
       assert user.id is not None
   
   def test_user_default_role(self):
       user = create_user()
       assert user.role == 'user'
   
   # 不好的做法
   def test_user(self):
       user = create_user()
       assert user.id is not None
       assert user.role == 'user'
       assert user.status == 'active'
       # ... 太多断言
   ```

4. **使用参数化测试**
   ```python
   @pytest.mark.parametrize('username,email,expected', [
       ('user1', 'user1@test.com', True),
       ('user2', 'user2@test.com', True),
       ('', 'invalid@test.com', False),
       ('user3', 'invalid-email', False),
   ])
   def test_user_validation(self, username, email, expected):
       result = validate_user(username, email)
       assert result == expected
   ```

5. **模拟外部依赖**
   ```python
   from unittest.mock import patch, Mock
   
   @patch('apps.users.views.send_email')
   def test_registration_sends_email(self, mock_send_email):
       # 测试注册时发送邮件
       register_user('test@example.com')
       
       mock_send_email.assert_called_once()
   ```

## 前端测试（Vue/Vitest）

### 测试框架

- **Vitest**: 测试框架
- **@vue/test-utils**: Vue组件测试工具
- **happy-dom**: DOM环境模拟

### 测试文件组织

```
src/
├── components/
│   ├── BlogCard.vue
│   └── BlogCard.test.js
├── utils/
│   ├── request.js
│   └── request.test.js
└── stores/
    ├── auth.js
    └── auth.test.js
```

### 运行测试

```bash
# 运行所有测试
npm run test

# 运行测试并监听变化
npm run test:watch

# 生成覆盖率报告
npm run test:coverage
```

### 组件测试示例

```javascript
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import BlogCard from './BlogCard.vue'

describe('BlogCard', () => {
  it('renders blog title', () => {
    const wrapper = mount(BlogCard, {
      props: {
        blog: {
          id: 1,
          title: 'Test Blog',
          summary: 'Test summary',
          author: { username: 'testuser' }
        }
      }
    })
    
    expect(wrapper.text()).toContain('Test Blog')
  })
  
  it('emits click event when clicked', async () => {
    const wrapper = mount(BlogCard, {
      props: {
        blog: { id: 1, title: 'Test' }
      }
    })
    
    await wrapper.trigger('click')
    
    expect(wrapper.emitted()).toHaveProperty('click')
  })
})
```

### Store测试示例

```javascript
import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useAuthStore } from './auth'

describe('Auth Store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })
  
  it('initializes with null user', () => {
    const store = useAuthStore()
    expect(store.user).toBeNull()
    expect(store.isAuthenticated).toBe(false)
  })
  
  it('sets user on login', () => {
    const store = useAuthStore()
    const user = { id: 1, username: 'test' }
    
    store.setUser(user)
    
    expect(store.user).toEqual(user)
    expect(store.isAuthenticated).toBe(true)
  })
})
```

### 工具函数测试示例

```javascript
import { describe, it, expect } from 'vitest'
import { formatDate, truncateText } from './helpers'

describe('Helper Functions', () => {
  describe('formatDate', () => {
    it('formats date correctly', () => {
      const date = new Date('2024-01-01')
      expect(formatDate(date)).toBe('2024-01-01')
    })
  })
  
  describe('truncateText', () => {
    it('truncates long text', () => {
      const text = 'This is a very long text'
      expect(truncateText(text, 10)).toBe('This is a...')
    })
    
    it('does not truncate short text', () => {
      const text = 'Short'
      expect(truncateText(text, 10)).toBe('Short')
    })
  })
})
```

## 测试覆盖率

### 目标覆盖率

- **核心业务逻辑**: 80%以上
- **工具函数**: 90%以上
- **API接口**: 70%以上
- **UI组件**: 60%以上

### 查看覆盖率报告

```bash
# 后端
pytest --cov=apps --cov-report=html
# 报告位置: htmlcov/index.html

# 前端
npm run test:coverage
# 报告位置: coverage/index.html
```

### 覆盖率不是唯一指标

- 高覆盖率不等于高质量测试
- 关注测试的有效性而不仅仅是覆盖率
- 重要的是测试是否能发现bug

## 持续集成

### GitHub Actions示例

```yaml
name: Tests

on: [push, pull_request]

jobs:
  backend-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Set up Python
        uses: actions/setup-python@v2
        with:
          python-version: '3.10'
      - name: Install dependencies
        run: |
          cd backend
          pip install -r requirements/development.txt
      - name: Run tests
        run: |
          cd backend
          pytest --cov=apps
  
  frontend-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Set up Node
        uses: actions/setup-node@v2
        with:
          node-version: '18'
      - name: Install dependencies
        run: |
          cd web-client
          npm ci
      - name: Run tests
        run: |
          cd web-client
          npm run test:coverage
```

## 测试调试技巧

### 后端调试

1. **使用pytest的-s标志查看打印输出**
   ```bash
   pytest -s apps/users/test_authentication.py
   ```

2. **使用pdb调试器**
   ```python
   def test_something():
       import pdb; pdb.set_trace()
       # 测试代码
   ```

3. **只运行失败的测试**
   ```bash
   pytest --lf  # last failed
   ```

### 前端调试

1. **使用console.log**
   ```javascript
   it('test something', () => {
     console.log('Debug info:', someVariable)
     expect(someVariable).toBe(expected)
   })
   ```

2. **使用debugger语句**
   ```javascript
   it('test something', () => {
     debugger
     // 测试代码
   })
   ```

## 常见测试问题

### 问题1：测试数据库连接失败

**解决方案**：
- 确保使用`@pytest.mark.django_db`装饰器
- 检查测试配置中的数据库设置

### 问题2：异步测试失败

**解决方案**：
```python
@pytest.mark.asyncio
async def test_async_function():
    result = await async_function()
    assert result == expected
```

### 问题3：测试之间相互影响

**解决方案**：
- 使用fixtures确保每个测试都有干净的状态
- 避免使用全局变量
- 在teardown中清理测试数据

### 问题4：Mock不生效

**解决方案**：
- 确保mock的路径正确（应该是使用的位置，不是定义的位置）
- 检查mock是否在正确的时机应用

## 测试清单

在提交代码前，确保：

- [ ] 所有测试通过
- [ ] 新功能有对应的测试
- [ ] Bug修复有回归测试
- [ ] 测试覆盖率没有下降
- [ ] 测试运行速度合理
- [ ] 没有跳过的测试（除非有充分理由）
- [ ] 测试名称清晰描述测试内容
