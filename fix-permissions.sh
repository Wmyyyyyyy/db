#!/bin/bash

echo "=== 修复静态文件权限 ==="

# 停止容器
echo "1. 停止所有容器..."
docker-compose down

# 修复volume权限
echo "2. 修复volume权限..."
STATIC_VOLUME=$(docker volume inspect blog_static_volume --format '{{ .Mountpoint }}' 2>/dev/null)
MEDIA_VOLUME=$(docker volume inspect blog_media_volume --format '{{ .Mountpoint }}' 2>/dev/null)

if [ -n "$STATIC_VOLUME" ]; then
    echo "修复 static volume: $STATIC_VOLUME"
    sudo chmod -R 777 "$STATIC_VOLUME"
else
    echo "static volume 不存在，将在启动时创建"
fi

if [ -n "$MEDIA_VOLUME" ]; then
    echo "修复 media volume: $MEDIA_VOLUME"
    sudo chmod -R 777 "$MEDIA_VOLUME"
else
    echo "media volume 不存在，将在启动时创建"
fi

# 重新构建backend
echo "3. 重新构建backend镜像..."
docker-compose build backend

# 启动容器
echo "4. 启动所有容器..."
docker-compose up -d

# 等待启动
echo "5. 等待容器启动..."
sleep 10

# 检查状态
echo "6. 检查容器状态..."
docker-compose ps

# 查看backend日志
echo "7. 查看backend日志..."
docker logs backend --tail 50

echo ""
echo "=== 修复完成 ==="
echo "如果还有问题，请查看完整日志："
echo "docker logs -f backend"
