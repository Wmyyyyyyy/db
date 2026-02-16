@echo off
chcp 65001 >nul
echo Cleaning migrations and database...
echo.

REM Delete database
if exist db.sqlite3 del /f db.sqlite3

REM Delete migration files (keep __init__.py)
for /d %%d in (apps\*) do (
    if exist "%%d\migrations" (
        for %%f in ("%%d\migrations\*.py") do (
            if not "%%~nxf"=="__init__.py" del /f "%%f"
        )
        if exist "%%d\migrations\__pycache__" rd /s /q "%%d\migrations\__pycache__"
    )
)

REM Clean all pycache
for /d /r apps %%d in (__pycache__) do (
    if exist "%%d" rd /s /q "%%d"
)

echo.
echo Step 1: Making migrations...
python manage.py makemigrations

echo.
echo Step 2: Running migrations...
python manage.py migrate

echo.
echo Done!
echo.
pause
