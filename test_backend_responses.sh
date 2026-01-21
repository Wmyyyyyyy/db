#!/bin/bash

# API响应格式测试脚本
# 使用curl测试后端API响应格式

echo "========================================="
echo "API响应格式测试"
echo "========================================="
echo ""

# 设置API基础URL（根据实际情况修改）
API_BASE="http://localhost:8000/api/v1"

# 测试1: 动态feed
echo "1. 测试动态Feed API"
echo "URL: ${API_BASE}/dynamics/feed/?page=1&page_size=20&filter=all&sort=time"
echo "---"
curl -s -X GET "${API_BASE}/dynamics/feed/?page=1&page_size=20&filter=all&sort=time" | python -m json.tool
echo ""
echo ""

# 测试2: 专栏列表
echo "2. 测试专栏列表 API"
echo "URL: ${API_BASE}/columns/?page=1&page_size=20"
echo "---"
curl -s -X GET "${API_BASE}/columns/?page=1&page_size=20" | python -m json.tool
echo ""
echo ""

# 测试3: 动态评论
echo "3. 测试动态评论 API"
echo "URL: ${API_BASE}/dynamics/12/comments/?page=1&page_size=20"
echo "---"
curl -s -X GET "${API_BASE}/dynamics/12/comments/?page=1&page_size=20" | python -m json.tool
echo ""
echo ""

echo "========================================="
echo "测试完成"
echo "========================================="
