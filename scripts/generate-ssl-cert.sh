#!/bin/bash

# SSL证书生成脚本
# 用途：为开发/测试环境生成自签名SSL证书

set -e

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 配置
DOMAIN="benevolence.com.cn"
SSL_DIR="./docker/nginx/ssl"
DAYS=365

echo -e "${GREEN}=== SSL证书生成工具 ===${NC}"
echo ""

# 检查OpenSSL
if ! command -v openssl &> /dev/null; then
    echo -e "${RED}错误: 未找到OpenSSL，请先安装${NC}"
    exit 1
fi

# 创建SSL目录
mkdir -p "$SSL_DIR"

echo -e "${YELLOW}生成自签名SSL证书...${NC}"
echo "域名: $DOMAIN"
echo "有效期: $DAYS 天"
echo "输出目录: $SSL_DIR"
echo ""

# 生成私钥
echo -e "${YELLOW}1. 生成私钥...${NC}"
openssl genrsa -out "$SSL_DIR/privkey.pem" 2048

# 生成证书签名请求（CSR）
echo -e "${YELLOW}2. 生成证书签名请求...${NC}"
openssl req -new -key "$SSL_DIR/privkey.pem" \
    -out "$SSL_DIR/cert.csr" \
    -subj "/C=CN/ST=Beijing/L=Beijing/O=Benevolence/OU=IT/CN=$DOMAIN"

# 生成自签名证书
echo -e "${YELLOW}3. 生成自签名证书...${NC}"
openssl x509 -req -days $DAYS \
    -in "$SSL_DIR/cert.csr" \
    -signkey "$SSL_DIR/privkey.pem" \
    -out "$SSL_DIR/fullchain.pem" \
    -extfile <(printf "subjectAltName=DNS:$DOMAIN,DNS:www.$DOMAIN")

# 复制证书作为chain.pem
cp "$SSL_DIR/fullchain.pem" "$SSL_DIR/chain.pem"

# 删除临时CSR文件
rm "$SSL_DIR/cert.csr"

# 设置权限
chmod 644 "$SSL_DIR/fullchain.pem"
chmod 644 "$SSL_DIR/chain.pem"
chmod 600 "$SSL_DIR/privkey.pem"

echo ""
echo -e "${GREEN}✓ SSL证书生成成功！${NC}"
echo ""
echo "证书文件："
echo "  - 完整证书链: $SSL_DIR/fullchain.pem"
echo "  - 私钥文件: $SSL_DIR/privkey.pem"
echo "  - 中间证书链: $SSL_DIR/chain.pem"
echo ""
echo -e "${YELLOW}注意：${NC}"
echo "  - 这是自签名证书，仅用于开发/测试环境"
echo "  - 浏览器会显示安全警告，这是正常的"
echo "  - 生产环境请使用Let's Encrypt等CA签发的证书"
echo ""

# 显示证书信息
echo -e "${YELLOW}证书信息：${NC}"
openssl x509 -in "$SSL_DIR/fullchain.pem" -noout -subject -dates

echo ""
echo -e "${GREEN}完成！${NC}"
