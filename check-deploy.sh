#!/bin/bash

# ========================================
# 静心启慧博客系统 - 部署检查脚本
# ========================================

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

DOMAIN="${DOMAIN:-benevolence.com.cn}"
DEPLOY_DIR="/www/wwwroot/myblog"

check_pass() { echo -e "${GREEN}[✓]${NC} $1"; }
check_fail() { echo -e "${RED}[✗]${NC} $1"; }
check_warn() { echo -e "${YELLOW}[!]${NC} $1"; }
check_info() { echo -e "${BLUE}[i]${NC} $1"; }

echo ""
echo "========================================"
echo "   部署检查 - 静心启慧博客系统"
echo "========================================"
echo ""

# ========================================
# 1. 检查系统服务
# ========================================
echo "=== 1. 系统服务状态 ==="

services=("myblog" "nginx" "postgresql" "redis-server" "myblog-celery" "myblog-celery-beat")
for svc in "${services[@]}"; do
    if systemctl is-active --quiet "$svc" 2>/dev/null; then
        check_pass "$svc 运行中"
    else
        check_fail "$svc 未运行"
    fi
done

echo ""

# ========================================
# 2. 检查端口监听
# ========================================
echo "=== 2. 端口监听状态 ==="

ports=("80:HTTP" "443:HTTPS" "5432:PostgreSQL" "6379:Redis")
for port_info in "${ports[@]}"; do
    port="${port_info%%:*}"
    name="${port_info##*:}"
    if ss -tlnp 2>/dev/null | grep -q ":${port} "; then
        check_pass "端口 $port ($name) 正在监听"
    else
        check_fail "端口 $port ($name) 未监听"
    fi
done

echo ""

# ========================================
# 2.1 检查 ASGI Unix Socket
# ========================================
echo "=== 2.1 ASGI Socket 状态 ==="

SOCKET_PATH="/www/wwwroot/myblog/gunicorn.sock"
if [ -S "$SOCKET_PATH" ]; then
    check_pass "ASGI Unix Socket 存在"
    if [ -w "$SOCKET_PATH" ]; then
        check_pass "ASGI Socket 可写"
    else
        check_fail "ASGI Socket 不可写 (权限问题)"
    fi
else
    check_fail "ASGI Unix Socket 不存在 (服务未启动?)"
fi

echo ""

# ========================================
# 3. 检查进程
# ========================================
echo "=== 3. 进程状态 ==="

if pgrep -f "gunicorn" > /dev/null; then
    gunicorn_count=$(pgrep -f "gunicorn" | wc -l)
    check_pass "Gunicorn 进程数: $gunicorn_count"
else
    check_fail "Gunicorn 进程未找到"
fi

if pgrep -f "celery" > /dev/null; then
    check_pass "Celery 进程运行中"
else
    check_warn "Celery 进程未找到"
fi

echo ""

# ========================================
# 4. 检查文件和目录
# ========================================
echo "=== 4. 文件和目录检查 ==="

paths=(
    "$DEPLOY_DIR/backend/.env:环境配置"
    "$DEPLOY_DIR/backend/.venv:Python虚拟环境"
    "$DEPLOY_DIR/web-client/dist:前端构建目录"
    "$DEPLOY_DIR/admin-client/dist:管理后台构建目录"
    "$DEPLOY_DIR/logs:日志目录"
    "$DEPLOY_DIR/media:媒体目录"
    "/etc/nginx/sites-enabled/myblog:Nginx配置"
    "/etc/systemd/system/myblog.service:Systemd服务"
)

for path_info in "${paths[@]}"; do
    path="${path_info%%:*}"
    name="${path_info##*:}"
    if [ -e "$path" ]; then
        check_pass "$name 存在"
    else
        check_fail "$name 不存在"
    fi
done

echo ""

# ========================================
# 5. 检查数据库连接
# ========================================
echo "=== 5. 数据库连接 ==="

if sudo -u postgres psql -d myblog_db -c "SELECT 1" > /dev/null 2>&1; then
    check_pass "PostgreSQL 连接正常"
    
    user_count=$(sudo -u postgres psql -d myblog_db -t -c "SELECT COUNT(*) FROM users" 2>/dev/null | tr -d ' ')
    check_info "用户数: $user_count"
else
    check_fail "PostgreSQL 连接失败"
fi

echo ""

# ========================================
# 6. 检查 Redis 连接
# ========================================
echo "=== 6. Redis 连接 ==="

if redis-cli ping > /dev/null 2>&1; then
    check_pass "Redis 连接正常"
else
    check_fail "Redis 连接失败"
fi

echo ""

# ========================================
# 7. 检查 API 接口
# ========================================
echo "=== 7. API 接口检查 ==="

# 本地检查 (通过 socket)
if curl -sf --unix-socket /www/wwwroot/myblog/gunicorn.sock http://localhost/health/ > /dev/null 2>&1; then
    check_pass "API 健康检查 (本地) 正常"
else
    check_fail "API 健康检查 (本地) 失败"
fi

# 通过 Nginx 检查
if curl -sf http://127.0.0.1/health/ > /dev/null 2>&1; then
    check_pass "API 健康检查 (Nginx) 正常"
else
    check_fail "API 健康检查 (Nginx) 失败"
fi

# 验证 /ws/ 连通（严格标准：101；无效 token 场景只接受 401/403）
ws_status=$(curl --resolve "${DOMAIN}:443:127.0.0.1" -k -i -s \
    -H "Connection: Upgrade" \
    -H "Upgrade: websocket" \
    -H "Sec-WebSocket-Version: 13" \
    -H "Sec-WebSocket-Key: x3JJHMbDL1EzLkh9GBhXDw==" \
    "https://${DOMAIN}/ws/notifications/?token=invalid" | head -n 1 || true)

if [ -z "$ws_status" ]; then
    ws_status=$(curl --unix-socket /www/wwwroot/myblog/gunicorn.sock -i -s \
        -H "Connection: Upgrade" \
        -H "Upgrade: websocket" \
        -H "Sec-WebSocket-Version: 13" \
        -H "Sec-WebSocket-Key: x3JJHMbDL1EzLkh9GBhXDw==" \
        "http://localhost/ws/notifications/?token=invalid" | head -n 1 || true)
fi

if echo "$ws_status" | grep -Eq "101|401|403"; then
    check_pass "/ws/ 连通正常 (${ws_status})"
else
    check_fail "/ws/ 连通异常 (${ws_status:-无响应})"
fi

echo ""

# ========================================
# 8. 检查前端页面
# ========================================
echo "=== 8. 前端页面检查 ==="

if curl -sf http://127.0.0.1/ > /dev/null 2>&1; then
    check_pass "前端首页可访问"
else
    check_fail "前端首页不可访问"
fi

echo ""

# ========================================
# 9. 检查 SSL 证书
# ========================================
echo "=== 9. SSL 证书检查 ==="

cert_path="/etc/letsencrypt/live/${DOMAIN}/fullchain.pem"
if [ -f "$cert_path" ]; then
    check_pass "SSL 证书存在"
    
    expiry=$(openssl x509 -in "$cert_path" -noout -enddate 2>/dev/null | cut -d= -f2)
    check_info "证书过期时间: $expiry"
    
    if openssl x509 -in "$cert_path" -noout -checkend 86400 > /dev/null 2>&1; then
        check_pass "SSL 证书有效"
    else
        check_fail "SSL 证书即将过期或已过期"
    fi
else
    check_warn "SSL 证书不存在 (可能尚未配置 HTTPS)"
fi

echo ""

# ========================================
# 10. 检查日志错误
# ========================================
echo "=== 10. 最近日志错误 ==="

if [ -f "$DEPLOY_DIR/logs/error.log" ]; then
    error_count=$(grep -c -E "ERROR|Error|error" "$DEPLOY_DIR/logs/error.log" 2>/dev/null || echo "0")
    if [ "$error_count" -gt 0 ]; then
        check_warn "错误日志条数: $error_count"
        echo "最近错误:"
        tail -5 "$DEPLOY_DIR/logs/error.log" 2>/dev/null | head -3
    else
        check_pass "无错误日志"
    fi
else
    check_info "错误日志文件不存在"
fi

echo ""

# ========================================
# 11. 外部访问测试 (如果有域名解析)
# ========================================
echo "=== 11. 外部访问测试 ==="

if curl -sf --connect-timeout 5 "https://${DOMAIN}/" > /dev/null 2>&1; then
    check_pass "HTTPS 外部访问正常"
elif curl -sf --connect-timeout 5 "http://${DOMAIN}/" > /dev/null 2>&1; then
    check_pass "HTTP 外部访问正常"
else
    check_warn "外部访问测试失败 (可能域名未解析或防火墙限制)"
fi

echo ""

# ========================================
# 总结
# ========================================
echo "========================================"
echo "   检查完成"
echo "========================================"
echo ""
echo "常用命令:"
echo "  查看服务状态: systemctl status myblog"
echo "  查看日志: tail -f $DEPLOY_DIR/logs/error.log"
echo "  重启服务: systemctl restart myblog nginx"
echo "  查看端口: ss -tlnp"
echo ""
