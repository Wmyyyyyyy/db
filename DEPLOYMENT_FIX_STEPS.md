# 部署修复步骤

## 问题汇总

1. ✅ **Nginx日志格式重复定义** - 已修复
2. ⚠️ **静态文件权限错误** - 需要在服务器上执行修复

## 在服务器上执行的步骤

### 方法1：使用自动修复脚本（推荐）

```bash
# 1. 上传最新代码到服务器
git pull

# 2. 给脚本添加执行权限
chmod +x fix-permissions.sh

# 3. 运行修复脚本
./fix-permissions.sh

# 4. 查看日志确认启动成功
docker logs -f backend
```

### 方法2：手动修复

```bash
# 1. 停止所有容器
docker-compose down

# 2. 查找volume位置并修复权限
STATIC_VOLUME=$(docker volume inspect blog_static_volume --format '{{ .Mountpoint }}' 2>/dev/null)
MEDIA_VOLUME=$(docker volume inspect blog_media_volume --format '{{ .Mountpoint }}' 2>/dev/null)

# 如果volume存在，修复权限
if [ -n "$STATIC_VOLUME" ]; then
    sudo chmod -R 777 "$STATIC_VOLUME"
fi

if [ -n "$MEDIA_VOLUME" ]; then
    sudo chmod -R 777 "$MEDIA_VOLUME"
fi

# 3. 重新构建backend镜像
docker-compose build backend

# 4. 启动所有容器
docker-compose up -d

# 5. 查看日志
docker logs -f backend
```

### 方法3：删除volume重新创建（会丢失数据）

```bash
# 1. 停止并删除所有容器
docker-compose down -v

# 2. 重新构建
docker-compose build

# 3. 启动
docker-compose up -d

# 4. 查看日志
docker logs -f backend
```

## 验证部署成功

```bash
# 1. 检查所有容器状态
docker-compose ps

# 应该看到所有容器都是 Up 状态

# 2. 检查backend日志
docker logs backend --tail 50

# 应该看到：
# - "Collecting static files..."
# - "Running database migrations..."
# - "Starting application server..."
# - 没有错误信息

# 3. 测试API
curl http://localhost/api/v1/health/

# 应该返回：{"status": "healthy"}

# 4. 测试Web界面
curl -I http://localhost/

# 应该返回 200 OK

# 5. 检查静态文件
docker exec backend ls -la /app/static/

# 应该看到 rest_framework, admin 等目录

# 6. 检查Nginx
docker logs nginx --tail 20

# 不应该有错误信息
```

## 修改的文件清单

### 1. backend/Dockerfile
- ✅ 移除构建时的 collectstatic
- ✅ 添加 entrypoint 脚本
- ✅ 安装 netcat-openbsd

### 2. backend/docker-entrypoint.sh（新文件）
- ✅ 等待数据库就绪
- ✅ 创建目录并设置权限
- ✅ 收集静态文件
- ✅ 运行数据库迁移
- ✅ 创建超级用户

### 3. docker/nginx/nginx.prod.conf
- ✅ 移除重复的 log_format 定义

### 4. fix-permissions.sh（新文件）
- ✅ 自动修复脚本

## 常见问题

### Q1: 如果backend容器一直重启怎么办？

```bash
# 查看详细日志
docker logs backend

# 检查数据库连接
docker-compose exec backend python manage.py check --database default

# 进入容器调试
docker-compose exec backend bash
```

### Q2: 如果静态文件还是有权限问题？

```bash
# 进入容器检查权限
docker exec backend ls -la /app/

# 手动修复权限
docker exec backend chmod -R 777 /app/static /app/media

# 手动收集静态文件
docker exec backend python manage.py collectstatic --noinput
```

### Q3: 如何重置所有数据？

```bash
# 停止并删除所有容器和volumes
docker-compose down -v

# 删除所有镜像（可选）
docker-compose down --rmi all

# 重新构建和启动
docker-compose build
docker-compose up -d
```

## 部署后检查清单

- [ ] 所有容器正常运行（docker-compose ps）
- [ ] Backend日志无错误（docker logs backend）
- [ ] Nginx日志无错误（docker logs nginx）
- [ ] API可以访问（curl http://localhost/api/v1/health/）
- [ ] Web界面可以访问（curl http://localhost/）
- [ ] 静态文件正常加载
- [ ] 数据库连接正常
- [ ] Redis连接正常

## 下一步

部署成功后，建议：

1. **配置SSL证书**：
   ```bash
   # 使用Let's Encrypt
   sudo certbot certonly --webroot -w /var/www/certbot \
     -d benevolence.com.cn -d www.benevolence.com.cn
   ```

2. **配置域名解析**：
   - 添加A记录指向服务器IP
   - 添加CNAME记录（www）

3. **配置防火墙**：
   ```bash
   sudo ufw allow 80/tcp
   sudo ufw allow 443/tcp
   sudo ufw enable
   ```

4. **设置自动备份**：
   - 数据库备份
   - 媒体文件备份

5. **配置监控**：
   - 访问 Grafana: http://benevolence.com.cn:3000
   - 访问 Prometheus: http://benevolence.com.cn:9090

## 联系支持

如果遇到问题，请提供：
1. 错误日志（docker logs backend）
2. 容器状态（docker-compose ps）
3. 系统信息（uname -a, docker version）
