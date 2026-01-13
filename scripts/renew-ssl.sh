#!/bin/bash

# SSL证书自动续期脚本
# 用途：自动续期Let's Encrypt证书并重启Nginx

set -e

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 配置
DOMAIN="benevolence.com.cn"
PROJECT_DIR="/path/to/project"  # 修改为实际项目路径
SSL_DIR="$PROJECT_DIR/docker/nginx/ssl"
LOG_FILE="/var/log/ssl-renew.log"

# 日志函数
log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" | tee -a "$LOG_FILE"
}

log "=== 开始SSL证书续期检查 ==="

# 检查Certbot
if ! command -v certbot &> /dev/null; then
    log "错误: 未找到Certbot，请先安装"
    exit 1
fi

# 检查证书到期时间
EXPIRY_DATE=$(echo | openssl s_client -connect $DOMAIN:443 -servername $DOMAIN 2>/dev/null | openssl x509 -noout -enddate | cut -d= -f2)
EXPIRY_EPOCH=$(date -d "$EXPIRY_DATE" +%s)
CURRENT_EPOCH=$(date +%s)
DAYS_LEFT=$(( ($EXPIRY_EPOCH - $CURRENT_EPOCH) / 86400 ))

log "当前证书到期时间: $EXPIRY_DATE"
log "剩余天数: $DAYS_LEFT 天"

# 如果剩余天数大于30天，跳过续期
if [ $DAYS_LEFT -gt 30 ]; then
    log "证书还有 $DAYS_LEFT 天到期，无需续期"
    exit 0
fi

log "证书即将到期，开始续期..."

# 续期证书
log "执行certbot renew..."
if certbot renew --quiet; then
    log "✓ 证书续期成功"
else
    log "✗ 证书续期失败"
    exit 1
fi

# 复制新证书到项目目录
log "复制新证书到项目目录..."
if [ -f "/etc/letsencrypt/live/$DOMAIN/fullchain.pem" ]; then
    cp /etc/letsencrypt/live/$DOMAIN/fullchain.pem $SSL_DIR/
    cp /etc/letsencrypt/live/$DOMAIN/privkey.pem $SSL_DIR/
    cp /etc/letsencrypt/live/$DOMAIN/chain.pem $SSL_DIR/
    
    # 设置权限
    chmod 644 $SSL_DIR/fullchain.pem
    chmod 644 $SSL_DIR/chain.pem
    chmod 600 $SSL_DIR/privkey.pem
    
    log "✓ 证书文件复制成功"
else
    log "✗ 证书文件不存在"
    exit 1
fi

# 重启Nginx容器
log "重启Nginx容器..."
cd $PROJECT_DIR
if docker-compose -f docker-compose.prod.yml restart nginx; then
    log "✓ Nginx容器重启成功"
else
    log "✗ Nginx容器重启失败"
    exit 1
fi

# 验证新证书
sleep 5
NEW_EXPIRY_DATE=$(echo | openssl s_client -connect $DOMAIN:443 -servername $DOMAIN 2>/dev/null | openssl x509 -noout -enddate | cut -d= -f2)
log "新证书到期时间: $NEW_EXPIRY_DATE"

log "=== SSL证书续期完成 ==="
