# 部署脚本文档

## 概述

本文档介绍了Docker部署配置中的自动化脚本，这些脚本简化了开发、部署、备份和回滚流程。

## 脚本架构

```
scripts/
├── dev-start.sh          # 开发环境启动脚本（Linux/Mac）
├── dev-start.bat         # 开发环境启动脚本（Windows）
├── prod-deploy.sh        # 生产环境部署脚本
├── backup-db.sh          # 数据库备份脚本
├── restore-db.sh         # 数据库恢复脚本
├── rollback.sh           # 服务回滚脚本
└── README.md             # 脚本使用指南
```

## 快速开始

### 开发环境

**Linux/Mac**:
```bash
chmod +x scripts/dev-start.sh
./scripts/dev-start.sh
```

**Windows**:
```cmd
scripts\dev-start.bat
```

### 生产环境

```bash
# 1. 配置环境变量
cp .env.production.example .env.production
# 编辑 .env.production 设置必需的环境变量

# 2. 部署
chmod +x scripts/prod-deploy.sh
./scripts/prod-deploy.sh
```

## 脚本功能详解

### 1. 开发环境启动脚本

**文件**: `dev-start.sh` / `dev-start.bat`

**功能**:
- ✅ 检查Docker和docker-compose是否安装
- ✅ 检查Docker是否运行
- ✅ 自动创建环境变量文件（从.example复制）
- ✅ 停止现有容器
- ✅ 启动所有开发服务
- ✅ 显示服务状态和访问地址
- ✅ 提供常用命令提示

**验证的环境变量文件**:
- `.env.development`
- `backend/.env.development`
- `web-client/.env.development`
- `admin-client/.env.development`

**启动的服务**:
- PostgreSQL (端口: 5432)
- Redis (端口: 6379)
- Backend API (端口: 8000)
- Web Client (端口: 5173)
- Admin Client (端口: 5174)

### 2. 生产环境部署脚本

**文件**: `prod-deploy.sh`

**功能**:
- ✅ 检查Docker环境
- ✅ 验证环境变量文件完整性
- ✅ 检查关键环境变量（DJANGO_SECRET_KEY, DB_PASSWORD, JWT_SECRET_KEY）
- ✅ 创建备份标签（用于回滚）
- ✅ 停止现有服务
- ✅ 构建生产Docker镜像（无缓存）
- ✅ 执行数据库迁移
- ✅ 收集静态文件
- ✅ 启动生产服务
- ✅ 验证部署（健康检查）
- ✅ 提供回滚命令

**部署流程**:
```
1. 环境检查
   ├── Docker环境
   ├── 环境变量文件
   └── 关键环境变量

2. 创建备份
   └── 标记当前镜像为 backup-YYYYMMDD-HHMMSS

3. 停止服务
   └── docker-compose down

4. 构建镜像
   ├── Backend (Django + Gunicorn)
   ├── Web Client (Vue3 + Nginx)
   └── Admin Client (Vue3 + Nginx)

5. 数据库迁移
   ├── 启动数据库和Redis
   ├── 执行 migrate
   └── 收集静态文件

6. 启动服务
   ├── 所有服务容器
   └── 等待服务就绪

7. 验证部署
   ├── 检查容器状态
   └── 后端健康检查
```

**错误处理**:
- 镜像构建失败 → 回滚到之前的服务
- 数据库迁移失败 → 停止部署
- 服务启动失败 → 报告错误

### 3. 数据库备份脚本

**文件**: `backup-db.sh`

**功能**:
- ✅ 从环境变量读取数据库配置
- ✅ 检查数据库容器状态
- ✅ 使用pg_dump导出数据库
- ✅ 使用gzip压缩备份文件
- ✅ 可选上传到远程存储
- ✅ 自动清理旧备份（保留7天）
- ✅ 可选发送备份通知

**备份格式**:
```
backups/database/db-backup-YYYYMMDD-HHMMSS.sql.gz
```

**配置选项**:
- `BACKUP_STORAGE_PATH`: 远程备份存储路径
- `BACKUP_NOTIFICATION_URL`: 备份完成通知URL

**自动备份示例**:
```bash
# 添加到crontab
0 2 * * * /path/to/scripts/backup-db.sh >> /var/log/backup.log 2>&1
```

### 4. 数据库恢复脚本

**文件**: `restore-db.sh`

**功能**:
- ✅ 验证备份文件存在
- ✅ 显示备份文件信息
- ✅ 确认操作（防止误操作）
- ✅ 停止后端服务（避免连接冲突）
- ✅ 自动解压压缩文件
- ✅ 使用psql恢复数据库
- ✅ 验证数据完整性
- ✅ 重启后端服务

**恢复流程**:
```
1. 检查备份文件
   └── 验证文件存在和大小

2. 确认操作
   └── 用户确认（防止误操作）

3. 停止后端
   └── 避免数据库连接冲突

4. 恢复数据库
   ├── 解压备份文件（如果需要）
   └── 执行 psql 恢复

5. 验证数据
   ├── 检查表数量
   ├── 检查用户数量
   └── 检查博客数量

6. 重启服务
   └── 启动后端服务
```

**安全措施**:
- 操作前需要用户确认
- 建议先备份当前数据库
- 恢复失败时保持原状态

### 5. 服务回滚脚本

**文件**: `rollback.sh`

**功能**:
- ✅ 查找可用的备份镜像
- ✅ 验证备份镜像存在
- ✅ 确认回滚操作
- ✅ 停止当前服务
- ✅ 创建当前镜像备份（以防回滚失败）
- ✅ 恢复备份镜像为latest
- ✅ 重启服务
- ✅ 验证服务状态

**回滚流程**:
```
1. 查找备份
   ├── 指定备份标签
   └── 或使用最近的备份

2. 验证备份
   ├── backend:backup-TAG
   ├── web-client:backup-TAG
   └── admin-client:backup-TAG

3. 确认操作
   └── 用户确认回滚

4. 停止服务
   └── docker-compose down

5. 创建安全备份
   └── 标记当前镜像为 rollback-backup-YYYYMMDD-HHMMSS

6. 恢复镜像
   ├── backend:backup-TAG → backend:latest
   ├── web-client:backup-TAG → web-client:latest
   └── admin-client:backup-TAG → admin-client:latest

7. 重启服务
   └── docker-compose up -d

8. 验证状态
   ├── 检查容器状态
   └── 后端健康检查
```

**错误恢复**:
- 如果回滚失败，自动恢复到回滚前的状态

## 使用场景

### 场景1: 日常开发

```bash
# 启动开发环境
./scripts/dev-start.sh

# 查看日志
docker-compose -f docker-compose.dev.yml logs -f backend

# 停止环境
docker-compose -f docker-compose.dev.yml down
```

### 场景2: 首次生产部署

```bash
# 1. 配置环境变量
cp .env.production.example .env.production
vim .env.production  # 设置必需的环境变量

# 2. 配置后端环境变量
cp backend/.env.production.example backend/.env.production
vim backend/.env.production

# 3. 配置前端环境变量
cp web-client/.env.production.example web-client/.env.production
cp admin-client/.env.production.example admin-client/.env.production

# 4. 执行部署
./scripts/prod-deploy.sh
```

### 场景3: 版本更新

```bash
# 1. 备份数据库
./scripts/backup-db.sh

# 2. 拉取最新代码
git pull origin main

# 3. 部署新版本
./scripts/prod-deploy.sh

# 4. 如果有问题，回滚
./scripts/rollback.sh backup-20260106-120000
```

### 场景4: 数据恢复

```bash
# 1. 查看可用备份
ls -lh ./backups/database/

# 2. 恢复数据库
./scripts/restore-db.sh db-backup-20260106-020000.sql.gz

# 3. 验证数据
docker-compose -f docker-compose.prod.yml exec backend python manage.py shell
```

### 场景5: 灾难恢复

```bash
# 1. 停止所有服务
docker-compose -f docker-compose.prod.yml down

# 2. 恢复数据库
./scripts/restore-db.sh db-backup-20260106-020000.sql.gz

# 3. 回滚到稳定版本
./scripts/rollback.sh backup-20260106-100000

# 4. 验证服务
curl http://localhost:8000/api/v1/health/
```

## 环境变量要求

### 开发环境

**必需的环境变量**:
```bash
# .env.development
DEBUG=True
DJANGO_SETTINGS_MODULE=config.settings.development

# backend/.env.development
DB_NAME=community_blog
DB_USER=postgres
DB_PASSWORD=postgres
DB_HOST=db
DB_PORT=5432
REDIS_HOST=redis
REDIS_PORT=6379
```

### 生产环境

**必需的环境变量**:
```bash
# .env.production
DJANGO_SECRET_KEY=<随机生成的密钥>
DB_PASSWORD=<强密码>
JWT_SECRET_KEY=<随机生成的密钥>

# backend/.env.production
DEBUG=False
DJANGO_SETTINGS_MODULE=config.settings.production
DB_NAME=blog_db
DB_USER=blog_user
DB_PASSWORD=<与上面相同>
DB_HOST=db
DB_PORT=5432
REDIS_HOST=redis
REDIS_PORT=6379
ALLOWED_HOSTS=benevolence.com.cn,www.benevolence.com.cn
```

**可选的环境变量**:
```bash
# 备份配置
BACKUP_STORAGE_PATH=/path/to/backup/storage
BACKUP_NOTIFICATION_URL=https://your-notification-service.com/webhook

# 监控配置
PROMETHEUS_ENABLED=True
GRAFANA_ADMIN_PASSWORD=<强密码>
```

## 故障排查

### 问题1: 脚本权限不足

**症状**: `Permission denied`

**解决方案**:
```bash
chmod +x scripts/*.sh
```

### 问题2: Docker未运行

**症状**: `Cannot connect to the Docker daemon`

**解决方案**:
- Windows: 启动Docker Desktop
- Linux: `sudo systemctl start docker`
- Mac: 启动Docker Desktop

### 问题3: 端口冲突

**症状**: `port is already allocated`

**解决方案**:
```bash
# 查找占用端口的进程
netstat -ano | findstr :8000  # Windows
lsof -i :8000                 # Linux/Mac

# 停止冲突的服务或修改端口配置
```

### 问题4: 环境变量未设置

**症状**: `错误: 环境变量 DJANGO_SECRET_KEY 未设置`

**解决方案**:
```bash
# 生成密钥
python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"

# 设置到 .env.production
echo "DJANGO_SECRET_KEY=<生成的密钥>" >> .env.production
```

### 问题5: 数据库迁移失败

**症状**: `数据库迁移失败`

**解决方案**:
```bash
# 检查数据库日志
docker-compose -f docker-compose.prod.yml logs db

# 手动执行迁移
docker-compose -f docker-compose.prod.yml run --rm backend python manage.py migrate

# 检查迁移状态
docker-compose -f docker-compose.prod.yml run --rm backend python manage.py showmigrations
```

## 最佳实践

### 1. 部署前检查清单

- [ ] 代码已通过测试
- [ ] 已备份生产数据库
- [ ] 已配置所有环境变量
- [ ] 已通知用户维护时间
- [ ] 已准备回滚方案
- [ ] 已检查磁盘空间

### 2. 备份策略

- **频率**: 每日自动备份
- **保留**: 最近7天的备份
- **验证**: 定期测试备份恢复
- **存储**: 本地 + 远程双重备份

### 3. 部署流程

1. **准备阶段**
   - 在测试环境验证
   - 备份生产数据库
   - 通知用户维护

2. **部署阶段**
   - 执行部署脚本
   - 监控部署过程
   - 记录部署日志

3. **验证阶段**
   - 检查服务状态
   - 测试关键功能
   - 监控应用日志

4. **回滚准备**
   - 如有问题立即回滚
   - 分析失败原因
   - 修复后重新部署

### 4. 监控和维护

```bash
# 查看服务状态
docker-compose -f docker-compose.prod.yml ps

# 查看资源使用
docker stats

# 查看日志
docker-compose -f docker-compose.prod.yml logs -f --tail=100

# 检查磁盘空间
df -h

# 清理未使用的镜像
docker image prune -a
```

## 安全建议

1. **环境变量安全**
   - 使用强密码和随机密钥
   - 不要将 `.env.production` 提交到Git
   - 定期更换敏感凭证

2. **备份安全**
   - 加密备份文件
   - 限制备份文件访问权限
   - 安全存储备份密钥

3. **脚本安全**
   - 限制脚本执行权限（chmod 750）
   - 只允许授权用户执行
   - 记录脚本执行日志

4. **网络安全**
   - 使用HTTPS访问生产环境
   - 配置防火墙规则
   - 限制数据库外部访问

## 性能优化

### 1. 镜像构建优化

```bash
# 使用构建缓存
docker-compose -f docker-compose.prod.yml build

# 无缓存构建（确保最新）
docker-compose -f docker-compose.prod.yml build --no-cache

# 并行构建
docker-compose -f docker-compose.prod.yml build --parallel
```

### 2. 数据库备份优化

```bash
# 使用并行导出（PostgreSQL 9.3+）
pg_dump -j 4 -Fd -f backup_dir

# 使用自定义格式（更快的恢复）
pg_dump -Fc -f backup.dump
```

### 3. 服务启动优化

```bash
# 只启动必需的服务
docker-compose -f docker-compose.prod.yml up -d db redis backend

# 分阶段启动
docker-compose -f docker-compose.prod.yml up -d db redis
sleep 10
docker-compose -f docker-compose.prod.yml up -d backend
```

## 相关文档

- [Docker部署配置设计文档](../.kiro/specs/docker-deployment-configuration/design.md)
- [Docker部署配置需求文档](../.kiro/specs/docker-deployment-configuration/requirements.md)
- [Docker部署配置任务列表](../.kiro/specs/docker-deployment-configuration/tasks.md)
- [脚本使用指南](../scripts/README.md)
- [快速开始指南](./QUICK_START_ENV.md)

## 获取帮助

如果遇到问题：

1. 查看脚本输出的错误信息
2. 检查Docker容器日志
3. 参考本文档的故障排查部分
4. 查看相关文档
5. 联系技术支持团队

---

**文档版本**: 1.0.0  
**最后更新**: 2026-01-06  
**维护者**: 开发团队
