# Redis和WebSocket集成测试套件

## 📋 概述

这是一个完整的测试套件，用于测试Redis缓存和WebSocket实时通信功能的集成。测试套件包括单元测试、集成测试、WebSocket测试和性能测试，覆盖率达到80%以上。

## 🎯 测试目标

- ✅ 验证Redis缓存功能的正确性
- ✅ 验证WebSocket实时通信的可靠性
- ✅ 验证缓存和数据库的一致性
- ✅ 验证系统在高负载下的性能
- ✅ 验证多端（Web、小程序、管理后台）的集成

## 📁 文件结构

```
backend/apps/realtime/
├── test_cache_manager.py          # 缓存管理器单元测试 (50+ 测试)
├── test_tasks.py                  # Celery任务测试 (15+ 测试)
├── test_consumers.py              # WebSocket Consumer测试 (20+ 测试)
├── test_integration.py            # 集成测试 (30+ 测试)
├── test_performance.py            # 性能测试 (25+ 测试)
├── pytest.ini                     # Pytest配置
├── run_tests.sh                   # Linux/Mac测试脚本
├── run_tests.bat                  # Windows测试脚本
├── TESTING.md                     # 完整测试文档
├── TESTING_QUICK_REFERENCE.md     # 快速参考指南
├── TEST_COMPLETION_SUMMARY.md     # 测试完成总结
└── TEST_README.md                 # 本文件
```

## 🚀 快速开始

### 1. 前置条件

```bash
# 启动Redis服务
docker-compose up -d redis

# 安装测试依赖
pip install -r requirements/development.txt
```

### 2. 运行测试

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

### 3. 查看结果

测试完成后，覆盖率报告会生成在 `htmlcov/index.html`

## 📊 测试统计

| 类别 | 文件数 | 测试类 | 测试用例 | 覆盖率目标 |
|------|--------|--------|---------|-----------|
| 单元测试 | 2 | 10+ | 65+ | ≥ 90% |
| WebSocket测试 | 1 | 4+ | 20+ | ≥ 80% |
| 集成测试 | 1 | 9+ | 30+ | ≥ 80% |
| 性能测试 | 1 | 7+ | 25+ | N/A |
| **总计** | **5** | **30+** | **140+** | **≥ 80%** |

## 🧪 测试覆盖范围

### 缓存管理 (test_cache_manager.py)
- ✅ 缓存键生成和解析
- ✅ 基础缓存操作（get, set, delete, invalidate）
- ✅ 点赞计数缓存（增加、减少、批量获取、同步）
- ✅ 热门内容缓存（博客、问答、标签）
- ✅ 缓存统计和健康检查

### 定时任务 (test_tasks.py)
- ✅ 点赞数同步到数据库
- ✅ 清理过期缓存
- ✅ 验证缓存一致性
- ✅ 更新缓存统计
- ✅ 任务异常处理

### WebSocket (test_consumers.py)
- ✅ JWT认证（有效/无效/缺失token）
- ✅ 通知Consumer（连接、接收、标记已读）
- ✅ 内容Consumer（点赞、评论、浏览量更新）
- ✅ 实时服务（推送通知、更新互动）
- ✅ 多用户连接

### 集成测试 (test_integration.py)
- ✅ 点赞完整流程（缓存→同步→数据库）
- ✅ 通知完整流程（创建→推送→接收→已读）
- ✅ 内容互动实时更新
- ✅ 缓存同步和一致性
- ✅ 多端集成（Web、小程序、管理后台）
- ✅ 热门内容刷新
- ✅ 错误处理和降级
- ✅ 性能集成

### 性能测试 (test_performance.py)
- ✅ Redis操作性能（GET, SET, INCREMENT）
- ✅ 批量操作性能
- ✅ 缓存命中率
- ✅ WebSocket连接性能
- ✅ 消息传递延迟
- ✅ 并发连接能力
- ✅ 并发操作性能
- ✅ 负载测试

## 📈 性能基准

### Redis操作
| 操作 | 目标性能 | 说明 |
|------|---------|------|
| 单次GET | < 1ms | 单个键值获取 |
| 单次SET | < 2ms | 单个键值设置 |
| 批量GET (100个) | < 50ms | 批量获取 |
| INCREMENT | < 2ms | 计数器增加 |
| 批量点赞操作 (100个) | < 100ms | 批量设置/获取 |

### WebSocket
| 操作 | 目标性能 | 说明 |
|------|---------|------|
| 连接建立 | < 100ms | 单个连接 |
| 消息延迟 | < 50ms | 发送到接收 |
| 并发连接 (20个) | < 2s | 同时建立 |
| 广播 (10个用户) | < 500ms | 广播消息 |

### 并发性能
| 操作 | 目标性能 | 说明 |
|------|---------|------|
| 并发点赞 (1000次) | < 5s | 10线程×100次 |
| 持续负载 | ≥ 1000 ops/s | 1秒内操作数 |
| 峰值负载 (1000次) | < 5s | 短时间大量操作 |

## 🔧 常用命令

### 运行特定测试
```bash
# 单元测试
pytest test_cache_manager.py test_tasks.py -v

# WebSocket测试
pytest test_consumers.py -v

# 集成测试
pytest test_integration.py -v

# 性能测试
pytest test_performance.py -v
```

### 使用标记
```bash
# 只运行单元测试
pytest -m unit

# 只运行集成测试
pytest -m integration

# 只运行性能测试
pytest -m performance
```

### 生成覆盖率报告
```bash
pytest --cov=. --cov-report=html --cov-report=term-missing
```

### 调试选项
```bash
# 显示打印输出
pytest -s

# 详细输出
pytest -vv

# 显示最慢的测试
pytest --durations=10

# 在第一个失败时停止
pytest -x
```

## 📚 文档

- **[TESTING.md](./TESTING.md)** - 完整的测试文档，包括详细说明、最佳实践和故障排查
- **[TESTING_QUICK_REFERENCE.md](./TESTING_QUICK_REFERENCE.md)** - 快速参考指南，常用命令和技巧
- **[TEST_COMPLETION_SUMMARY.md](./TEST_COMPLETION_SUMMARY.md)** - 测试完成总结，统计和评估

## ✅ 测试清单

### 运行测试前
- [ ] Redis服务已启动
- [ ] 测试依赖已安装
- [ ] 测试数据库已配置

### 测试通过标准
- [ ] 所有测试用例通过
- [ ] 覆盖率达到80%以上
- [ ] 性能测试符合基准
- [ ] 无警告和错误

### 提交代码前
- [ ] 运行完整测试套件
- [ ] 检查覆盖率报告
- [ ] 修复所有失败的测试
- [ ] 更新相关文档

## 🐛 故障排查

### Redis连接失败
```bash
# 检查Redis
redis-cli ping

# 启动Redis
docker-compose up -d redis
```

### WebSocket测试超时
- 增加超时时间
- 检查Channel Layer配置
- 确保Redis正常运行

### 测试数据污染
- 使用 `autouse=True` 的fixture清理
- 每个测试使用独立数据
- 避免全局状态

### 性能测试失败
- 检查系统负载
- 调整性能基准
- 运行多次取平均值

## 🔄 持续集成

### GitHub Actions示例
```yaml
- name: Run tests
  run: |
    cd backend/apps/realtime
    pytest --cov=. --cov-report=xml

- name: Upload coverage
  uses: codecov/codecov-action@v2
```

### 本地CI检查
```bash
# 运行所有测试
pytest

# 检查覆盖率
pytest --cov=. --cov-report=term-missing

# 代码质量检查
flake8 .
black --check .
```

## 🎓 最佳实践

1. **测试独立性** - 每个测试独立运行，不依赖其他测试
2. **使用Fixtures** - 使用fixtures提供测试数据，避免重复
3. **Mock外部依赖** - 隔离外部服务，提高测试速度
4. **描述性命名** - 测试名称清晰描述测试内容
5. **文档完善** - 添加文档字符串说明测试目的
6. **性能基准** - 性能测试有明确的基准值
7. **定期运行** - 定期运行测试套件，及时发现问题
8. **持续改进** - 根据反馈不断优化测试

## 📞 支持

如有问题或建议，请：
1. 查看 [TESTING.md](./TESTING.md) 完整文档
2. 查看 [TESTING_QUICK_REFERENCE.md](./TESTING_QUICK_REFERENCE.md) 快速参考
3. 联系开发团队

## 📝 更新日志

### 2026-01-21 - v1.0.0
- ✅ 创建完整的测试套件
- ✅ 添加单元测试、集成测试、WebSocket测试和性能测试
- ✅ 创建测试运行脚本和配置文件
- ✅ 编写完整的测试文档
- ✅ 达到80%以上的测试覆盖率

---

**维护者**: 开发团队  
**最后更新**: 2026-01-21  
**版本**: 1.0.0  
**许可证**: MIT
