#!/bin/bash

# ========================================
# 快速诊断脚本 - 检查资源文件路径问题
# ========================================

echo "=== 路径诊断报告 ==="
echo ""

echo "1. 检查web-client文件结构："
if [ -d "/www/wwwroot/myblog/web-client/dist" ]; then
    echo "✅ web-client dist目录存在"
    echo "目录内容："
    ls -la /www/wwwroot/myblog/web-client/dist/ | head -10
    echo ""
    
    echo "JS目录内容："
    if [ -d "/www/wwwroot/myblog/web-client/dist/js" ]; then
        ls -la /www/wwwroot/myblog/web-client/dist/js/ | head -5
    else
        echo "❌ JS目录不存在"
    fi
    echo ""
    
    echo "CSS目录内容："
    if [ -d "/www/wwwroot/myblog/web-client/dist/css" ]; then
        ls -la /www/wwwroot/myblog/web-client/dist/css/ | head -5
    else
        echo "❌ CSS目录不存在"
    fi
else
    echo "❌ web-client dist目录不存在"
fi

echo ""
echo "2. 检查admin-client文件结构："
if [ -d "/www/wwwroot/myblog/admin-client/dist" ]; then
    echo "✅ admin-client dist目录存在"
    echo "目录内容："
    ls -la /www/wwwroot/myblog/admin-client/dist/ | head -10
    echo ""
    
    echo "JS目录内容："
    if [ -d "/www/wwwroot/myblog/admin-client/dist/js" ]; then
        ls -la /www/wwwroot/myblog/admin-client/dist/js/ | head -5
    else
        echo "❌ JS目录不存在"
    fi
else
    echo "❌ admin-client dist目录不存在"
fi

echo ""
echo "3. 测试具体文件访问："
echo "测试 web-client index.html："
curl -I "https://benevolence.com.cn/index.html" 2>/dev/null || echo "无法访问"

echo ""
echo "测试 web-client JS文件："
curl -I "https://benevolence.com.cn/js/index-C0SAA4ly.js" 2>/dev/null || echo "无法访问"

echo ""
echo "测试 admin-client JS文件："
curl -I "https://benevolence.com.cn/admin-panel/js/index-BvjAYWDa.js" 2>/dev/null || echo "无法访问"

echo ""
echo "4. 检查Nginx配置："
echo "当前web-client配置："
nginx -T 2>/dev/null | grep -A 5 "location / {" | head -10

echo ""
echo "当前admin-panel配置："
nginx -T 2>/dev/null | grep -A 10 "location /admin-panel/" | head -15

echo ""
echo "=== 诊断完成 ==="