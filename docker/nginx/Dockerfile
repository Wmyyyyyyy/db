# Nginx反向代理Dockerfile
FROM nginx:1.25-alpine

# 维护者信息
LABEL maintainer="benevolence.com.cn"

# 删除默认配置
RUN rm /etc/nginx/conf.d/default.conf

# 创建必要的目录
RUN mkdir -p /var/log/nginx /etc/nginx/ssl /app/static /app/media

# 暴露端口
EXPOSE 80 443

# 健康检查
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
    CMD wget --quiet --tries=1 --spider http://localhost/health || exit 1

# 启动Nginx
# 配置文件通过docker-compose挂载
CMD ["nginx", "-g", "daemon off;"]
