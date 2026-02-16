#!/bin/bash

# 图片URL测试脚本
# 用于验证后端返回的图片URL格式是否正确

echo "========================================="
echo "图片URL格式测试"
echo "========================================="
echo ""

# 后端地址
BACKEND_URL="http://localhost:8000"

# 测试专栏列表
echo "1. 测试专栏列表API..."
echo "GET ${BACKEND_URL}/api/v1/columns/?page=1&page_size=5"
echo ""

curl -s "${BACKEND_URL}/api/v1/columns/?page=1&page_size=5" | \
  python -m json.tool | \
  grep -A 2 "cover_image"

echo ""
echo "预期格式："
echo "  ✅ /media/defaults/columns/column_default_X.jpg"
echo "  ✅ http://localhost:8000/media/defaults/columns/column_default_X.jpg"
echo "  ❌ /api/media/defaults/columns/column_default_X.jpg"
echo ""
echo "========================================="
echo ""

# 测试用户列表
echo "2. 测试用户列表API..."
echo "GET ${BACKEND_URL}/api/v1/users/?page=1&page_size=8"
echo ""

curl -s "${BACKEND_URL}/api/v1/users/?page=1&page_size=8" | \
  python -m json.tool | \
  grep -A 2 "avatar"

echo ""
echo "预期格式："
echo "  ✅ /media/defaults/avatars/avatar_default_X.png"
echo "  ✅ /media/avatars/xxx.jpg"
echo "  ✅ http://localhost:8000/media/..."
echo "  ❌ /api/media/..."
echo ""
echo "========================================="
echo ""

# 测试博客列表
echo "3. 测试博客列表API..."
echo "GET ${BACKEND_URL}/api/v1/blogs/?page=1&page_size=6"
echo ""

curl -s "${BACKEND_URL}/api/v1/blogs/?page=1&page_size=6" | \
  python -m json.tool | \
  grep -A 2 "cover_image"

echo ""
echo "========================================="
echo ""

# 测试媒体文件访问
echo "4. 测试媒体文件直接访问..."
echo ""

# 测试默认专栏图片
echo "测试: ${BACKEND_URL}/media/defaults/columns/column_default_1.jpg"
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" "${BACKEND_URL}/media/defaults/columns/column_default_1.jpg")
if [ "$HTTP_CODE" = "200" ]; then
  echo "✅ 专栏默认图片可访问 (HTTP $HTTP_CODE)"
else
  echo "❌ 专栏默认图片不可访问 (HTTP $HTTP_CODE)"
fi
echo ""

# 测试默认头像
echo "测试: ${BACKEND_URL}/media/defaults/avatars/avatar_default_1.png"
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" "${BACKEND_URL}/media/defaults/avatars/avatar_default_1.png")
if [ "$HTTP_CODE" = "200" ]; then
  echo "✅ 默认头像可访问 (HTTP $HTTP_CODE)"
else
  echo "❌ 默认头像不可访问 (HTTP $HTTP_CODE)"
fi
echo ""

echo "========================================="
echo "测试完成"
echo "========================================="
