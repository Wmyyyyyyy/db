# Redis和WebSocket集成测试文档

## 概述

本文档描述了Redis和WebSocket集成功能的完整测试套件，包括单元测试、集成测试、WebSocket测试和性能测试。

## 测试结构

```
backend/apps/realtime/
├── test_cache_manager.py      # 缓存管理器单元测试
├── test_tasks.py               # Celery任务测试
├── test_consumers.py           # WebSocket Consumer测试
├── test_integration.py         # 集成测试
├── test_performance.py         # 性能测试
├── pytest.ini                  # Pytest配置
├── run_tests.sh                # Linux/Mac测试脚本
├── run_tests.bat               # Windows测试脚本
└── TESTING.md                  # 本文档
```

## 测试覆盖范围

### 1. 单元测试 (test_cache_manager.py, test_tasks.py)

#### 缓存管理器测试
- **CacheKeyGenerator**: 缓存键生成和解析
- **BaseCacheManager**: 基础缓存操作（get, set, invalidate等）
- **LikeCountCache**: 点赞计数缓存管理
- **HotContentCache**: 热门内容缓存管理
- **CacheStats**: 缓存统计工具

#### 定时任务测试
- **sync_like_counts_to_db**: 点赞数同步任务
- **cleanup_expired_cache**: 清理过期缓存任务
- **verify_cache_consistency**: 验证缓存一致性任务
- **update_cache_stats**: 更新缓存统计任务

### 2. WebSocket测试 (test_consumers.py)

#### NotificationConsumer测试
- JWT认证测试
- 连接建立和断开
- 接收通知消息
- 接收未读数更新
- 标记通知已读

#### ContentConsumer测试
- 连接到内容频道
- 接收点赞更新
- 接收评论更新
- 接收浏览量更新

#### RealtimeService测试
- 发送通知
- 更新点赞数
- 多用户接收更新

### 3. 集成测试 (test_integration.py)

#### 点赞功能集成
- 完整的点赞流程（缓存→同步→数据库）
- 取消点赞流程
- 批量点赞同步
- 一致性检查
- 多内容类型点赞

#### 通知功能集成
- 完整的通知流程（创建→推送→接收→已读）
- 多用户通知
- 通知标记已读

#### 内容互动集成
- 点赞实时更新
- 评论实时更新
- 多用户同时观看

#### 缓存同步集成
- 定期同步任务
- 一致性验证任务

#### 多端集成
- Web端和小程序端数据同步
- 管理后台监控

#### 热门内容集成
- 热门博客刷新和缓存
- 多类型热门内容

#### 错误处理集成
- 缓存失败降级
- 数据库失败处理
- 部分同步失败

#### 性能集成
- 批量获取性能
- 并发操作性能

### 4. 性能测试 (test_performance.py)

#### Redis性能
- 单次GET/SET操作性能
- 批量GET操作性能
- INCREMENT操作性能
- 点赞计数缓存性能
- 热门内容缓存性能

#### 缓存命中率
- 命中率计算
- 点赞计数缓存命中率

#### WebSocket性能
- 连接建立时间
- 消息传递延迟
- 并发连接能力
- 广播性能

#### 并发操作
- 并发点赞操作
- 并发读写缓存

#### 内存使用
- 大数据缓存
- 缓存内存限制

#### 负载测试
- 持续负载
- 峰值负载处理

## 运行测试

### 前置条件

1. **启动Redis服务**
   ```bash
   docker-compose up -d redis
   ```

2. **安装测试依赖**
   ```bash
   pip install -r requirements/development.txt
   ```

### 运行所有测试

**Linux/Mac:**
```bash
cd backend/apps/realtime
chmod +x run_tests.sh
./run_tests.sh
```

**Windows:**
```cmd
cd backend\apps\realtime
run_tests.bat
```

### 运行特定测试

#### 运行单元测试
```bash
pytest test_cache_manager.py -v
pytest test_tasks.py -v
```

#### 运行WebSocket测试
```bash
pytest test_consumers.py -v
```

#### 运行集成测试
```bash
pytest test_integration.py -v
```

#### 运行性能测试
```bash
pytest test_performance.py -v
```

#### 运行特定测试类
```bash
pytest test_cache_manager.py::TestLikeCountCache -v
```

#### 运行特定测试方法
```bash
pytest test_cache_manager.py::TestLikeCountCache::test_increment_like_count -v
```

### 使用标记运行测试

```bash
# 只运行单元测试
pytest -m unit

# 只运行集成测试
pytest -m integration

# 只运行性能测试
pytest -m performance

# 跳过慢速测试
pytest -m "not slow"
```

## 测试覆盖率

### 生成覆盖率报告

```bash
pytest --cov=. --cov-report=html --cov-report=term-missing
```

### 查看覆盖率报告

覆盖率报告会生成在 `htmlcov/index.html`，用浏览器打开查看：

```bash
# Linux/Mac
open htmlcov/index.html

# Windows
start htmlcov\index.html
```

### 覆盖率目标

- **缓存管理器**: ≥ 90%
- **定时任务**: ≥ 85%
- **WebSocket Consumer**: ≥ 80%
- **实时服务**: ≥ 85%
- **整体覆盖率**: ≥ 80%

## 性能基准

### Redis操作性能

| 操作 | 目标性能 | 说明 |
|------|---------|------|
| 单次GET | < 1ms | 单个键值获取 |
| 单次SET | < 2ms | 单个键值设置 |
| 批量GET (100个) | < 50ms | 批量获取100个键 |
| INCREMENT | < 2ms | 计数器增加 |
| 批量设置点赞数 (100个) | < 100ms | 批量设置100个点赞数 |
| 批量获取点赞数 (100个) | < 100ms | 批量获取100个点赞数 |
| 刷新热门内容 | < 500ms | 刷新热门博客/问答/标签 |
| 获取热门内容 | < 5ms | 从缓存获取热门内容 |

### WebSocket性能

| 操作 | 目标性能 | 说明 |
|------|---------|------|
| 连接建立 | < 100ms | 单个WebSocket连接 |
| 消息传递延迟 | < 50ms | 从发送到接收的延迟 |
| 并发连接 (20个) | < 2s | 同时建立20个连接 |
| 广播 (10个用户) | < 500ms | 向10个用户广播消息 |

### 并发性能

| 操作 | 目标性能 | 说明 |
|------|---------|------|
| 并发点赞 (1000次) | < 5s | 10个线程各点赞100次 |
| 并发读写 (1000次) | < 3s | 5个写线程+5个读线程 |
| 持续负载 | ≥ 1000 ops/s | 1秒内的操作数 |
| 峰值负载 (1000次) | < 5s | 短时间内大量操作 |

## 测试最佳实践

### 1. 测试隔离

每个测试应该独立运行，不依赖其他测试的状态：

```python
@pytest.fixture(autouse=True)
def clear_cache():
    """每个测试前清空缓存"""
    cache.clear()
    yield
    cache.clear()
```

### 2. 使用Fixtures

使用fixtures提供测试数据，避免重复代码：

```python
@pytest.fixture
def test_user(db):
    """创建测试用户"""
    return User.objects.create(
        username='testuser',
        email='test@example.com',
        password_hash=PasswordUtils.hash_password('testpass123'),
        role='user',
        status='active'
    )
```

### 3. Mock外部依赖

对于外部服务（如数据库、Redis），在必要时使用mock：

```python
@patch('apps.blogs.models.BlogPost.objects.filter')
def test_sync_to_db_blog(self, mock_filter):
    mock_update = Mock()
    mock_filter.return_value.update = mock_update
    
    success = LikeCountCache.sync_to_db('blog', 123)
    
    assert success is True
    mock_filter.assert_called_once_with(id=123)
```

### 4. 异步测试

使用 `@pytest.mark.asyncio` 标记异步测试：

```python
@pytest.mark.asyncio
@pytest.mark.django_db(transaction=True)
async def test_websocket_connection(self, jwt_token):
    communicator = WebsocketCommunicator(
        application,
        f"/ws/notifications/?token={jwt_token}"
    )
    
    connected, _ = await communicator.connect()
    assert connected
    
    await communicator.disconnect()
```

### 5. 性能测试

性能测试应该测量实际耗时并与基准对比：

```python
def test_operation_performance(self):
    start_time = time.time()
    
    # 执行操作
    for _ in range(1000):
        cache.get('test:key')
    
    end_time = time.time()
    elapsed_time = end_time - start_time
    avg_time = elapsed_time / 1000
    
    print(f"平均耗时: {avg_time * 1000:.3f}ms")
    assert avg_time < 0.001, f"操作过慢: {avg_time * 1000:.3f}ms"
```

## 持续集成

### GitHub Actions配置示例

```yaml
name: Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    
    services:
      redis:
        image: redis:7-alpine
        ports:
          - 6379:6379
        options: >-
          --health-cmd "redis-cli ping"
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
      
      postgres:
        image: postgres:14
        env:
          POSTGRES_PASSWORD: postgres
        ports:
          - 5432:5432
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
    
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
          cd backend/apps/realtime
          pytest --cov=. --cov-report=xml
      
      - name: Upload coverage
        uses: codecov/codecov-action@v2
        with:
          file: ./backend/apps/realtime/coverage.xml
```

## 故障排查

### 常见问题

#### 1. Redis连接失败

**错误**: `ConnectionError: Error connecting to Redis`

**解决方案**:
```bash
# 检查Redis是否运行
redis-cli ping

# 启动Redis
docker-compose up -d redis
```

#### 2. WebSocket测试超时

**错误**: `asyncio.TimeoutError`

**解决方案**:
- 增加超时时间: `await communicator.receive_json_from(timeout=10)`
- 检查Channel Layer配置
- 确保Redis正常运行

#### 3. 数据库事务问题

**错误**: `TransactionManagementError`

**解决方案**:
- 使用 `@pytest.mark.django_db(transaction=True)` 标记
- 确保测试数据库配置正确

#### 4. 测试数据污染

**问题**: 测试之间相互影响

**解决方案**:
- 使用 `autouse=True` 的fixture清理数据
- 每个测试使用独立的数据
- 避免使用全局状态

## 测试报告

### 生成测试报告

```bash
# HTML报告
pytest --html=report.html --self-contained-html

# JUnit XML报告
pytest --junitxml=junit.xml

# JSON报告
pytest --json-report --json-report-file=report.json
```

### 查看测试统计

```bash
# 显示最慢的10个测试
pytest --durations=10

# 显示测试执行顺序
pytest -v --tb=line

# 显示详细的失败信息
pytest -vv --tb=long
```

## 贡献指南

### 添加新测试

1. 在相应的测试文件中添加测试类和方法
2. 使用描述性的测试名称
3. 添加必要的文档字符串
4. 确保测试独立且可重复
5. 运行测试确保通过
6. 更新本文档

### 测试命名规范

- 测试文件: `test_*.py`
- 测试类: `Test*`
- 测试方法: `test_*`
- 使用描述性名称，如: `test_like_blog_full_flow`

### 代码审查清单

- [ ] 测试覆盖了所有关键路径
- [ ] 测试独立且可重复
- [ ] 使用了适当的fixtures
- [ ] Mock了外部依赖
- [ ] 添加了必要的断言
- [ ] 测试名称清晰描述
- [ ] 添加了文档字符串
- [ ] 性能测试有明确的基准
- [ ] 所有测试通过

## 参考资源

- [Pytest文档](https://docs.pytest.org/)
- [Django测试文档](https://docs.djangoproject.com/en/stable/topics/testing/)
- [Channels测试文档](https://channels.readthedocs.io/en/stable/topics/testing.html)
- [Redis Python客户端文档](https://redis-py.readthedocs.io/)

## 更新日志

### 2026-01-21
- 创建完整的测试套件
- 添加单元测试、集成测试、WebSocket测试和性能测试
- 创建测试运行脚本和配置文件
- 编写测试文档

---

**维护者**: 开发团队  
**最后更新**: 2026-01-21  
**版本**: 1.0.0
