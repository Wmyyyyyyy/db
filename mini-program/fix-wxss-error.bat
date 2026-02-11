@echo off
echo ========================================
echo 修复 WXSS 编译错误
echo ========================================
echo.

echo [1/4] 检查错误的 user-avatar 目录...
if exist "components\user-avatar" (
    echo 发现错误的目录，正在删除...
    rmdir /s /q "components\user-avatar"
    echo 删除成功！
) else (
    echo 未发现错误的目录，跳过。
)
echo.

echo [2/4] 删除私有配置文件...
if exist "project.private.config.json" (
    del /f /q "project.private.config.json"
    echo 删除成功！
) else (
    echo 文件不存在，跳过。
)
echo.

echo [3/4] 验证正确的组件路径...
if exist "components\ui\user-avatar\user-avatar.wxss" (
    echo ✓ user-avatar 组件路径正确
) else (
    echo ✗ 警告：找不到 user-avatar 组件！
)
echo.

echo [4/4] 清理完成！
echo.
echo ========================================
echo 下一步操作：
echo ========================================
echo 1. 关闭微信开发者工具（如果已打开）
echo 2. 重新打开微信开发者工具
echo 3. 在开发者工具中：
echo    - 点击菜单 "工具" → "清除缓存"
echo    - 选择 "清除文件缓存"
echo    - 选择 "清除编译缓存"
echo 4. 点击 "编译" 按钮
echo ========================================
echo.
pause
