# 部署脚本使用指南

本目录包含用于开发、部署、备份和回滚的自动化脚本。

## 脚本列表

### 1. 开发环境脚本

#### `dev-start.sh` / `dev-start.bat`
启动开发环境的脚本，支持Linux/Mac和Windows系统。

**功能**:
- 检查Docker环境
- 检查并创建环境变量文件
- 启动所有开发服务
- 显示服务状态和访问地址

**使用方法**:

Linux/Mac:
```bash
chmod +x scripts/dev-start.sh
./scripts/dev-start.sh
```

Windows:
```cmd
scripts\dev-start.bat
```

**服务访问地址**:
- 后端API: http://localhost:8000
- Web客户端: http://localhost:5173
- 管理后台: http://localhost:5174
- PostgreSQL: localhost:5432
- Redis: localhost:6379

---

### 2. 生产环境部署脚本

#### `prod-deploy.sh`
生产环境部署脚本，用于构建和部署生产服务。

**功能**:
- 检查环境变量配置
- 创建备份标签
- 构建生产Docker镜像
- 执行数据库迁移
- 启动生产服务
- 验证部署状态

**使用方法**:

```bash
chmod +x scripts/prod-deploy.sh
./scripts/prod-deploy.sh
```

**前置要求**:
- 已配置 `.env.production`
- 已配置 `backend/.env.production`
- 已配置 `web-client/.env.production`
- 已配置 `admin-client/.env.production`
- 已设置必需的环境变量（DJANGO_SECRET_KEY, DB_PASSWORD, JWT_SECRET_KEY）

**部署流程**:
1. 停止现有服务
2. 构建新的Docker镜像
3. 执行数据库迁移
4. 启动生产服务
5. 验证服务健康状态

---

### 3. 数据库备份脚本

#### `backup-db.sh`
数据库备份脚本，用于导出和压缩数据库数据。

**功能**:
- 导出PostgreSQL数据库
- 压缩备份文件（gzip）
- 可选上传到备份存储
- 自动清理旧备份（保留7天）

**使用方法**:

```bash
chmod +x scripts/backup-db.sh
./scripts/backup-db.sh
```

**备份位置**:
- 本地: `./backups/database/db-backup-YYYYMMDD-HHMMSS.sql.gz`
- 远程: 配置 `BACKUP_STORAGE_PATH` 环境变量

**配置选项**:
- `BACKUP_STORAGE_PATH`: 远程备份存储路径（可选）
- `BACKUP_NOTIFICATION_URL`: 备份通知URL（可选）

**自动备份**:

可以使用cron定时任务自动备份：

```bash
# 每天凌晨2点备份
0 2 * * * /path/to/scripts/backup-db.sh >> /var/log/backup.log 2>&1
```

---

### 4. 数据库恢复脚本

#### `restore-db.sh`
数据库恢复脚本，用于从备份文件恢复数据库。

**功能**:
- 从备份文件恢复数据库
- 自动解压压缩文件
- 验证数据完整性
- 安全停止和重启服务

**使用方法**:

```bash
chmod +x scripts/restore-db.sh
./scripts/restore-db.sh <备份文件名>
```

**示例**:

```bash
# 恢复指定备份
./scripts/restore-db.sh db-backup-20260106-120000.sql.gz

# 查看可用备份
ls -lh ./backups/database/
```

**注意事项**:
- ⚠️ 恢复操作会覆盖当前数据库
- 建议在恢复前先备份当前数据库
- 恢复过程中会自动停止后端服务

---

### 5. 服务回滚脚本

#### `rollback.sh`
服务回滚脚本，用于回滚到之前的版本。

**功能**:
- 停止当前服务
- 恢复备份镜像
- 重启服务
- 验证服务状态

**使用方法**:

```bash
chmod +x scripts/rollback.sh

# 回滚到指定版本
./scripts/rollback.sh backup-20260106-120000

# 回滚到最近的备份
./scripts/rollback.sh
```

**查看可用备份**:

```bash
docker images | grep backup-
```

**回滚流程**:
1. 停止当前服务
2. 创建当前镜像的备份（以防回滚失败）
3. 恢复指定备份镜像为latest
4. 重启服务
5. 验证服务健康状态

---

### 6. 数据库初始化脚本

#### `migrate.sh`
数据库迁移脚本，用于执行Django数据库迁移。

**功能**:
- 等待数据库就绪
- 执行Django迁移
- 验证迁移成功
- 显示迁移状态

**使用方法**:

```bash
chmod +x scripts/migrate.sh
./scripts/migrate.sh
```

**环境变量**:
- `DB_HOST`: 数据库主机
- `DB_PORT`: 数据库端口
- `DB_NAME`: 数据库名称
- `DB_USER`: 数据库用户
- `DB_PASSWORD`: 数据库密码

---

#### `load-initial-data.sh`
初始数据加载脚本，用于创建管理员账户和测试数据。

**功能**:
- 创建管理员账户
- 加载测试数据（仅开发环境）
- 显示数据统计

**使用方法**:

```bash
chmod +x scripts/load-initial-data.sh
./scripts/load-initial-data.sh
```

**环境变量**:
- `ENVIRONMENT`: 环境类型（development/production）
- `ADMIN_USERNAME`: 管理员用户名（默认: admin）
- `ADMIN_EMAIL`: 管理员邮箱（默认: admin@example.com）
- `ADMIN_PASSWORD`: 管理员密码（默认: admin123）

**注意事项**:
- 测试数据仅在开发环境加载
- 生产环境请立即修改默认管理员密码
- 脚本具有幂等性，重复执行不会创建重复数据

---

#### `init-db.sh`
数据库初始化主脚本，具有幂等性。

**功能**:
- 检查数据库是否已初始化
- 跳过已完成的步骤
- 记录初始化状态
- 支持重置和查看状态

**使用方法**:

```bash
chmod +x scripts/init-db.sh

# 正常初始化
./scripts/init-db.sh

# 查看初始化状态
./scripts/init-db.sh --status

# 重置初始化状态（强制重新初始化）
./scripts/init-db.sh --reset

# 显示帮助信息
./scripts/init-db.sh --help
```

**初始化步骤**:
1. 执行数据库迁移
2. 创建管理员账户
3. 加载测试数据（仅开发环境）

**状态文件**:
- 位置: `backend/.db_init_status`
- 记录已完成的初始化步骤
- 确保幂等性，避免重复执行

**幂等性保证**:
- 每个步骤执行前检查是否已完成
- 已完成的步骤自动跳过
- 可以安全地多次运行脚本

---

## 常见使用场景

### 场景1: 首次启动开发环境

```bash
# Linux/Mac
./scripts/dev-start.sh

# Windows
scripts\dev-start.bat

# 初始化数据库（首次运行）
./scripts/init-db.sh
```

### 场景2: 部署到生产环境

```bash
# 1. 确保环境变量已配置
# 2. 执行部署
./scripts/prod-deploy.sh

# 3. 初始化数据库（首次部署）
./scripts/init-db.sh

# 4. 验证部署
docker-compose -f docker-compose.prod.yml ps
curl http://localhost:8000/api/v1/health/
```

### 场景3: 定期备份数据库

```bash
# 手动备份
./scripts/backup-db.sh

# 设置自动备份（cron）
crontab -e
# 添加: 0 2 * * * /path/to/scripts/backup-db.sh
```

### 场景4: 部署失败需要回滚

```bash
# 1. 查看可用备份
docker images | grep backup-

# 2. 回滚到指定版本
./scripts/rollback.sh backup-20260106-120000

# 3. 验证服务
docker-compose -f docker-compose.prod.yml ps
```

### 场景5: 数据库损坏需要恢复

```bash
# 1. 查看可用备份
ls -lh ./backups/database/

# 2. 恢复数据库
./scripts/restore-db.sh db-backup-20260106-120000.sql.gz

# 3. 验证数据
docker-compose -f docker-compose.prod.yml logs backend
```

### 场景6: 重新初始化数据库

```bash
# 1. 查看当前初始化状态
./scripts/init-db.sh --status

# 2. 重置并重新初始化
./scripts/init-db.sh --reset

# 3. 验证初始化结果
docker-compose exec backend python manage.py shell -c "from apps.users.models import User; print(f'用户数: {User.objects.count()}')"
```

---

## 故障排查

### 问题1: Docker未运行

**错误信息**: `错误: Docker未运行`

**解决方案**:
- Windows: 启动Docker Desktop
- Linux: `sudo systemctl start docker`
- Mac: 启动Docker Desktop

### 问题2: 环境变量文件缺失

**错误信息**: `错误: .env.production文件不存在`

**解决方案**:
```bash
# 从示例文件创建
cp .env.production.example .env.production
cp backend/.env.production.example backend/.env.production
cp web-client/.env.production.example web-client/.env.production
cp admin-client/.env.production.example admin-client/.env.production

# 编辑并配置必需的环境变量
```

### 问题3: 数据库连接失败

**错误信息**: `错误: 数据库容器未运行`

**解决方案**:
```bash
# 启动数据库
docker-compose -f docker-compose.prod.yml up -d db

# 检查数据库日志
docker-compose -f docker-compose.prod.yml logs db
```

### 问题4: 端口被占用

**错误信息**: `Bind for 0.0.0.0:8000 failed: port is already allocated`

**解决方案**:
```bash
# 查找占用端口的进程
# Windows
netstat -ano | findstr :8000

# Linux/Mac
lsof -i :8000

# 停止占用端口的进程或修改docker-compose配置
```

### 问题5: 权限不足

**错误信息**: `Permission denied`

**解决方案**:
```bash
# 给脚本添加执行权限
chmod +x scripts/*.sh

# 或使用sudo运行（不推荐）
sudo ./scripts/prod-deploy.sh
```

---

## 最佳实践

### 1. 部署前检查清单

- [ ] 已备份当前数据库
- [ ] 已配置所有环境变量
- [ ] 已测试新版本功能
- [ ] 已通知用户维护时间
- [ ] 已准备回滚方案

### 2. 备份策略

- 每日自动备份数据库
- 保留最近7天的备份
- 重要更新前手动备份
- 定期测试备份恢复

### 3. 部署流程

1. 在测试环境验证
2. 备份生产数据库
3. 执行部署脚本
4. 验证服务状态
5. 监控应用日志
6. 如有问题立即回滚

### 4. 监控和日志

```bash
# 查看所有服务日志
docker-compose -f docker-compose.prod.yml logs -f

# 查看特定服务日志
docker-compose -f docker-compose.prod.yml logs -f backend

# 查看最近100行日志
docker-compose -f docker-compose.prod.yml logs --tail=100 backend
```

---

## 安全注意事项

1. **环境变量保护**
   - 不要将 `.env.production` 提交到Git
   - 使用强密码和随机密钥
   - 定期更换敏感凭证

2. **备份安全**
   - 加密备份文件
   - 限制备份文件访问权限
   - 安全存储备份密钥

3. **脚本权限**
   - 限制脚本执行权限
   - 只允许授权用户执行
   - 记录脚本执行日志

4. **网络安全**
   - 使用HTTPS访问生产环境
   - 配置防火墙规则
   - 限制数据库外部访问

---

## 获取帮助

如果遇到问题，请：

1. 查看脚本输出的错误信息
2. 检查Docker容器日志
3. 参考本文档的故障排查部分
4. 查看项目文档: `docs/`
5. 联系技术支持团队

---

**最后更新**: 2026-01-06  
**维护者**: 开发团队
