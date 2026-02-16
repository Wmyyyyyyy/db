@echo off
echo ========================================
echo 微信登录功能测试
echo ========================================
echo.

echo [1/3] 测试后端配置...
curl -s http://127.0.0.1:8000/api/v1/users/wechat/config-test/
echo.
echo.

echo [2/3] 测试开发环境登录...
curl -s -X POST http://127.0.0.1:8000/api/v1/users/wechat/login/ ^
  -H "Content-Type: application/json" ^
  -d "{\"code\":\"test_code_for_development\",\"user_info\":{\"nickname\":\"测试用户\",\"avatar_url\":\"/assets/images/default-avatar.png\"}}"
echo.
echo.

echo [3/3] 测试完成！
echo.
echo 如果看到token和用户信息，说明登录功能正常。
echo.
pause
