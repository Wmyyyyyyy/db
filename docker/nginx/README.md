# Nginx反向代理配置

本目录包含Nginx反向代理的Docker配置和相关文件。

## 目录结构

```
docker/nginx/
├── Dockerfile              # Nginx Docker镜像
├── nginx.dev.conf         # 开发环境配置
├── nginx.prod.conf        # 生产环境配置
├── ssl/                   # SSL证书目录
│   ├── .gitkeep
│   └── README.md          # SSL证书管理文档
└── README.md              # 本文件
```

## 配置说明

### Dockerfile

基于 `nginx:1.25-alpine` 镜像构建，包含：
- 自定义Nginx配置
- SSL证书目录
- 健康检查
- 日志目录

### 开发环境配置 (nginx.dev.conf)

**特点**：
- HTTP协议（端口80）
- 支持Vite热更新（WebSocket）
- 宽松的CORS配置
- 详细的日志输出

**服务代理**：
- `/api/` → backend:8000 (Django API)
- `/media/` → backend:8000 (媒体文件)
- `/static/` → backend:8000 (静态文件)
- `/admin-panel/` → admin-client:5174 (管理后台)
- `/` → web-client:5173 (Web客户端)

### 生产环境配置 (nginx.prod.conf)

**特点**：
- HTTPS协议（端口443）
- HTTP自动重定向到HTTPS
- 严格的安全头配置
- Gzip压缩
- 静态文件缓存
- OCSP Stapling

**安全配置**：
- TLS 1.2/1.3
- HSTS (Strict-Transport-Security)
- X-Frame-Options
- X-Content-Type-Options
- X-XSS-Protection
- Content-Security-Policy

**缓存策略**：
- API响应：不缓存
- 静态文件：30天
- 媒体文件：7天
- HTML文件：不缓存
- JS/CSS文件：1年

## 使用方法

### 开发环境

1. 确保docker-compose.dev.yml中配置了nginx服务：
```yaml
services:
  nginx:
    build:
      context: ./docker/nginx
      dockerfile: Dockerfile
    volumes:
      - ./docker/nginx/nginx.dev.conf:/etc/nginx/conf.d/default.conf
    ports:
      - "80:80"
    depends_on:
      - backend
      - web-client
      - admin-client
```

2. 启动服务：
```bash
docker-compose -f docker-compose.dev.yml up -d
```

3. 访问：
- Web客户端: http://localhost
- 管理后台: http://localhost/admin-panel/
- API: http://localhost/api/

### 生产环境

1. 获取SSL证书（首次部署）：
```bash
# 使用提供的脚本
chmod +x scripts/setup-letsencrypt.sh
sudo ./scripts/setup-letsencrypt.sh
```

2. 确保docker-compose.prod.yml中配置了nginx服务：
```yaml
services:
  nginx:
    build:
      context: ./docker/nginx
      dockerfile: Dockerfile
    volumes:
      - ./docker/nginx/nginx.prod.conf:/etc/nginx/conf.d/default.conf
      - ./docker/nginx/ssl:/etc/nginx/ssl:ro
      - static_files:/app/static:ro
      - media_files:/app/media:ro
      - web_dist:/usr/share/nginx/html/web:ro
      - admin_dist:/usr/share/nginx/html/admin:ro
    ports:
      - "80:80"
      - "443:443"
    depends_on:
      - backend
```

3. 启动服务：
```bash
docker-compose -f docker-compose.prod.yml up -d
```

4. 访问：
- Web客户端: https://benevolence.com.cn
- 管理后台: https://benevolence.com.cn/admin-panel/
- API: https://benevolence.com.cn/api/

## SSL证书管理

详见 [ssl/README.md](./ssl/README.md)

### 快速开始

**开发/测试环境（自签名证书）**：
```bash
chmod +x scripts/generate-ssl-cert.sh
./scripts/generate-ssl-cert.sh
```

**生产环境（Let's Encrypt）**：
```bash
chmod +x scripts/setup-letsencrypt.sh
sudo ./scripts/setup-letsencrypt.sh
```

**自动续期**：
```bash
# 编辑crontab
crontab -e

# 添加以下行（每天凌晨2点检查）
0 2 * * * /path/to/project/scripts/renew-ssl.sh >> /var/log/ssl-renew.log 2>&1
```

## 健康检查

Nginx配置了健康检查端点：

```bash
# 检查服务状态
curl http://localhost/health

# 预期响应
healthy
```

## 日志管理

### 日志位置

- 开发环境：
  - 访问日志: `/var/log/nginx/access.log`
  - 错误日志: `/var/log/nginx/error.log`

- 生产环境：
  - HTTP访问日志: `/var/log/nginx/http_access.log`
  - HTTP错误日志: `/var/log/nginx/http_error.log`
  - HTTPS访问日志: `/var/log/nginx/https_access.log`
  - HTTPS错误日志: `/var/log/nginx/https_error.log`

### 查看日志

```bash
# 查看Nginx容器日志
docker-compose logs nginx

# 实时查看日志
docker-compose logs -f nginx

# 进入容器查看日志文件
docker-compose exec nginx tail -f /var/log/nginx/access.log
```

## 性能优化

### 连接优化

- Keepalive连接：65秒
- 上游连接池：32个连接
- 缓冲区优化

### 压缩优化

- Gzip压缩：启用
- 压缩级别：6
- 最小压缩大小：1KB
- 压缩类型：text/*, application/json, application/javascript等

### 缓存优化

- 静态文件：30天强缓存
- 媒体文件：7天缓存
- HTML文件：不缓存
- API响应：不缓存

## 故障排查

### 常见问题

1. **502 Bad Gateway**
   - 检查后端服务是否启动
   - 检查服务名称是否正确
   - 查看后端日志

2. **SSL证书错误**
   - 检查证书文件是否存在
   - 检查证书是否过期
   - 验证证书和私钥是否匹配

3. **CORS错误**
   - 开发环境：检查nginx.dev.conf中的CORS配置
   - 生产环境：检查前端API_BASE_URL配置

4. **静态文件404**
   - 检查卷挂载是否正确
   - 检查文件路径配置
   - 验证文件权限

### 调试命令

```bash
# 测试Nginx配置
docker-compose exec nginx nginx -t

# 重新加载配置
docker-compose exec nginx nginx -s reload

# 查看Nginx版本
docker-compose exec nginx nginx -v

# 查看编译参数
docker-compose exec nginx nginx -V
```

## 安全建议

1. **定期更新**
   - 更新Nginx镜像
   - 更新SSL证书
   - 更新安全配置

2. **监控日志**
   - 定期检查访问日志
   - 监控异常请求
   - 设置告警

3. **限制访问**
   - 配置IP白名单（如需要）
   - 限制请求速率
   - 防止DDoS攻击

4. **备份配置**
   - 定期备份配置文件
   - 版本控制管理
   - 文档化变更

## 性能测试

### 使用Apache Bench测试

```bash
# 测试API性能
ab -n 1000 -c 10 https://benevolence.com.cn/api/v1/health/

# 测试静态文件
ab -n 1000 -c 10 https://benevolence.com.cn/
```

### 使用wrk测试

```bash
# 安装wrk
sudo apt-get install wrk

# 测试性能
wrk -t4 -c100 -d30s https://benevolence.com.cn/
```

## SSL配置验证

### 在线工具

- [SSL Labs](https://www.ssllabs.com/ssltest/)
- [SSL Checker](https://www.sslshopper.com/ssl-checker.html)

### 命令行工具

```bash
# 测试SSL连接
openssl s_client -connect benevolence.com.cn:443 -servername benevolence.com.cn

# 检查证书信息
echo | openssl s_client -connect benevolence.com.cn:443 -servername benevolence.com.cn 2>/dev/null | openssl x509 -noout -text

# 检查证书到期时间
echo | openssl s_client -connect benevolence.com.cn:443 -servername benevolence.com.cn 2>/dev/null | openssl x509 -noout -dates
```

## 参考资源

- [Nginx官方文档](https://nginx.org/en/docs/)
- [Nginx配置生成器](https://www.digitalocean.com/community/tools/nginx)
- [Mozilla SSL配置生成器](https://ssl-config.mozilla.org/)
- [Let's Encrypt文档](https://letsencrypt.org/docs/)

## 维护清单

- [ ] 每月检查SSL证书到期时间
- [ ] 每季度更新Nginx镜像
- [ ] 每季度审查安全配置
- [ ] 每半年进行性能测试
- [ ] 定期备份配置文件
- [ ] 监控日志文件大小
- [ ] 检查磁盘空间使用
