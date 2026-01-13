# SSL证书管理

本目录用于存放SSL证书文件。

## 证书文件说明

生产环境需要以下证书文件：

- `fullchain.pem` - 完整证书链（包含服务器证书和中间证书）
- `privkey.pem` - 私钥文件
- `chain.pem` - 中间证书链（用于OCSP Stapling）

## 开发环境

开发环境使用HTTP，不需要SSL证书。

## 生产环境

### 使用Let's Encrypt获取免费SSL证书

#### 方法1：使用Certbot（推荐）

1. 安装Certbot：
```bash
# Ubuntu/Debian
sudo apt-get update
sudo apt-get install certbot

# CentOS/RHEL
sudo yum install certbot
```

2. 获取证书（使用standalone模式）：
```bash
sudo certbot certonly --standalone \
  -d benevolence.com.cn \
  -d www.benevolence.com.cn \
  --email your-email@example.com \
  --agree-tos \
  --no-eff-email
```

3. 证书文件位置：
```
/etc/letsencrypt/live/benevolence.com.cn/fullchain.pem
/etc/letsencrypt/live/benevolence.com.cn/privkey.pem
/etc/letsencrypt/live/benevolence.com.cn/chain.pem
```

4. 复制证书到项目目录：
```bash
sudo cp /etc/letsencrypt/live/benevolence.com.cn/fullchain.pem ./docker/nginx/ssl/
sudo cp /etc/letsencrypt/live/benevolence.com.cn/privkey.pem ./docker/nginx/ssl/
sudo cp /etc/letsencrypt/live/benevolence.com.cn/chain.pem ./docker/nginx/ssl/
sudo chmod 644 ./docker/nginx/ssl/*.pem
```

#### 方法2：使用Docker Certbot

1. 创建certbot目录：
```bash
mkdir -p ./docker/certbot/conf
mkdir -p ./docker/certbot/www
```

2. 获取证书：
```bash
docker run -it --rm \
  -v $(pwd)/docker/certbot/conf:/etc/letsencrypt \
  -v $(pwd)/docker/certbot/www:/var/www/certbot \
  certbot/certbot certonly \
  --webroot \
  --webroot-path=/var/www/certbot \
  -d benevolence.com.cn \
  -d www.benevolence.com.cn \
  --email your-email@example.com \
  --agree-tos \
  --no-eff-email
```

3. 复制证书：
```bash
cp ./docker/certbot/conf/live/benevolence.com.cn/fullchain.pem ./docker/nginx/ssl/
cp ./docker/certbot/conf/live/benevolence.com.cn/privkey.pem ./docker/nginx/ssl/
cp ./docker/certbot/conf/live/benevolence.com.cn/chain.pem ./docker/nginx/ssl/
```

### 证书自动续期

Let's Encrypt证书有效期为90天，需要定期续期。

#### 使用cron自动续期

1. 创建续期脚本 `scripts/renew-ssl.sh`：
```bash
#!/bin/bash

# 续期证书
certbot renew --quiet

# 复制新证书
cp /etc/letsencrypt/live/benevolence.com.cn/fullchain.pem /path/to/project/docker/nginx/ssl/
cp /etc/letsencrypt/live/benevolence.com.cn/privkey.pem /path/to/project/docker/nginx/ssl/
cp /etc/letsencrypt/live/benevolence.com.cn/chain.pem /path/to/project/docker/nginx/ssl/

# 重启Nginx容器
cd /path/to/project
docker-compose -f docker-compose.prod.yml restart nginx
```

2. 添加到crontab（每天凌晨2点检查）：
```bash
crontab -e

# 添加以下行
0 2 * * * /path/to/project/scripts/renew-ssl.sh >> /var/log/ssl-renew.log 2>&1
```

#### 使用Docker Compose自动续期

在 `docker-compose.prod.yml` 中添加certbot服务：

```yaml
services:
  certbot:
    image: certbot/certbot
    volumes:
      - ./docker/certbot/conf:/etc/letsencrypt
      - ./docker/certbot/www:/var/www/certbot
    entrypoint: "/bin/sh -c 'trap exit TERM; while :; do certbot renew; sleep 12h & wait $${!}; done;'"
```

### 使用自签名证书（仅用于测试）

如果只是测试HTTPS配置，可以使用自签名证书：

```bash
# 生成自签名证书
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout ./docker/nginx/ssl/privkey.pem \
  -out ./docker/nginx/ssl/fullchain.pem \
  -subj "/C=CN/ST=Beijing/L=Beijing/O=Test/CN=benevolence.com.cn"

# 复制为chain.pem
cp ./docker/nginx/ssl/fullchain.pem ./docker/nginx/ssl/chain.pem
```

**注意**：自签名证书会在浏览器中显示安全警告，仅用于开发测试。

## 证书权限

确保证书文件权限正确：

```bash
chmod 644 ./docker/nginx/ssl/fullchain.pem
chmod 644 ./docker/nginx/ssl/chain.pem
chmod 600 ./docker/nginx/ssl/privkey.pem
```

## 安全注意事项

1. **不要将证书文件提交到Git仓库**
   - 已在 `.gitignore` 中排除 `*.pem` 文件
   - 私钥文件必须保密

2. **定期更新证书**
   - Let's Encrypt证书有效期90天
   - 建议在到期前30天续期

3. **备份证书**
   - 定期备份证书文件
   - 保存在安全的位置

4. **监控证书到期时间**
   - 设置告警提醒
   - 确保自动续期正常工作

## 验证SSL配置

部署后验证SSL配置：

1. 使用在线工具：
   - [SSL Labs](https://www.ssllabs.com/ssltest/)
   - [SSL Checker](https://www.sslshopper.com/ssl-checker.html)

2. 使用命令行：
```bash
# 检查证书信息
openssl s_client -connect benevolence.com.cn:443 -servername benevolence.com.cn

# 检查证书到期时间
echo | openssl s_client -connect benevolence.com.cn:443 -servername benevolence.com.cn 2>/dev/null | openssl x509 -noout -dates
```

## 故障排查

### 证书文件不存在

错误：`nginx: [emerg] cannot load certificate`

解决：
1. 检查证书文件是否存在
2. 检查文件路径是否正确
3. 检查文件权限

### 证书和私钥不匹配

错误：`SSL: error:0B080074:x509 certificate routines`

解决：
1. 确保使用匹配的证书和私钥
2. 重新生成证书

### 证书过期

错误：浏览器显示证书过期

解决：
1. 续期证书
2. 重启Nginx容器

## 参考资源

- [Let's Encrypt官方文档](https://letsencrypt.org/docs/)
- [Certbot文档](https://certbot.eff.org/docs/)
- [Nginx SSL配置](https://nginx.org/en/docs/http/configuring_https_servers.html)
- [Mozilla SSL配置生成器](https://ssl-config.mozilla.org/)
