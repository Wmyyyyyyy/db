@echo off
echo ========================================
echo 清理所有迁移文件并重新生成
echo ========================================
echo.

echo [警告] 此操作将删除所有迁移文件！
echo 请确保：
echo 1. 这是开发环境
echo 2. 数据库可以重建
echo 3. 已备份重要数据
echo.
pause

echo.
echo [1/5] 删除数据库文件...
if exist db.sqlite3 (
    del /f db.sqlite3
    echo 数据库文件已删除
) else (
    echo 数据库文件不存在
)
echo.

echo [2/5] 删除所有应用的迁移文件（保留__init__.py）...
for /d %%d in (apps\*) do (
    if exist "%%d\migrations" (
        echo 处理: %%d\migrations
        for %%f in ("%%d\migrations\*.py") do (
            if not "%%~nxf"=="__init__.py" (
                del /f "%%f"
                echo   删除: %%~nxf
            )
        )
        if exist "%%d\migrations\__pycache__" (
            rd /s /q "%%d\migrations\__pycache__"
        )
    )
)
echo.

echo [3/5] 删除所有 __pycache__ 目录...
for /d /r apps %%d in (__pycache__) do (
    if exist "%%d" (
        rd /s /q "%%d"
    )
)
echo 已清理所有缓存
echo.

echo [4/5] 重新生成迁移文件...
python manage.py makemigrations
echo.

echo [5/5] 执行迁移...
python manage.py migrate
echo.

echo ========================================
echo 完成！
echo ========================================
echo.
echo 下一步：
echo 1. 创建超级用户: python manage.py createsuperuser
echo 2. 创建初始数据: python manage.py create_hot_keywords
echo.
pause
