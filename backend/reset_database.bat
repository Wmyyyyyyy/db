@echo off
echo ========================================
echo 重置数据库脚本
echo ========================================
echo.

echo [1/4] 删除数据库文件...
if exist db.sqlite3 (
    del /f db.sqlite3
    echo 数据库文件已删除
) else (
    echo 数据库文件不存在，跳过
)
echo.

echo [2/4] 删除所有迁移文件的 __pycache__...
for /d /r apps %%d in (__pycache__) do (
    if exist "%%d" (
        rd /s /q "%%d"
        echo 已删除: %%d
    )
)
echo.

echo [3/4] 重新创建迁移...
python manage.py makemigrations
echo.

echo [4/4] 执行迁移...
python manage.py migrate
echo.

echo ========================================
echo 数据库重置完成！
echo ========================================
echo.
echo 现在可以创建超级用户：
echo python manage.py createsuperuser
echo.
pause
