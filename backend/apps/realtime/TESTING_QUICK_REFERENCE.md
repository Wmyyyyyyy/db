# 测试快速参考指南

## 快速开始

### 1. 启动Redis
```bash
docker-compose up -d redis
```

### 2. 运行所有测试
```bash
# Linux/Mac
cd backend/apps/realtime
./run_tests.sh

# Windows
cd backend\apps\realtime
run_tests.bat
```

### 3. 查看覆盖率报告
```bash
open htmlcov/index.html  # Mac
start htmlcov\index.html # Windows
```

## 常用命令

### 运行特定测试

```bash
# 单元测试
pytest test_cache_manager.py -v
pytest test_tasks.py -v

# WebSocket测试
pytest test_consumers.py -v

# 集成测试
pytest test_integration.py -v

# 性能测试
pytest test_performance.py -v
```

### 运行特定测试类

```bash
pytest test_cache_manager.py::TestLikeCountCache -v
pytest test_integration.py::TestLikeIntegration -v
pytest test_performance.py::TestRedisPerformance -v
```

### 运行特定测试方法

```bash
pytest test_cache_manager.py::TestLikeCountCache::test_increment_like_count -v
```

### 使用标记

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

### 调试选项

```bash
# 显示打印输出
pytest -s

# 详细输出
pytest -vv

# 显示最慢的10个测试
pytest --durations=10

# 在第一个失败时停止
pytest -x

# 最多失败5次后停止
pytest --maxfail=5
```

### 覆盖率选项

```bash
# 生成HTML报告
pytest --cov=. --cov-report=html

# 生成终端报告
pytest --cov=. --cov-report=term-missing

# 生成XML报告（用于CI）
pytest --cov=. --cov-report=xml
```

## 测试文件说明

| 文件 | 说明 | 测试数量 |
|------|------|---------|
| test_cache_manager.py | 缓存管理器单元测试 | 50+ |
| test_tasks.py | Celery任务测试 | 15+ |
| test_consumers.py | WebSocket Consumer测试 | 20+ |
| test_integration.py | 集成测试 | 30+ |
| test_performance.py | 性能测试 | 25+ |

## 性能基准

### Redis操作
- 单次GET: < 1ms
- 单次SET: < 2ms
- 批量GET (100个): < 50ms
- INCREMENT: < 2ms

### WebSocket
- 连接建立: < 100ms
- 消息延迟: < 50ms
- 并发连接 (20个): < 2s

### 并发
- 并发点赞 (1000次): < 5s
- 持续负载: ≥ 1000 ops/s

## 常见问题

### Redis连接失败
```bash
# 检查Redis
redis-cli ping

# 启动Redis
docker-compose up -d redis
```

### WebSocket测试超时
- 增加超时时间: `timeout=10`
- 检查Channel Layer配置
- 确保Redis正常运行

### 数据库事务问题
- 使用 `@pytest.mark.django_db(transaction=True)`
- 确保测试数据库配置正确

## 测试覆盖率目标

| 模块 | 目标 |
|------|------|
| cache_manager.py | ≥ 90% |
| tasks.py | ≥ 85% |
| consumers.py | ≥ 80% |
| services.py | ≥ 85% |
| **整体** | **≥ 80%** |

## 测试最佳实践

1. ✅ 每个测试独立运行
2. ✅ 使用fixtures提供测试数据
3. ✅ Mock外部依赖
4. ✅ 使用描述性的测试名称
5. ✅ 添加文档字符串
6. ✅ 测试关键路径和边界条件
7. ✅ 性能测试有明确基准
8. ✅ 定期运行测试套件

## 持续集成

### GitHub Actions
```yaml
- name: Run tests
  run: |
    cd backend/apps/realtime
    pytest --cov=. --cov-report=xml
```

### 本地CI检查
```bash
# 运行所有测试
pytest

# 检查覆盖率
pytest --cov=. --cov-report=term-missing

# 检查代码质量
flake8 .
black --check .
```

## 快速故障排查

### 测试失败
1. 查看错误信息
2. 运行单个测试: `pytest test_file.py::test_name -v`
3. 添加打印输出: `pytest -s`
4. 使用调试器: `pytest --pdb`

### 性能测试失败
1. 检查Redis是否正常
2. 检查系统负载
3. 调整性能基准
4. 运行多次取平均值

### 覆盖率不足
1. 查看覆盖率报告: `htmlcov/index.html`
2. 找到未覆盖的代码
3. 添加相应的测试
4. 重新运行测试

## 有用的链接

- [完整测试文档](./TESTING.md)
- [测试完成总结](./TEST_COMPLETION_SUMMARY.md)
- [Pytest文档](https://docs.pytest.org/)
- [Django测试文档](https://docs.djangoproject.com/en/stable/topics/testing/)
- [Channels测试文档](https://channels.readthedocs.io/en/stable/topics/testing.html)

---

**最后更新**: 2026-01-21
