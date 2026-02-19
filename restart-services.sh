#!/bin/bash

# 重启静心启慧博客系统服务

echo "正在重启后端服务..."
sudo systemctl restart myblog

echo "正在重启Celery服务..."
sudo systemctl restart myblog-celery
sudo systemctl restart myblog-celery-beat

echo "正在重启Nginx..."
sudo systemctl restart nginx

echo ""
echo "服务状态检查:"
echo "============================================"
sudo systemctl status myblog --no-pager -l
echo ""
sudo systemctl status myblog-celery --no-pager -l
echo ""
sudo systemctl status nginx --no-pager -l

echo ""
echo "所有服务已重启完成！"
