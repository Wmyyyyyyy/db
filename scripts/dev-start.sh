#!/bin/bash

# 开发环境启动脚本
# 用途: 检查Docker环境并启动开发环境

set -e

echo "=========================================="
echo "  静心启慧 - 开发环境启动脚本"
echo "=========================================="
echo ""

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 检查Docker是否安装
echo "检查Docker环境..."
if ! command -v docker &> /dev/null; then
    echo -e "${RED}错误: Docker未安装${NC}"
    echo "请访问 https://docs.docker.com/get-docker/ 安装Docker"
    exit 1
fi

# 检查Docker是否运行
if ! docker info &> /dev/null; then
    echo -e "${RED}错误: Docker未运行${NC}"
    echo "请启动Docker Desktop或Docker服务"
    exit 1
fi

echo -e "${GREEN}✓ Docker已安装并运行${NC}"

# 检查docker-compose是否安装
if ! command -v docker-compose &> /dev/null; then
    echo -e "${RED}错误: docker-compose未安装${NC}"
    echo "请访问 https://docs.docker.com/compose/install/ 安装docker-compose"
    exit 1
fi

echo -e "${GREEN}✓ docker-compose已安装${NC}"
echo ""

# 检查环境变量文件
echo "检查环境变量配置..."
if [ ! -f ".env.development" ]; then
    echo -e "${YELLOW}警告: .env.development文件不存在${NC}"
    if [ -f ".env.development.example" ]; then
        echo "正在从.env.development.example创建.env.development..."
        cp .env.development.example .env.development
        echo -e "${GREEN}✓ 已创建.env.development${NC}"
    else
        echo -e "${RED}错误: .env.development.example文件也不存在${NC}"
        exit 1
    fi
fi

# 检查后端环境变量
if [ ! -f "backend/.env.development" ]; then
    echo -e "${YELLOW}警告: backend/.env.development文件不存在${NC}"
    if [ -f "backend/.env.development.example" ]; then
        echo "正在从backend/.env.development.example创建backend/.env.development..."
        cp backend/.env.development.example backend/.env.development
        echo -e "${GREEN}✓ 已创建backend/.env.development${NC}"
    fi
fi

# 检查前端环境变量
if [ ! -f "web-client/.env.development" ]; then
    echo -e "${YELLOW}警告: web-client/.env.development文件不存在${NC}"
    if [ -f "web-client/.env.development.example" ]; then
        echo "正在从web-client/.env.development.example创建web-client/.env.development..."
        cp web-client/.env.development.example web-client/.env.development
        echo -e "${GREEN}✓ 已创建web-client/.env.development${NC}"
    fi
fi

# 检查管理后台环境变量
if [ ! -f "admin-client/.env.development" ]; then
    echo -e "${YELLOW}警告: admin-client/.env.development文件不存在${NC}"
    if [ -f "admin-client/.env.development.example" ]; then
        echo "正在从admin-client/.env.development.example创建admin-client/.env.development..."
        cp admin-client/.env.development.example admin-client/.env.development
        echo -e "${GREEN}✓ 已创建admin-client/.env.development${NC}"
    fi
fi

echo -e "${GREEN}✓ 环境变量配置完成${NC}"
echo ""

# 停止现有容器（如果有）
echo "停止现有容器..."
docker-compose -f docker-compose.dev.yml down 2>/dev/null || true
echo ""

# 启动开发环境
echo "启动开发环境..."
echo "这可能需要几分钟时间，请耐心等待..."
echo ""

docker-compose -f docker-compose.dev.yml up -d

# 等待服务启动
echo ""
echo "等待服务启动..."
sleep 10

# 显示服务状态
echo ""
echo "=========================================="
echo "  服务状态"
echo "=========================================="
docker-compose -f docker-compose.dev.yml ps

# 检查服务健康状态
echo ""
echo "=========================================="
echo "  服务访问地址"
echo "=========================================="
echo -e "${GREEN}后端API:${NC}      http://localhost:8000"
echo -e "${GREEN}Web客户端:${NC}    http://localhost:5173"
echo -e "${GREEN}管理后台:${NC}     http://localhost:5174"
echo -e "${GREEN}PostgreSQL:${NC}   localhost:5432"
echo -e "${GREEN}Redis:${NC}        localhost:6379"
echo ""

# 显示日志查看命令
echo "=========================================="
echo "  常用命令"
echo "=========================================="
echo "查看所有日志:     docker-compose -f docker-compose.dev.yml logs -f"
echo "查看后端日志:     docker-compose -f docker-compose.dev.yml logs -f backend"
echo "查看前端日志:     docker-compose -f docker-compose.dev.yml logs -f web-client"
echo "停止所有服务:     docker-compose -f docker-compose.dev.yml down"
echo "重启服务:         docker-compose -f docker-compose.dev.yml restart"
echo ""

echo -e "${GREEN}开发环境启动完成！${NC}"
echo ""
