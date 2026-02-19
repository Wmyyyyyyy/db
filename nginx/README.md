# Nginx 配置说明

## 文件说明

- `myblog.conf` - 静心启慧博客系统的 Nginx 配置文件

## 使用方法

### 方法一：手动部署

```bash
# 复制配置文件到 Nginx 配置目录
sudo cp myblog.conf /etc/nginx/sites-available/myblog

# 创建软链接
sudo ln -sf /etc/nginx/sites-available/myblog /etc/nginx/sites-enabled/

# 删除默认配置
sudo rm -f /etc/nginx/sites-enabled/default

# 测试配置
sudo nginx -t

# 重载 Nginx
sudo systemctl reload nginx
```

### 方法二：使用部署脚本

```bash
# 运行部署脚本，会自动配置 Nginx
cd /www/wwwroot/myblog
bash deploy-ubuntu.sh
```

## 配置说明

| 路径 | 说明 |
|------|------|
| `/` | 前端静态文件 (web-client) |
| `/admin-panel/` | 管理后台 (admin-client) |
| `/api/` | 后端 API 代理 |
| `/ws/` | WebSocket 代理 |
| `/django-admin/` | Django 管理后台 |
| `/media/` | 用户上传的媒体文件 |
| `/static/` | Django 静态文件 |

## SSL 证书

证书路径：`/etc/letsencrypt/live/benevolence.com.cn/`

自动续期已配置 crontab：
```
0 3 * * * certbot renew --quiet --post-hook 'systemctl reload nginx'
```

## 常用命令

```bash
# 测试配置
sudo nginx -t

# 重载配置
sudo systemctl reload nginx

# 重启 Nginx
sudo systemctl restart nginx

# 查看状态
sudo systemctl status nginx

# 查看错误日志
sudo tail -f /var/log/nginx/error.log
```
