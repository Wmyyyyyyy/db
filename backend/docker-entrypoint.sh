#!/bin/bash
set -e

echo "Starting Django application..."

# 等待数据库就绪
echo "Waiting for database..."
while ! nc -z ${POSTGRES_HOST:-postgres} ${POSTGRES_PORT:-5432}; do
  sleep 0.1
done
echo "Database is ready!"

# 创建静态文件、媒体文件和日志目录（如果不存在）
echo "Creating directories..."
mkdir -p /app/static /app/media /app/logs
chmod -R 777 /app/static /app/media /app/logs

# 收集静态文件
echo "Collecting static files..."
python manage.py collectstatic --noinput --clear

# 运行数据库迁移
echo "Running database migrations..."
python manage.py migrate --noinput

# 创建超级用户（如果不存在）
echo "Creating superuser if not exists..."
python manage.py shell << END
from apps.users.models import User
if not User.objects.filter(username='admin').exists():
    user = User()
    user.username = 'admin'
    user.email = 'admin@example.com'
    user.password_hash = 'admin123'
    user.role = 'admin'
    user.status = 'active'
    user.save()
    print('Superuser created.')
else:
    print('Superuser already exists.')
END

echo "Starting application server..."
exec "$@"
