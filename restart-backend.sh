#!/usr/bin/env bash

set -Eeuo pipefail

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log_info() { echo -e "${BLUE}[INFO]${NC} $1"; }
log_success() { echo -e "${GREEN}[SUCCESS]${NC} $1"; }
log_error() { echo -e "${RED}[ERROR]${NC} $1"; }

run_systemctl() {
    if [ "$(id -u)" -eq 0 ]; then
        systemctl "$@"
    else
        sudo systemctl "$@"
    fi
}

restart_backend() {
    log_info "Restarting backend services"
    run_systemctl restart myblog
    run_systemctl restart myblog-celery
    run_systemctl restart myblog-celery-beat
    log_success "Backend services restarted"
}

reload_nginx() {
    log_info "Reloading nginx"
    run_systemctl reload nginx
    log_success "Nginx reloaded"
}

main() {
    log_info "Restarting myblog services"

    restart_backend
    reload_nginx

    log_success "All services restarted successfully"
    echo "Check service: systemctl status myblog"
    echo "Check logs: tail -f /www/wwwroot/myblog/logs/error.log"
}

main "$@"
