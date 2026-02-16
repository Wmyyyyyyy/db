@echo off
REM API响应格式测试脚本（Windows版本）
REM 使用curl测试后端API响应格式

echo =========================================
echo API响应格式测试
echo =========================================
echo.

REM 设置API基础URL（根据实际情况修改）
set API_BASE=http://localhost:8000/api/v1

echo 正在测试API响应格式...
echo 结果将保存到 api_test_results.txt
echo.

REM 创建结果文件
echo API响应格式测试结果 > api_test_results.txt
echo 测试时间: %date% %time% >> api_test_results.txt
echo ========================================= >> api_test_results.txt
echo. >> api_test_results.txt

REM 测试1: 动态feed
echo [1/3] 测试动态Feed API...
echo 1. 动态Feed API >> api_test_results.txt
echo URL: %API_BASE%/dynamics/feed/?page=1^&page_size=20^&filter=all^&sort=time >> api_test_results.txt
echo ----------------------------------------- >> api_test_results.txt
curl -s -X GET "%API_BASE%/dynamics/feed/?page=1&page_size=20&filter=all&sort=time" >> api_test_results.txt
echo. >> api_test_results.txt
echo. >> api_test_results.txt

REM 测试2: 专栏列表
echo [2/3] 测试专栏列表 API...
echo 2. 专栏列表 API >> api_test_results.txt
echo URL: %API_BASE%/columns/?page=1^&page_size=20 >> api_test_results.txt
echo ----------------------------------------- >> api_test_results.txt
curl -s -X GET "%API_BASE%/columns/?page=1&page_size=20" >> api_test_results.txt
echo. >> api_test_results.txt
echo. >> api_test_results.txt

REM 测试3: 动态评论
echo [3/3] 测试动态评论 API...
echo 3. 动态评论 API >> api_test_results.txt
echo URL: %API_BASE%/dynamics/12/comments/?page=1^&page_size=20 >> api_test_results.txt
echo ----------------------------------------- >> api_test_results.txt
curl -s -X GET "%API_BASE%/dynamics/12/comments/?page=1&page_size=20" >> api_test_results.txt
echo. >> api_test_results.txt
echo. >> api_test_results.txt

echo =========================================
echo 测试完成！
echo =========================================
echo.
echo 结果已保存到: api_test_results.txt
echo 请打开该文件查看完整的API响应
echo.
echo 按任意键打开结果文件...
pause > nul
notepad api_test_results.txt
