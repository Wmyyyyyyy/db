#!/bin/bash

# ========================================
# 一键部署脚本
# 使用方法: ./deploy.sh [命令]
# ========================================

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

check_env_file() {
    if [ ! -f ".env" ]; then
        log_error ".env 文件不存在！"
        log_info "请复制 .env.example 为 .env 并填写配置："
        log_info "  cp .env.example .env"
        log_info "  vim .env"
        exit 1
    fi
    log_info ".env 文件检查通过"
}

generate_secret_key() {
    python3 -c "import secrets; print(secrets.token_urlsafe(50))"
}

setup_env() {
    log_info "设置环境配置..."
    
    if [ -f ".env" ]; then
        log_warn ".env 文件已存在，跳过创建"
    else
        if [ -f ".env.example" ]; then
            cp .env.example .env
            log_info "已创建 .env 文件，请编辑配置后重新运行"
            log_info "生成安全密钥..."
            
            SECRET_KEY=$(generate_secret_key)
            JWT_SECRET=$(generate_secret_key)
            
            if [[ "$OSTYPE" == "darwin"* ]]; then
                sed -i '' "s|CHANGE_ME_TO_RANDOM_50_PLUS_CHARACTERS_SECRET_KEY|$SECRET_KEY|g" .env
                sed -i '' "s|CHANGE_ME_TO_RANDOM_JWT_SECRET_KEY|$JWT_SECRET|g" .env
            else
                sed -i "s|CHANGE_ME_TO_RANDOM_50_PLUS_CHARACTERS_SECRET_KEY|$SECRET_KEY|g" .env
                sed -i "s|CHANGE_ME_TO_RANDOM_JWT_SECRET_KEY|$JWT_SECRET|g" .env
            fi
            
            log_info "已自动生成 SECRET_KEY 和 JWT_SECRET"
            log_warn "请编辑 .env 文件填写其他配置（数据库密码、邮箱等）"
            exit 0
        else
            log_error ".env.example 文件不存在"
            exit 1
        fi
    fi
}

build() {
    log_info "构建 Docker 镜像..."
    docker-compose build --no-cache
    log_info "构建完成"
}

start() {
    check_env_file
    log_info "启动服务..."
    docker-compose up -d
    log_info "服务已启动"
    log_info "查看日志: docker-compose logs -f"
}

stop() {
    log_info "停止服务..."
    docker-compose down
    log_info "服务已停止"
}

restart() {
    stop
    start
}

logs() {
    docker-compose logs -f "$@"
}

status() {
    docker-compose ps
}

migrate() {
    log_info "运行数据库迁移..."
    docker-compose exec backend python manage.py migrate --noinput
    log_info "迁移完成"
}

collectstatic() {
    log_info "收集静态文件..."
    docker-compose exec backend python manage.py collectstatic --noinput
    log_info "静态文件收集完成"
}

createsuperuser() {
    log_info "创建超级管理员..."
    docker-compose exec backend python manage.py createsuperuser
}

shell() {
    docker-compose exec backend python manage.py shell
}

db_shell() {
    docker-compose exec backend python manage.py dbshell
}

backup() {
    BACKUP_DIR="./backups"
    TIMESTAMP=$(date +%Y%m%d_%H%M%S)
    
    mkdir -p $BACKUP_DIR
    
    log_info "备份数据库..."
    docker-compose exec postgres pg_dump -U $POSTGRES_USER $POSTGRES_DB > "$BACKUP_DIR/db_backup_$TIMESTAMP.sql"
    
    log_info "备份媒体文件..."
    tar -czf "$BACKUP_DIR/media_backup_$TIMESTAMP.tar.gz" -C ./backend media 2>/dev/null || true
    
    log_info "备份完成: $BACKUP_DIR"
}

restore() {
    if [ -z "$1" ]; then
        log_error "请指定备份文件: ./deploy.sh restore <backup_file>"
        exit 1
    fi
    
    log_info "恢复数据库..."
    cat "$1" | docker-compose exec -T postgres psql -U $POSTGRES_USER $POSTGRES_DB
    log_info "恢复完成"
}

update() {
    log_info "更新代码..."
    git pull
    
    log_info "重新构建并重启..."
    build
    migrate
    collectstatic
    restart
    
    log_info "更新完成"
}

health_check() {
    log_info "健康检查..."
    
    curl -f http://localhost:8000/health/ && log_info "后端服务正常" || log_error "后端服务异常"
    curl -f http://localhost/ && log_info "前端服务正常" || log_error "前端服务异常"
}

clean() {
    log_warn "这将删除所有 Docker 容器、镜像和数据卷！"
    read -p "确定要继续吗？(y/N) " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        docker-compose down -v --rmi all
        log_info "清理完成"
    else
        log_info "已取消"
    fi
}

show_help() {
    echo "
使用方法: ./deploy.sh [命令]

命令:
  setup          初始化环境配置（首次部署）
  build          构建 Docker 镜像
  start          启动所有服务
  stop           停止所有服务
  restart        重启所有服务
  status         查看服务状态
  logs [服务]    查看日志（可选指定服务名）
  migrate        运行数据库迁移
  collectstatic  收集静态文件
  createsuperuser 创建超级管理员
  shell          进入 Django shell
  db_shell       进入数据库 shell
  backup         备份数据库和媒体文件
  restore <file> 恢复数据库
  update         拉取代码并更新部署
  health         健康检查
  clean          清理所有 Docker 资源
  help           显示帮助信息

示例:
  ./deploy.sh setup        # 首次部署初始化
  ./deploy.sh start        # 启动服务
  ./deploy.sh logs backend # 查看后端日志
  ./deploy.sh update       # 更新部署
"
}

case "$1" in
    setup)
        setup_env
        ;;
    build)
        build
        ;;
    start)
        start
        ;;
    stop)
        stop
        ;;
    restart)
        restart
        ;;
    logs)
        shift
        logs "$@"
        ;;
    status)
        status
        ;;
    migrate)
        migrate
        ;;
    collectstatic)
        collectstatic
        ;;
    createsuperuser)
        createsuperuser
        ;;
    shell)
        shell
        ;;
    db_shell)
        db_shell
        ;;
    backup)
        backup
        ;;
    restore)
        restore "$2"
        ;;
    update)
        update
        ;;
    health)
        health_check
        ;;
    clean)
        clean
        ;;
    help|--help|-h|"")
        show_help
        ;;
    *)
        log_error "未知命令: $1"
        show_help
        exit 1
        ;;
esac
