# 环境变量配置文档

## 概述

本文档详细说明了社区博客系统所有环境变量的用途、配置方法和最佳实践。

## 环境变量文件

### 文件说明

| 文件名 | 用途 | 是否提交到Git |
|--------|------|--------------|
| `.env.example` | 环境变量模板（通用） | ✅ 是 |
| `.env.development.example` | 开发环境模板 | ✅ 是 |
| `.env.production.example` | 生产环境模板 | ✅ 是 |
| `.env` | 实际环境变量（根目录） | ❌ 否 |
| `.env.development` | 开发环境实际配置 | ❌ 否 |
| `.env.production` | 生产环境实际配置 | ❌ 否 |
| `backend/.env.development` | 后端开发环境配置 | ❌ 否 |
| `backend/.env.production` | 后端生产环境配置 | ❌ 否 |
| `web-client/.env.development` | Web客户端开发配置 | ❌ 否 |
| `web-client/.env.production` | Web客户端生产配置 | ❌ 否 |
| `admin-client/.env.development` | 管理后台开发配置 | ❌ 否 |
| `admin-client/.env.production` | 管理后台生产配置 | ❌ 否 |

### 快速开始

#### 开发环境

```bash
# 1. 复制模板文件
cp .env.development.example .env.development
cp backend/.env.development.example backend/.env.development
cp web-client/.env.development.example web-client/.env.development
cp admin-client/.env.development.example admin-client/.env.development

# 2. 根据需要修改配置（开发环境通常使用默认值即可）

# 3. 启动Docker开发环境
docker-compose -f docker-compose.dev.yml up -d
```

#### 生产环境

```bash
# 1. 复制模板文件
cp .env.production.example .env.production

# 2. 生成强密钥
python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"
openssl rand -base64 32

# 3. 编辑 .env.production 填入实际值
vim .env.production

# 4. 启动生产环境
docker-compose -f docker-compose.prod.yml up -d
```

---

## 环境变量详细说明

### 1. 环境标识

#### ENVIRONMENT

- **说明**: 环境标识符
- **可选值**: `development`, `production`, `test`
- **默认值**: `development`
- **示例**: `ENVIRONMENT=production`

---

### 2. 数据库配置（PostgreSQL）

#### DB_NAME

- **说明**: PostgreSQL数据库名称
- **开发环境**: `community_blog`
- **生产环境**: `blog_db`
- **示例**: `DB_NAME=community_blog`

#### DB_USER

- **说明**: 数据库用户名
- **开发环境**: `postgres`
- **生产环境**: `blog_user`
- **示例**: `DB_USER=postgres`

#### DB_PASSWORD

- **说明**: 数据库密码
- **开发环境**: 简单密码（如 `postgres`）
- **生产环境**: 强密码（至少16位，包含大小写字母、数字和特殊字符）
- **示例**: `DB_PASSWORD=Qwe@112233`
- **安全建议**: 
  - 生产环境使用密码生成器生成强密码
  - 不要使用常见密码或字典词汇
  - 定期更换密码

#### DB_HOST

- **说明**: 数据库主机地址
- **本地开发**: `localhost`
- **Docker环境**: `db`（服务名）
- **示例**: `DB_HOST=db`

#### DB_PORT

- **说明**: 数据库端口
- **默认值**: `5432`
- **示例**: `DB_PORT=5432`

---

### 3. Redis 配置

#### REDIS_HOST

- **说明**: Redis主机地址
- **本地开发**: `localhost`
- **Docker环境**: `redis`（服务名）
- **示例**: `REDIS_HOST=redis`

#### REDIS_PORT

- **说明**: Redis端口
- **默认值**: `6379`
- **示例**: `REDIS_PORT=6379`

#### REDIS_DB

- **说明**: Redis数据库编号
- **默认值**: `0`
- **示例**: `REDIS_DB=0`

#### REDIS_URL

- **说明**: Redis连接URL（完整连接字符串）
- **格式**: `redis://[host]:[port]/[db]`
- **示例**: `REDIS_URL=redis://redis:6379/0`

---

### 4. Django 配置

#### DEBUG

- **说明**: Django调试模式
- **开发环境**: `True`
- **生产环境**: `False`（必须）
- **示例**: `DEBUG=False`
- **安全警告**: 生产环境必须设置为 `False`，否则会暴露敏感信息

#### SECRET_KEY

- **说明**: Django密钥，用于加密和签名
- **长度要求**: 至少50个字符
- **生成方法**: 
  ```bash
  python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"
  ```
- **示例**: `SECRET_KEY=django-insecure-abc123...`
- **安全建议**:
  - 每个环境使用不同的密钥
  - 不要在代码中硬编码
  - 定期更换密钥

#### DJANGO_SETTINGS_MODULE

- **说明**: Django设置模块路径
- **开发环境**: `config.settings.development`
- **生产环境**: `config.settings.production`
- **示例**: `DJANGO_SETTINGS_MODULE=config.settings.production`

---

### 5. JWT 认证配置

#### JWT_SECRET_KEY

- **说明**: JWT令牌签名密钥
- **长度要求**: 至少32个字符
- **生成方法**: 
  ```bash
  openssl rand -base64 32
  ```
- **示例**: `JWT_SECRET_KEY=your-jwt-secret-key`
- **安全建议**:
  - 使用强随机字符串
  - 与Django SECRET_KEY不同
  - 定期更换密钥

#### JWT_EXPIRATION_HOURS

- **说明**: JWT访问令牌过期时间（小时）
- **推荐值**: `24`（1天）
- **示例**: `JWT_EXPIRATION_HOURS=24`

#### JWT_REFRESH_EXPIRATION_DAYS

- **说明**: JWT刷新令牌过期时间（天）
- **推荐值**: `7`（7天）
- **示例**: `JWT_REFRESH_EXPIRATION_DAYS=7`

---

### 6. 域名和CORS配置

#### ALLOWED_HOSTS

- **说明**: Django允许的主机列表（逗号分隔）
- **开发环境**: `localhost,127.0.0.1,backend`
- **生产环境**: `benevolence.com.cn,www.benevolence.com.cn`
- **示例**: `ALLOWED_HOSTS=benevolence.com.cn,www.benevolence.com.cn`

#### CORS_ALLOWED_ORIGINS

- **说明**: CORS允许的源列表（逗号分隔）
- **开发环境**: `http://localhost:5173,http://localhost:5174`
- **生产环境**: `https://benevolence.com.cn,https://www.benevolence.com.cn`
- **示例**: `CORS_ALLOWED_ORIGINS=https://benevolence.com.cn`

---

### 7. 文件上传配置

#### MAX_UPLOAD_SIZE

- **说明**: 最大上传文件大小（字节）
- **默认值**: `5242880`（5MB）
- **示例**: `MAX_UPLOAD_SIZE=5242880`

#### ALLOWED_IMAGE_TYPES

- **说明**: 允许的图片类型（逗号分隔）
- **默认值**: `jpg,jpeg,png,gif,webp`
- **示例**: `ALLOWED_IMAGE_TYPES=jpg,jpeg,png,gif,webp`

---

### 8. 邮件配置

#### EMAIL_HOST

- **说明**: SMTP服务器地址
- **示例**: `EMAIL_HOST=smtp.gmail.com`

#### EMAIL_PORT

- **说明**: SMTP端口
- **常用值**: `587`（TLS）, `465`（SSL）
- **示例**: `EMAIL_PORT=587`

#### EMAIL_USE_TLS

- **说明**: 是否使用TLS加密
- **推荐值**: `True`
- **示例**: `EMAIL_USE_TLS=True`

#### EMAIL_HOST_USER

- **说明**: 发件邮箱地址
- **示例**: `EMAIL_HOST_USER=your-email@example.com`

#### EMAIL_HOST_PASSWORD

- **说明**: 邮箱密码或应用专用密码
- **安全建议**: 使用应用专用密码，不要使用账户密码
- **示例**: `EMAIL_HOST_PASSWORD=your-app-password`

#### DEFAULT_FROM_EMAIL

- **说明**: 默认发件人地址
- **示例**: `DEFAULT_FROM_EMAIL=noreply@benevolence.com.cn`

---

### 9. 安全配置

#### SECURE_SSL_REDIRECT

- **说明**: 是否强制HTTPS重定向
- **开发环境**: `False`
- **生产环境**: `True`
- **示例**: `SECURE_SSL_REDIRECT=True`

#### SESSION_COOKIE_SECURE

- **说明**: Session Cookie是否仅通过HTTPS传输
- **开发环境**: `False`
- **生产环境**: `True`
- **示例**: `SESSION_COOKIE_SECURE=True`

#### CSRF_COOKIE_SECURE

- **说明**: CSRF Cookie是否仅通过HTTPS传输
- **开发环境**: `False`
- **生产环境**: `True`
- **示例**: `CSRF_COOKIE_SECURE=True`

---

### 10. 前端配置

#### VITE_API_BASE_URL

- **说明**: API基础URL
- **开发环境**: `http://localhost:8000/api/v1`
- **生产环境**: `https://benevolence.com.cn/api/v1`
- **示例**: `VITE_API_BASE_URL=https://benevolence.com.cn/api/v1`

#### VITE_APP_TITLE

- **说明**: 应用标题
- **Web客户端**: `静心启慧`
- **管理后台**: `后台管理系统`
- **示例**: `VITE_APP_TITLE=静心启慧`

---

### 11. 监控配置（可选）

#### PROMETHEUS_ENABLED

- **说明**: 是否启用Prometheus监控
- **默认值**: `False`
- **生产环境**: `True`
- **示例**: `PROMETHEUS_ENABLED=True`

#### GRAFANA_ADMIN_PASSWORD

- **说明**: Grafana管理员密码
- **安全建议**: 使用强密码
- **示例**: `GRAFANA_ADMIN_PASSWORD=strong-password`

---

## 环境变量加载顺序

### Docker Compose

Docker Compose按以下顺序加载环境变量：

1. `docker-compose.yml` 中的 `environment` 字段
2. `docker-compose.yml` 中的 `env_file` 指定的文件
3. 宿主机的环境变量

### Django

Django按以下顺序加载环境变量：

1. 系统环境变量
2. `.env` 文件（使用 `python-dotenv`）
3. `settings.py` 中的默认值

---

## 安全最佳实践

### 1. 密钥管理

- ✅ 使用强随机密钥
- ✅ 每个环境使用不同的密钥
- ✅ 定期更换密钥
- ❌ 不要在代码中硬编码密钥
- ❌ 不要将密钥提交到版本控制

### 2. 密码策略

- ✅ 使用至少16位的强密码
- ✅ 包含大小写字母、数字和特殊字符
- ✅ 使用密码管理器生成和存储密码
- ❌ 不要使用常见密码或字典词汇
- ❌ 不要在多个服务使用相同密码

### 3. 环境隔离

- ✅ 开发、测试、生产环境完全隔离
- ✅ 每个环境使用独立的数据库和密钥
- ✅ 生产环境配置文件不提交到版本控制
- ❌ 不要在开发环境使用生产数据
- ❌ 不要在生产环境启用DEBUG模式

### 4. 访问控制

- ✅ 限制对 `.env` 文件的访问权限
- ✅ 使用密钥管理服务（如AWS Secrets Manager）
- ✅ 定期审计环境变量访问日志
- ❌ 不要在日志中输出敏感信息
- ❌ 不要通过邮件或聊天工具传输密钥

---

## 故障排查

### 问题1: 数据库连接失败

**症状**: `django.db.utils.OperationalError: could not connect to server`

**解决方案**:
1. 检查 `DB_HOST` 是否正确（Docker环境使用 `db`）
2. 检查数据库服务是否启动：`docker-compose ps`
3. 检查数据库密码是否正确
4. 检查网络连接：`docker-compose exec backend ping db`

### 问题2: Redis连接失败

**症状**: `redis.exceptions.ConnectionError: Error connecting to Redis`

**解决方案**:
1. 检查 `REDIS_HOST` 是否正确（Docker环境使用 `redis`）
2. 检查Redis服务是否启动：`docker-compose ps`
3. 检查 `REDIS_URL` 格式是否正确

### 问题3: CORS错误

**症状**: 前端请求被CORS策略阻止

**解决方案**:
1. 检查 `CORS_ALLOWED_ORIGINS` 是否包含前端URL
2. 确保URL格式正确（包含协议和端口）
3. 重启后端服务使配置生效

### 问题4: JWT认证失败

**症状**: `401 Unauthorized` 或 `Invalid token`

**解决方案**:
1. 检查 `JWT_SECRET_KEY` 是否一致
2. 检查令牌是否过期
3. 清除浏览器缓存和localStorage
4. 重新登录获取新令牌

---

## 密钥生成工具

### Django SECRET_KEY

```bash
python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"
```

### JWT SECRET_KEY

```bash
openssl rand -base64 32
```

### 强密码

```bash
# 生成24位随机密码
openssl rand -base64 24

# 生成32位随机密码
openssl rand -base64 32
```

### 批量生成

```bash
# 生成所有需要的密钥
echo "Django SECRET_KEY:"
python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"

echo -e "\nJWT SECRET_KEY:"
openssl rand -base64 32

echo -e "\nDatabase Password:"
openssl rand -base64 24

echo -e "\nGrafana Admin Password:"
openssl rand -base64 16
```

---

## 环境变量检查清单

### 开发环境

- [ ] 复制 `.env.development.example` 为 `.env.development`
- [ ] 配置数据库连接（本地或Docker）
- [ ] 配置Redis连接（本地或Docker）
- [ ] 配置前端API URL
- [ ] 测试数据库连接
- [ ] 测试Redis连接
- [ ] 测试前后端通信

### 生产环境

- [ ] 复制 `.env.production.example` 为 `.env.production`
- [ ] 生成并配置Django SECRET_KEY
- [ ] 生成并配置JWT SECRET_KEY
- [ ] 配置强数据库密码
- [ ] 配置实际域名
- [ ] 启用HTTPS相关配置
- [ ] 配置邮件服务
- [ ] 配置监控服务密码
- [ ] 验证所有密钥已更换
- [ ] 确认DEBUG=False
- [ ] 测试生产环境部署

---

## 参考资源

- [Django Settings Best Practices](https://docs.djangoproject.com/en/stable/topics/settings/)
- [12-Factor App](https://12factor.net/)
- [OWASP Secrets Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html)
- [Docker Environment Variables](https://docs.docker.com/compose/environment-variables/)
