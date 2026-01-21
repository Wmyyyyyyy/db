#!/bin/bash

# Redis和WebSocket集成测试运行脚本

echo "========================================="
echo "Redis和WebSocket集成测试套件"
echo "========================================="
echo ""

# 颜色定义
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# 检查Redis是否运行
echo -e "${YELLOW}检查Redis服务...${NC}"
if ! redis-cli ping > /dev/null 2>&1; then
    echo -e "${RED}错误: Redis服务未运行${NC}"
    echo "请先启动Redis服务: docker-compose up -d redis"
    exit 1
fi
echo -e "${GREEN}✓ Redis服务正常${NC}"
echo ""

# 设置测试环境
export DJANGO_SETTINGS_MODULE=config.settings.test
export PYTHONPATH="${PYTHONPATH}:$(pwd)/../../.."

# 运行测试的函数
run_tests() {
    local test_type=$1
    local test_file=$2
    local description=$3
    
    echo -e "${YELLOW}运行 ${description}...${NC}"
    pytest ${test_file} -v --tb=short
    
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✓ ${description} 通过${NC}"
    else
        echo -e "${RED}✗ ${description} 失败${NC}"
        return 1
    fi
    echo ""
}

# 主测试流程
main() {
    echo "========================================="
    echo "1. 单元测试"
    echo "========================================="
    echo ""
    
    # 缓存管理器测试
    run_tests "unit" "test_cache_manager.py" "缓存管理器测试"
    if [ $? -ne 0 ]; then return 1; fi
    
    # 定时任务测试
    run_tests "unit" "test_tasks.py" "定时任务测试"
    if [ $? -ne 0 ]; then return 1; fi
    
    echo "========================================="
    echo "2. WebSocket测试"
    echo "========================================="
    echo ""
    
    # Consumer测试
    run_tests "websocket" "test_consumers.py" "WebSocket Consumer测试"
    if [ $? -ne 0 ]; then return 1; fi
    
    echo "========================================="
    echo "3. 集成测试"
    echo "========================================="
    echo ""
    
    # 集成测试
    run_tests "integration" "test_integration.py" "集成测试"
    if [ $? -ne 0 ]; then return 1; fi
    
    echo "========================================="
    echo "4. 性能测试"
    echo "========================================="
    echo ""
    
    # 性能测试
    run_tests "performance" "test_performance.py" "性能测试"
    if [ $? -ne 0 ]; then return 1; fi
    
    echo "========================================="
    echo "测试完成"
    echo "========================================="
    echo ""
    
    # 生成覆盖率报告
    echo -e "${YELLOW}生成测试覆盖率报告...${NC}"
    pytest --cov=. --cov-report=html --cov-report=term-missing
    
    echo ""
    echo -e "${GREEN}✓ 所有测试通过！${NC}"
    echo ""
    echo "覆盖率报告已生成: htmlcov/index.html"
    echo ""
}

# 运行主流程
main

# 退出码
exit $?
