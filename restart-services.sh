#!/usr/bin/env bash

set -Eeuo pipefail

run_systemctl() {
    if [ "$(id -u)" -eq 0 ]; then
        systemctl "$@"
    else
        sudo systemctl "$@"
    fi
}

echo "Restarting myblog services..."
run_systemctl restart myblog
run_systemctl restart myblog-celery
run_systemctl restart myblog-celery-beat
run_systemctl restart nginx

echo
echo "Service status"
echo "============================================"
run_systemctl status myblog --no-pager -l

echo
run_systemctl status myblog-celery --no-pager -l

echo
run_systemctl status myblog-celery-beat --no-pager -l

echo
run_systemctl status nginx --no-pager -l

echo
echo "Restart complete"
