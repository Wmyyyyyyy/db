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

pull_latest_code() {
    cd "$DEPLOY_DIR"

    local branch
    branch="${APP_BRANCH:-$(git rev-parse --abbrev-ref HEAD)}"
    [ "$branch" = "HEAD" ] && branch=""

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

    # shellcheck disable=SC1091
    source .venv/bin/activate
    export DJANGO_SETTINGS_MODULE="${DJANGO_SETTINGS_MODULE:-config.settings.production}"

    pip install -r requirements/production.txt
    python manage.py makemigrations --noinput
    python manage.py migrate --noinput
    python manage.py collectstatic --noinput

    deactivate
}

build_frontend() {
    log_info "Building web-client"
    cd "$WEB_DIR"
    if [ -f package-lock.json ]; then
        npm ci
    else
        npm install
    fi
    npm run build

    log_info "Building admin-client"
    cd "$ADMIN_DIR"
    if [ -f package-lock.json ]; then
        npm ci
    else
        npm install
    fi

    if [ -n "${VITE_WS_HOST:-}" ]; then
        VITE_WS_HOST="${VITE_WS_HOST}" npm run build
    elif [ -n "${DOMAIN:-}" ]; then
        VITE_WS_HOST="${DOMAIN}" npm run build
    else
        npm run build
    fi
}

restart_services() {
    log_info "Restarting services"
    run_systemctl restart myblog
    run_systemctl restart myblog-celery
    run_systemctl restart myblog-celery-beat
    run_systemctl reload nginx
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

    log_info "Start rolling update in ${DEPLOY_DIR}"
    pull_latest_code
    update_backend
    build_frontend
    restart_services
    verify_ws_strict

    log_success "Update finished"
    echo "Check service: systemctl status myblog"
    echo "Check logs: tail -f ${DEPLOY_DIR}/logs/error.log"
}

main "$@"

