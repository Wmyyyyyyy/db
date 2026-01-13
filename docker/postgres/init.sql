-- PostgreSQL初始化脚本
-- 用于Docker容器首次启动时初始化数据库

-- 创建数据库（如果不存在）
-- 注意：在Docker环境中，数据库通常通过环境变量POSTGRES_DB自动创建
-- 这里提供备用方案

-- 开发环境数据库
DO $$
BEGIN
    IF NOT EXISTS (SELECT FROM pg_database WHERE datname = 'community_blog') THEN
        CREATE DATABASE community_blog;
    END IF;
END
$$;

-- 生产环境数据库
DO $$
BEGIN
    IF NOT EXISTS (SELECT FROM pg_database WHERE datname = 'blog_db') THEN
        CREATE DATABASE blog_db;
    END IF;
END
$$;

-- 切换到开发数据库
\c community_blog;

-- 创建扩展（如果需要全文搜索）
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;

-- 设置默认字符集
ALTER DATABASE community_blog SET client_encoding TO 'UTF8';
ALTER DATABASE community_blog SET timezone TO 'Asia/Shanghai';

-- 切换到生产数据库
\c blog_db;

-- 创建扩展
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;

-- 设置默认字符集
ALTER DATABASE blog_db SET client_encoding TO 'UTF8';
ALTER DATABASE blog_db SET timezone TO 'Asia/Shanghai';

-- 创建用户和授权（生产环境）
-- 注意：密码应该通过环境变量设置，这里仅作为示例
DO $$
BEGIN
    IF NOT EXISTS (SELECT FROM pg_user WHERE usename = 'blog_user') THEN
        CREATE USER blog_user WITH PASSWORD 'change_this_password';
    END IF;
END
$$;

-- 授予数据库权限
GRANT ALL PRIVILEGES ON DATABASE blog_db TO blog_user;

-- 切换到blog_db数据库授予schema权限
\c blog_db;
GRANT ALL PRIVILEGES ON SCHEMA public TO blog_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO blog_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO blog_user;

-- 设置默认权限（对未来创建的对象）
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL PRIVILEGES ON TABLES TO blog_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL PRIVILEGES ON SEQUENCES TO blog_user;

-- 输出初始化完成信息
\echo '========================================='
\echo 'PostgreSQL初始化完成'
\echo '开发数据库: community_blog'
\echo '生产数据库: blog_db'
\echo '生产用户: blog_user'
\echo '========================================='
