@echo off
echo ========================================
echo 删除问答功能
echo ========================================
echo.

echo [1/10] 删除后端问答应用...
if exist backend\apps\qa (
    rmdir /s /q backend\apps\qa
    echo ✓ 后端问答应用已删除
) else (
    echo - 后端问答应用不存在
)

echo.
echo [2/10] 删除小程序问答页面...
if exist mini-program\subpages\qa (
    rmdir /s /q mini-program\subpages\qa
    echo ✓ 小程序问答页面已删除
) else (
    echo - 小程序问答页面不存在
)

echo.
echo [3/10] 删除小程序问答API...
if exist mini-program\api\qa.js (
    del /q mini-program\api\qa.js
    echo ✓ 小程序问答API已删除
) else (
    echo - 小程序问答API不存在
)

echo.
echo [4/10] 删除小程序问答Model...
if exist mini-program\models\question.js (
    del /q mini-program\models\question.js
    echo ✓ 小程序问答Model已删除
) else (
    echo - 小程序问答Model不存在
)

echo.
echo [5/10] 删除小程序问答组件...
if exist mini-program\components\question-card (
    rmdir /s /q mini-program\components\question-card
    echo ✓ 小程序问答组件已删除
) else (
    echo - 小程序问答组件不存在
)

echo.
echo [6/10] 删除Web端问答页面...
if exist web-client\src\views\qa (
    rmdir /s /q web-client\src\views\qa
    echo ✓ Web端问答页面已删除
) else (
    echo - Web端问答页面不存在
)

echo.
echo [7/10] 删除Web端问答组件...
if exist web-client\src\components\qa (
    rmdir /s /q web-client\src\components\qa
    echo ✓ Web端问答组件已删除
) else (
    echo - Web端问答组件不存在
)

echo.
echo [8/10] 删除Web端问答API...
if exist web-client\src\api\qa.js (
    del /q web-client\src\api\qa.js
    echo ✓ Web端问答API已删除
) else (
    echo - Web端问答API不存在
)

echo.
echo [9/10] 删除管理后台问答页面...
if exist admin-client\src\views\qa (
    rmdir /s /q admin-client\src\views\qa
    echo ✓ 管理后台问答页面已删除
) else (
    echo - 管理后台问答页面不存在
)

echo.
echo [10/10] 删除问答相关文档...
if exist QA_AVATAR_FIX_SUMMARY.md (
    del /q QA_AVATAR_FIX_SUMMARY.md
    echo ✓ QA_AVATAR_FIX_SUMMARY.md已删除
)
if exist mini-program\QA_AVATAR_TEST_GUIDE.md (
    del /q mini-program\QA_AVATAR_TEST_GUIDE.md
    echo ✓ QA_AVATAR_TEST_GUIDE.md已删除
)
if exist mini-program\QA_AVATAR_FIX.md (
    del /q mini-program\QA_AVATAR_FIX.md
    echo ✓ QA_AVATAR_FIX.md已删除
)

echo.
echo ========================================
echo 文件删除完成！
echo ========================================
echo.
echo 请手动完成以下步骤：
echo 1. 更新 backend/config/settings/base.py - 删除 'apps.qa'
echo 2. 更新 backend/config/urls.py - 删除问答路由
echo 3. 更新 mini-program/app.json - 删除qa子包配置
echo 4. 更新 mini-program/models/index.js - 删除Question导入
echo 5. 更新 mini-program/pages/discover/discover.wxml - 删除问答分类
echo 6. 更新 mini-program/pages/discover/discover.js - 删除questionCount
echo 7. 更新 web-client/src/router/index.js - 删除问答路由
echo 8. 更新 web-client/src/views/user/MyCollections.vue - 删除问答Tab
echo 9. 运行数据库迁移: python manage.py makemigrations ^&^& python manage.py migrate
echo 10. 清理数据库中的问答数据
echo.
pause
