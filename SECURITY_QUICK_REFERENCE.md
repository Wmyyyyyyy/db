# 🔒 URL安全防护 - 快速参考

## 核心理念

> **安全不是靠隐藏ID，而是靠完善的权限控制和监控系统**

---

## 🛡️ 已实施的防护措施

### 1️⃣ 速率限制
- **限制：** 同一IP 1分钟内最多30次请求
- **触发：** 返回429错误
- **影响：** 正常用户无感知

### 2️⃣ 可疑访问检测
- **检测：** 连续访问 /blog/1, /blog/2, /blog/3...
- **响应：** 增加2秒延迟 + 记录日志
- **阈值：** 连续6个ID

### 3️⃣ 多层权限控制
```
第1层: 验证ID格式 → 防止SQL注入
第2层: 检查资源存在 → 返回404
第3层: 验证用户权限 → 返回403
第4层: 检查内容状态 → published/draft/deleted
```

### 4️⃣ 安全日志
- **位置：** `backend/logs/security.log`
- **内容：** 可疑访问、速率限制、权限拒绝
- **轮转：** 10MB/文件，保留5个

---

## 🚀 快速命令

### 查看日志
```bash
# 实时查看安全日志
tail -f backend/logs/security.log

# 查看最近50条
tail -n 50 backend/logs/security.log

# 搜索可疑访问
grep "Suspicious" backend/logs/security.log
```

### 运行测试
```bash
# 启动后端
cd backend
python manage.py runserver

# 运行安全测试（另一个终端）
python test_security.py
```

### 检查Redis
```bash
# 测试连接
redis-cli ping

# 查看统计
redis-cli info stats

# 查看速率限制键
redis-cli keys "rate_limit:*"
```

---

## 📊 防护效果

| 攻击类型 | 防护措施 | 状态 |
|---------|---------|------|
| IDOR遍历 | 速率限制 + 检测 | ✅ |
| SQL注入 | ORM + ID验证 | ✅ |
| 暴力破解 | 速率限制 | ✅ |
| 未授权访问 | 权限控制 | ✅ |
| 批量爬取 | 速率限制 | ✅ |

---

## ⚙️ 配置文件

### 中间件配置
```python
# backend/config/settings/base.py
MIDDLEWARE = [
    # ...
    'apps.common.security_middleware.RateLimitMiddleware',
    'apps.common.security_middleware.SuspiciousAccessMiddleware',
]
```

### 调整参数
```python
# backend/apps/common/security_middleware.py

# 速率限制
MAX_REQUESTS = 30  # 每分钟最多30次
TIME_WINDOW = 60   # 时间窗口60秒

# 可疑检测
SUSPICIOUS_DELAY = 2  # 延迟2秒
CONSECUTIVE_THRESHOLD = 5  # 连续5个ID触发
```

---

## 🔧 常见操作

### 添加白名单IP
```python
# backend/apps/common/security_middleware.py

WHITELIST_IPS = [
    '127.0.0.1',
    '192.168.1.100',
]
```

### 临时禁用中间件
```python
# backend/config/settings/development.py

MIDDLEWARE = [
    # 注释掉这两行
    # 'apps.common.security_middleware.RateLimitMiddleware',
    # 'apps.common.security_middleware.SuspiciousAccessMiddleware',
]
```

### 查看被限制的IP
```bash
grep "429" backend/logs/security.log | awk '{print $5}' | sort | uniq -c
```

---

## ⚠️ 注意事项

1. **Redis依赖**
   - 确保Redis服务运行
   - 速率限制依赖Redis缓存

2. **日志管理**
   - 自动轮转（10MB/文件）
   - 定期清理旧日志

3. **性能影响**
   - 正常用户：<10ms
   - 可疑访问：+2秒
   - 超限访问：直接拒绝

4. **误判处理**
   - 检查日志确认原因
   - 调整检测参数
   - 添加白名单

---

## 📞 问题排查

### 问题1: 速率限制不生效
```bash
# 检查Redis
redis-cli ping

# 检查中间件是否启用
grep "RateLimitMiddleware" backend/config/settings/base.py

# 查看日志
tail -f backend/logs/django.log
```

### 问题2: 正常用户被误判
```bash
# 查看安全日志
grep "IP地址" backend/logs/security.log

# 添加到白名单
# 编辑 backend/apps/common/security_middleware.py
```

### 问题3: 日志文件过大
```bash
# 检查日志大小
ls -lh backend/logs/

# 手动清理
rm backend/logs/*.log.1
rm backend/logs/*.log.2
```

---

## 📚 相关文档

- [完整实施报告](URL_SECURITY_IMPLEMENTATION.md)
- [安全防护指南](.kiro/steering/url-security-guide.md)
- [安全开发规范](.kiro/steering/security-guidelines.md)

---

## ✅ 检查清单

**开发环境：**
- [ ] Redis服务运行
- [ ] 中间件已启用
- [ ] 日志目录存在
- [ ] 测试通过

**生产环境：**
- [ ] HTTPS已启用
- [ ] Nginx速率限制配置
- [ ] 监控告警配置
- [ ] 日志收集配置
- [ ] 定期安全审计

---

**快速帮助：** 遇到问题？查看 [URL_SECURITY_IMPLEMENTATION.md](URL_SECURITY_IMPLEMENTATION.md) 获取详细说明
