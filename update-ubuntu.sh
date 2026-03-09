#!/usr/bin/env bash

set -Eeuo pipefail

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log_info() { echo -e "${BLUE}[INFO]${NC} $1"; }
log_success() { echo -e "${GREEN}[SUCCESS]${NC} $1"; }
log_warn() { echo -e "${YELLOW}[WARN]${NC} $1"; }
log_error() { echo -e "${RED}[ERROR]${NC} $1"; }

DEPLOY_DIR="${DEPLOY_DIR:-/www/wwwroot/myblog}"
BACKEND_DIR="${DEPLOY_DIR}/backend"
WEB_DIR="${DEPLOY_DIR}/web-client"
ADMIN_DIR="${DEPLOY_DIR}/admin-client"
BACKUPS_DIR="${DEPLOY_DIR}/backups"
WS_PATH="${WS_PATH:-/ws/notifications/?token=invalid}"

run_systemctl() {
    if [ "$(id -u)" -eq 0 ]; then
        systemctl "$@"
    else
        sudo systemctl "$@"
    fi
}

ensure_command() {
    command -v "$1" >/dev/null 2>&1 || {
        log_error "Missing command: $1"
        exit 1
    }
}

ensure_paths() {
    [ -d "$DEPLOY_DIR/.git" ] || {
        log_error "Invalid DEPLOY_DIR: $DEPLOY_DIR"
        exit 1
    }
    [ -f "$BACKEND_DIR/.venv/bin/activate" ] || {
        log_error "Python venv not found: $BACKEND_DIR/.venv"
        exit 1
    }
}

ensure_backups_dir() {
    log_info "确保备份目录存在: $BACKUPS_DIR"
    if [ ! -d "$BACKUPS_DIR" ]; then
        if mkdir -p "$BACKUPS_DIR"; then
            log_success "备份目录创建成功: $BACKUPS_DIR"
        else
            log_error "备份目录创建失败: $BACKUPS_DIR"
            exit 1
        fi
    fi
    
    if [ "$(id -u)" -eq 0 ]; then
        chown -R www-data:www-data "$BACKUPS_DIR" 2>/dev/null || true
        chmod 750 "$BACKUPS_DIR" 2>/dev/null || true
    else
        sudo chown -R www-data:www-data "$BACKUPS_DIR" 2>/dev/null || true
        sudo chmod 750 "$BACKUPS_DIR" 2>/dev/null || true
    fi
    
    log_success "备份目录权限设置完成"
}

ensure_python_version() {
    log_info "检查 Python 版本..."
    
    if ! command -v python3.11 &> /dev/null; then
        log_info "安装 Python 3.11..."
        apt-get update
        apt-get install -y software-properties-common
        add-apt-repository -y ppa:deadsnakes/ppa
        apt-get update
        apt-get install -y python3.11 python3.11-venv python3.11-dev python3.11-distutils
    fi
    
    local venv_python="$BACKEND_DIR/.venv/bin/python"
    if [ -f "$venv_python" ]; then
        local venv_version
        venv_version=$("$venv_python" --version 2>&1 | grep -oP '\d+\.\d+' | head -1)
        if [ "$venv_version" != "3.11" ]; then
            log_warn "当前虚拟环境 Python 版本为 $venv_version，需要重建为 Python 3.11"
            rm -rf "$BACKEND_DIR/.venv"
            python3.11 -m venv "$BACKEND_DIR/.venv"
            log_success "已使用 Python 3.11 重建虚拟环境"
        fi
    else
        log_info "创建 Python 3.11 虚拟环境..."
        python3.11 -m venv "$BACKEND_DIR/.venv"
    fi
}

pull_latest_code() {
    cd "$DEPLOY_DIR"

    local branch
    branch="${APP_BRANCH:-$(git rev-parse --abbrev-ref HEAD)}"
    [ "$branch" = "HEAD" ] && branch=""
    # 自动放弃 package-lock.json 的本地修改（避免合并冲突）
    echo "[INFO] Clean package-lock.json changes..."
    git checkout -- admin-client/package-lock.json 2>/dev/null
    git checkout -- web-client/package-lock.json 2>/dev/null
    git fetch --all --prune

    if [ -n "$branch" ] && git show-ref --verify --quiet "refs/remotes/origin/${branch}"; then
        log_info "Pulling code from origin/${branch}"
        git pull --ff-only origin "$branch"
    elif git show-ref --verify --quiet "refs/remotes/origin/main"; then
        log_warn "Current branch is detached/unknown, fallback to origin/main"
        git pull --ff-only origin main
    elif git show-ref --verify --quiet "refs/remotes/origin/master"; then
        log_warn "Current branch is detached/unknown, fallback to origin/master"
        git pull --ff-only origin master
    else
        log_error "Cannot determine remote branch to pull"
        exit 1
    fi
}

update_backend() {
    log_info "Updating backend"
    cd "$BACKEND_DIR"

    source .venv/bin/activate
    export DJANGO_SETTINGS_MODULE="${DJANGO_SETTINGS_MODULE:-config.settings.production}"

    pip install -r requirements/production.txt
    python manage.py makemigrations --noinput
    python manage.py migrate --noinput
    python manage.py collectstatic --noinput

    deactivate
}

fix_rollup_compatibility() {
    log_info "解决 Rollup 平台兼容性问题..."
    
    npm cache clean --force
    
    if npm ls @rollup/rollup-linux-x64-gnu >/dev/null 2>&1; then
        log_info "重新安装 Linux 平台的 Rollup 模块..."
        npm uninstall @rollup/rollup-linux-x64-gnu 2>/dev/null || true
        npm install @rollup/rollup-linux-x64-gnu --platform=linux --arch=x64 --force
    fi
    
    log_success "Rollup 平台兼容性修复完成"
}

build_frontend() {
    log_info "Building web-client"
    cd "$WEB_DIR"
    
    log_info "清理前端依赖缓存..."
    rm -rf node_modules package-lock.json dist
    
    log_info "安装 web-client 依赖..."
    npm install --platform=linux --arch=x64
    
    npm run build

    log_info "Building admin-client"
    cd "$ADMIN_DIR"
    
    log_info "清理 admin-client 依赖缓存..."
    rm -rf node_modules package-lock.json dist
    
    log_info "安装 admin-client 依赖..."
    npm install --platform=linux --arch=x64

    if [ -n "${VITE_WS_HOST:-}" ]; then
        VITE_WS_HOST="${VITE_WS_HOST}" npm run build
    elif [ -n "${DOMAIN:-}" ]; then
        VITE_WS_HOST="${DOMAIN}" npm run build
    else
        npm run build
    fi
}

update_nginx_config() {
    log_info "Updating nginx config"
    
    if [ -f "${DEPLOY_DIR}/nginx/myblog.conf" ]; then
        log_info "Copying nginx config from repo"
        if [ "$(id -u)" -eq 0 ]; then
            cp -f "${DEPLOY_DIR}/nginx/myblog.conf" /etc/nginx/sites-available/myblog
        else
            sudo cp -f "${DEPLOY_DIR}/nginx/myblog.conf" /etc/nginx/sites-available/myblog
        fi
        
        log_info "Verifying nginx config"
        if nginx -t; then
            log_success "Nginx config verified successfully"
        else
            log_error "Nginx config verification failed"
            exit 1
        fi
    else
        log_warn "nginx/myblog.conf not found in repo, skipping"
    fi
}

restart_services() {
    log_info "Restarting services"
    run_systemctl restart myblog
    run_systemctl restart myblog-celery
    run_systemctl restart myblog-celery-beat
    run_systemctl reload nginx
}

ensure_celery_running() {
    log_info "确保 Celery 服务正在运行..."
    
    if ! systemctl is-active --quiet myblog-celery; then
        log_warning "Celery worker 未运行，正在启动..."
        run_systemctl start myblog-celery
    fi
    
    if ! systemctl is-active --quiet myblog-celery-beat; then
        log_warning "Celery beat 未运行，正在启动..."
        run_systemctl start myblog-celery-beat
    fi
    
    sleep 2
    
    if systemctl is-active --quiet myblog-celery && systemctl is-active --quiet myblog-celery-beat; then
        log_success "Celery 服务运行正常"
    else
        log_error "Celery 服务启动失败，请检查日志"
        systemctl status myblog-celery || true
        systemctl status myblog-celery-beat || true
        exit 1
    fi
}

verify_ws_strict() {
    log_info "Verifying /ws/ connectivity with strict status policy"

    local status_line=""

    if [ -n "${DOMAIN:-}" ]; then
        status_line=$(curl --resolve "${DOMAIN}:443:127.0.0.1" -k -i -s \
            -H "Connection: Upgrade" \
            -H "Upgrade: websocket" \
            -H "Sec-WebSocket-Version: 13" \
            -H "Sec-WebSocket-Key: x3JJHMbDL1EzLkh9GBhXDw==" \
            "https://${DOMAIN}${WS_PATH}" | head -n 1 || true)
    fi

    if [ -z "$status_line" ] && [ -S "${DEPLOY_DIR}/gunicorn.sock" ]; then
        status_line=$(curl --unix-socket "${DEPLOY_DIR}/gunicorn.sock" -i -s \
            -H "Connection: Upgrade" \
            -H "Upgrade: websocket" \
            -H "Sec-WebSocket-Version: 13" \
            -H "Sec-WebSocket-Key: x3JJHMbDL1EzLkh9GBhXDw==" \
            "http://localhost${WS_PATH}" | head -n 1 || true)
    fi

    if echo "$status_line" | grep -Eq "101|401|403"; then
        log_success "/ws/ verification passed: ${status_line}"
    else
        log_error "/ws/ verification failed: ${status_line:-no response}"
        exit 1
    fi
}

main() {
    ensure_command git
    ensure_command python3
    ensure_command npm
    ensure_command curl
    ensure_command systemctl
    ensure_paths
    ensure_backups_dir
    ensure_python_version

    log_info "Start rolling update in ${DEPLOY_DIR}"
    pull_latest_code
    update_backend
    fix_rollup_compatibility
    build_frontend
    update_nginx_config
    restart_services
    ensure_celery_running
    verify_ws_strict

    log_success "Update finished"
    echo "Check service: systemctl status myblog"
    echo "Check logs: tail -f ${DEPLOY_DIR}/logs/error.log"
}

main "$@"
