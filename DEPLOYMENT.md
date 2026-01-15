# MyBlog Deployment Guide

## Server Information
- **Server IP**: 62.234.12.156
- **Domain**: benevolence.com.cn
- **Operating System**: Ubuntu 22.04
- **Docker Version**: 26.x

## Prerequisites
- Docker 20.10+ installed
- Docker Compose installed
- Git installed (optional, for cloning the repository)
- Port 80 and 443 open in firewall

## Deployment Steps

### 1. Clone the Repository (if not already done)
```bash
git clone <repository-url>
cd myblog
```

### 2. Configure Environment Variables
The project includes a `.env.example` file with all necessary environment variables.

#### Option A: Use the provided `.env` file
```bash
# The .env file is already configured with default values
cat .env
```

#### Option B: Create your own `.env` file
```bash
cp .env.example .env
# Edit the .env file with your preferred values
nano .env
```

### 3. Build and Start Containers
```bash
./deploy.sh up
```

This command will:
- Check if Docker and Docker Compose are installed
- Build all Docker containers if they don't exist
- Start all containers in detached mode
- Show the application URLs

### 4. Run Database Migrations
```bash
./deploy.sh migrate
```

### 5. Create Django Superuser
```bash
./deploy.sh create-superuser
```

### 6. Verify Deployment
Open your browser and navigate to:
- **Main Site**: http://benevolence.com.cn
- **Admin Panel**: http://benevolence.com.cn/admin
- **API**: http://benevolence.com.cn/api
- **Grafana**: http://benevolence.com.cn:3000 (Username: admin, Password: MyBlog@2024)
- **Prometheus**: http://benevolence.com.cn:9090

## Deployment Script Commands

The `deploy.sh` script provides several commands to manage the deployment:

```bash
# Start all containers
./deploy.sh up

# Stop all containers
./deploy.sh down

# Build all containers
./deploy.sh build

# Restart all containers
./deploy.sh restart

# Show logs for all containers
./deploy.sh logs

# Show logs for a specific container
./deploy.sh logs backend

# Run database migrations
./deploy.sh migrate

# Collect static files
./deploy.sh collectstatic

# Create Django superuser
./deploy.sh create-superuser

# Show help message
./deploy.sh help
```

## SSL Certificate Configuration

### Option 1: Using Let's Encrypt (Recommended)
To configure SSL with Let's Encrypt, follow these steps:

1. Install Certbot
```bash
sudo apt install certbot python3-certbot-nginx
```

2. Generate SSL certificate
```bash
sudo certbot --nginx -d benevolence.com.cn
```

3. Configure Nginx to use SSL
The Certbot will automatically configure Nginx to use the SSL certificate.

### Option 2: Using Self-Signed Certificate
```bash
mkdir -p docker/nginx/ssl
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
    -keyout docker/nginx/ssl/nginx.key \
    -out docker/nginx/ssl/nginx.crt
```

## Monitoring and Maintenance

### Checking Container Status
```bash
docker-compose ps
```

### Checking Resource Usage
```bash
docker stats
```

### Backing Up Database
```bash
docker-compose exec postgres pg_dump -U myblog_user myblog_db > backup.sql
```

### Restoring Database
```bash
docker-compose exec -T postgres psql -U myblog_user myblog_db < backup.sql
```

### Updating the Application
```bash
./deploy.sh down
# Pull latest changes from repository
git pull
# Build new containers
./deploy.sh build
# Start containers
./deploy.sh up
# Run migrations if needed
./deploy.sh migrate
```

## Troubleshooting

### Common Issues

1. **Containers failing to start**
   ```bash
   ./deploy.sh logs
   ```

2. **Database connection errors**
   - Check if PostgreSQL container is running: `./deploy.sh logs postgres`
   - Verify database credentials in `.env` file

3. **Nginx 404 errors**
   - Check if web-client and admin-client containers are running
   - Verify Nginx configuration: `./deploy.sh logs nginx`

4. **API connection errors**
   - Check if backend container is running: `./deploy.sh logs backend`
   - Verify API URL in `.env` file

### Getting Help
- Check application logs: `./deploy.sh logs <service>`
- Check Docker logs: `docker logs <container-id>`

## Security Recommendations

1. **Change Default Passwords**
   - Update all passwords in the `.env` file
   - Change Grafana admin password after first login

2. **Enable SSL**
   - Always use HTTPS in production
   - Configure HSTS (HTTP Strict Transport Security)

3. **Restrict Access**
   - Limit access to Grafana and Prometheus to specific IPs
   - Use a firewall to restrict access to unnecessary ports

4. **Regular Updates**
   - Keep Docker and Docker Compose updated
   - Regularly update application dependencies

## Contact Information

For any deployment issues or questions, please contact the development team.
