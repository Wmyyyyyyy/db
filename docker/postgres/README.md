# PostgreSQL Docker配置

## 概述

本目录包含PostgreSQL数据库的Docker配置文件。

## 文件说明

### init.sql

数据库初始化脚本，在PostgreSQL容器首次启动时自动执行。

**功能**:
- 创建开发环境数据库 `community_blog`
- 创建生产环境数据库 `blog_db`
- 安装必要的PostgreSQL扩展（pg_trgm, unaccent）
- 设置数据库字符集和时区
- 创建生产环境用户 `blog_user`
- 配置用户权限

## 使用方法

### Docker Compose配置

在 `docker-compose.yml` 中配置：

```yaml
services:
  db:
    image: postgres:14
    environment:
      POSTGRES_DB: community_blog
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./docker/postgres/init.sql:/docker-entrypoint-initdb.d/init.sql
    ports:
      - "5432:5432"
```

### 环境变量

**开发环境** (.env.development):
```bash
DB_NAME=community_blog
DB_USER=postgres
DB_PASSWORD=postgres
DB_HOST=db
DB_PORT=5432
```

**生产环境** (.env.production):
```bash
DB_NAME=blog_db
DB_USER=blog_user
DB_PASSWORD=<strong_password>
DB_HOST=db
DB_PORT=5432
```

## 安全注意事项

1. **密码管理**
   - 开发环境可以使用简单密码
   - 生产环境必须使用强密码
   - 密码应通过环境变量注入，不要硬编码

2. **用户权限**
   - 开发环境使用默认的 `postgres` 超级用户
   - 生产环境使用受限权限的 `blog_user`
   - 定期审查和更新权限

3. **网络安全**
   - 生产环境不要暴露5432端口到公网
   - 使用Docker内部网络进行服务间通信

## 数据持久化

数据存储在Docker卷 `postgres_data` 中，确保：
- 容器重启后数据不丢失
- 定期备份数据卷
- 使用卷备份工具进行数据迁移

## 扩展说明

### pg_trgm
用于模糊搜索和相似度匹配，支持：
- LIKE查询优化
- 相似度搜索
- 全文搜索增强

### unaccent
用于去除重音符号，支持：
- 多语言搜索
- 忽略重音的查询

## 故障排查

### 初始化脚本未执行

**原因**: 数据卷已存在，初始化脚本只在首次创建时执行

**解决方案**:
```bash
# 删除数据卷重新初始化
docker-compose down -v
docker-compose up -d
```

### 权限错误

**症状**: Django无法连接数据库

**检查**:
```bash
# 进入容器
docker-compose exec db psql -U postgres

# 检查用户
\du

# 检查数据库
\l

# 检查权限
\c blog_db
\dp
```

### 字符集问题

**症状**: 中文显示乱码

**检查**:
```sql
SHOW client_encoding;
SHOW server_encoding;
```

应该都显示 `UTF8`

## 维护操作

### 备份数据库

```bash
# 备份到文件
docker-compose exec db pg_dump -U postgres community_blog > backup.sql

# 备份到容器内
docker-compose exec db pg_dump -U postgres community_blog > /var/lib/postgresql/data/backup.sql
```

### 恢复数据库

```bash
# 从文件恢复
docker-compose exec -T db psql -U postgres community_blog < backup.sql

# 从容器内恢复
docker-compose exec db psql -U postgres community_blog < /var/lib/postgresql/data/backup.sql
```

### 查看日志

```bash
docker-compose logs db
docker-compose logs -f db  # 实时查看
```

## 性能优化

### 连接池配置

在Django settings中配置：

```python
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.postgresql',
        'CONN_MAX_AGE': 600,  # 连接池保持时间（秒）
        'OPTIONS': {
            'connect_timeout': 10,
        }
    }
}
```

### 索引优化

定期分析和优化索引：

```sql
-- 分析表
ANALYZE;

-- 重建索引
REINDEX DATABASE community_blog;
```

## 参考资源

- [PostgreSQL官方文档](https://www.postgresql.org/docs/)
- [Docker PostgreSQL镜像](https://hub.docker.com/_/postgres)
- [Django PostgreSQL配置](https://docs.djangoproject.com/en/stable/ref/databases/#postgresql-notes)
