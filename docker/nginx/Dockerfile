# Nginx反向代理Dockerfile
FROM nginx:1.25-alpine

# 维护者信息
LABEL maintainer="benevolence.com.cn"

# 删除默认配置
RUN rm /etc/nginx/conf.d/default.conf

# 复制自定义配置文件
# 注意：实际使用时通过docker-compose挂载对应环境的配置
COPY nginx.conf /etc/nginx/nginx.conf

# 创建日志目录
RUN mkdir -p /var/log/nginx

# 创建SSL证书目录
RUN mkdir -p /etc/nginx/ssl

# 暴露端口
EXPOSE 80 443

# 健康检查
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
    CMD wget --quiet --tries=1 --spider http://localhost/health || exit 1

# 启动Nginx
CMD ["nginx", "-g", "daemon off;"]
