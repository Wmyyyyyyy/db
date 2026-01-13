#!/bin/bash

# Let's Encrypt证书设置脚本
# 用途：首次获取Let's Encrypt SSL证书

set -e

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 配置
DOMAIN="benevolence.com.cn"
EMAIL="your-email@example.com"  # 修改为实际邮箱
SSL_DIR="./docker/nginx/ssl"
CERTBOT_DIR="./docker/certbot"

echo -e "${BLUE}=== Let's Encrypt SSL证书设置 ===${NC}"
echo ""

# 检查是否为root用户
if [ "$EUID" -ne 0 ]; then 
    echo -e "${YELLOW}提示: 建议使用sudo运行此脚本${NC}"
fi

# 检查域名解析
echo -e "${YELLOW}1. 检查域名解析...${NC}"
if ! host $DOMAIN > /dev/null 2>&1; then
    echo -e "${RED}警告: 域名 $DOMAIN 无法解析${NC}"
    echo "请确保域名已正确配置DNS记录指向此服务器"
    read -p "是否继续？(y/n) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
else
    echo -e "${GREEN}✓ 域名解析正常${NC}"
fi

# 选择获取证书的方法
echo ""
echo -e "${YELLOW}2. 选择获取证书的方法：${NC}"
echo "  1) Standalone模式（需要停止Nginx）"
echo "  2) Webroot模式（推荐，无需停止服务）"
echo "  3) Docker Certbot"
read -p "请选择 (1-3): " method

case $method in
    1)
        echo ""
        echo -e "${YELLOW}使用Standalone模式...${NC}"
        
        # 检查Certbot
        if ! command -v certbot &> /dev/null; then
            echo -e "${RED}错误: 未找到Certbot${NC}"
            echo "请先安装Certbot："
            echo "  Ubuntu/Debian: sudo apt-get install certbot"
            echo "  CentOS/RHEL: sudo yum install certbot"
            exit 1
        fi
        
        # 停止Nginx（如果正在运行）
        echo "停止Nginx服务..."
        docker-compose -f docker-compose.prod.yml stop nginx 2>/dev/null || true
        
        # 获取证书
        echo "获取SSL证书..."
        certbot certonly --standalone \
            -d $DOMAIN \
            -d www.$DOMAIN \
            --email $EMAIL \
            --agree-tos \
            --no-eff-email
        
        # 复制证书
        mkdir -p $SSL_DIR
        cp /etc/letsencrypt/live/$DOMAIN/fullchain.pem $SSL_DIR/
        cp /etc/letsencrypt/live/$DOMAIN/privkey.pem $SSL_DIR/
        cp /etc/letsencrypt/live/$DOMAIN/chain.pem $SSL_DIR/
        
        # 设置权限
        chmod 644 $SSL_DIR/fullchain.pem
        chmod 644 $SSL_DIR/chain.pem
        chmod 600 $SSL_DIR/privkey.pem
        
        echo -e "${GREEN}✓ 证书获取成功${NC}"
        ;;
        
    2)
        echo ""
        echo -e "${YELLOW}使用Webroot模式...${NC}"
        
        # 检查Certbot
        if ! command -v certbot &> /dev/null; then
            echo -e "${RED}错误: 未找到Certbot${NC}"
            exit 1
        fi
        
        # 创建webroot目录
        mkdir -p /var/www/certbot
        
        # 获取证书
        echo "获取SSL证书..."
        certbot certonly --webroot \
            --webroot-path=/var/www/certbot \
            -d $DOMAIN \
            -d www.$DOMAIN \
            --email $EMAIL \
            --agree-tos \
            --no-eff-email
        
        # 复制证书
        mkdir -p $SSL_DIR
        cp /etc/letsencrypt/live/$DOMAIN/fullchain.pem $SSL_DIR/
        cp /etc/letsencrypt/live/$DOMAIN/privkey.pem $SSL_DIR/
        cp /etc/letsencrypt/live/$DOMAIN/chain.pem $SSL_DIR/
        
        # 设置权限
        chmod 644 $SSL_DIR/fullchain.pem
        chmod 644 $SSL_DIR/chain.pem
        chmod 600 $SSL_DIR/privkey.pem
        
        echo -e "${GREEN}✓ 证书获取成功${NC}"
        ;;
        
    3)
        echo ""
        echo -e "${YELLOW}使用Docker Certbot...${NC}"
        
        # 创建目录
        mkdir -p $CERTBOT_DIR/conf
        mkdir -p $CERTBOT_DIR/www
        
        # 使用Docker获取证书
        echo "获取SSL证书..."
        docker run -it --rm \
            -v $(pwd)/$CERTBOT_DIR/conf:/etc/letsencrypt \
            -v $(pwd)/$CERTBOT_DIR/www:/var/www/certbot \
            certbot/certbot certonly \
            --webroot \
            --webroot-path=/var/www/certbot \
            -d $DOMAIN \
            -d www.$DOMAIN \
            --email $EMAIL \
            --agree-tos \
            --no-eff-email
        
        # 复制证书
        mkdir -p $SSL_DIR
        cp $CERTBOT_DIR/conf/live/$DOMAIN/fullchain.pem $SSL_DIR/
        cp $CERTBOT_DIR/conf/live/$DOMAIN/privkey.pem $SSL_DIR/
        cp $CERTBOT_DIR/conf/live/$DOMAIN/chain.pem $SSL_DIR/
        
        # 设置权限
        chmod 644 $SSL_DIR/fullchain.pem
        chmod 644 $SSL_DIR/chain.pem
        chmod 600 $SSL_DIR/privkey.pem
        
        echo -e "${GREEN}✓ 证书获取成功${NC}"
        ;;
        
    *)
        echo -e "${RED}无效的选择${NC}"
        exit 1
        ;;
esac

# 显示证书信息
echo ""
echo -e "${YELLOW}3. 证书信息：${NC}"
openssl x509 -in $SSL_DIR/fullchain.pem -noout -subject -dates

# 设置自动续期
echo ""
echo -e "${YELLOW}4. 设置自动续期...${NC}"
echo "添加cron任务以自动续期证书"
echo ""
echo "请手动添加以下cron任务（使用 'crontab -e'）："
echo -e "${GREEN}0 2 * * * $(pwd)/scripts/renew-ssl.sh >> /var/log/ssl-renew.log 2>&1${NC}"
echo ""

# 完成
echo -e "${GREEN}=== 设置完成！ ===${NC}"
echo ""
echo "证书文件位置："
echo "  - $SSL_DIR/fullchain.pem"
echo "  - $SSL_DIR/privkey.pem"
echo "  - $SSL_DIR/chain.pem"
echo ""
echo "下一步："
echo "  1. 启动生产环境: docker-compose -f docker-compose.prod.yml up -d"
echo "  2. 验证HTTPS访问: https://$DOMAIN"
echo "  3. 测试SSL配置: https://www.ssllabs.com/ssltest/"
echo ""
