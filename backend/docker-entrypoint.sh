#!/bin/bash
set -e

echo "Starting Django application..."

# Wait for PostgreSQL to be ready
if [ "$POSTGRES_HOST" = "postgres" ]; then
    echo "Waiting for PostgreSQL..."
    while ! nc -z $POSTGRES_HOST $POSTGRES_PORT; do
        sleep 0.1
    done
    echo "PostgreSQL is ready!"
fi

# Wait for Redis to be ready
echo "Waiting for Redis..."
while ! nc -z redis 6379; do
    sleep 0.1
done
echo "Redis is ready!"

# Collect static files
if [ "$COLLECTSTATIC" = "true" ]; then
    echo "Collecting static files..."
    python manage.py collectstatic --noinput
fi

# Run database migrations
if [ "$MIGRATE" = "true" ]; then
    echo "Running database migrations..."
    python manage.py migrate --noinput
fi

# Execute the command
exec "$@"
