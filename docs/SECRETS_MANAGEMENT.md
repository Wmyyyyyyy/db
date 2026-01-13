# 密钥管理流程文档

## 概述

本文档详细说明了社区博客系统的密钥管理流程、最佳实践和安全策略。

## 密钥类型

### 1. 应用密钥

| 密钥名称 | 用途 | 长度要求 | 生成方法 |
|---------|------|---------|---------|
| Django SECRET_KEY | Django加密和签名 | 50+ 字符 | `python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"` |
| JWT SECRET_KEY | JWT令牌签名 | 32+ 字符 | `openssl rand -base64 32` |

### 2. 数据库密码

| 密码类型 | 用途 | 强度要求 | 生成方法 |
|---------|------|---------|---------|
| PostgreSQL密码 | 数据库访问 | 16+ 字符，包含大小写字母、数字、特殊字符 | `openssl rand -base64 24` |

### 3. 服务密码

| 密码类型 | 用途 | 强度要求 | 生成方法 |
|---------|------|---------|---------|
| Grafana管理员密码 | 监控系统访问 | 16+ 字符 | `openssl rand -base64 16` |
| 邮箱应用密码 | SMTP发送邮件 | 由邮件服务商提供 | 在邮箱设置中生成 |

---

## 密钥生成

### 自动生成（推荐）

#### Linux/Mac

```bash
# 赋予执行权限
chmod +x scripts/generate-keys.sh

# 运行脚本
./scripts/generate-keys.sh
```

#### Windows

```cmd
# 运行脚本
scripts\generate-keys.bat
```

### 手动生成

#### Django SECRET_KEY

```bash
python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"
```

#### JWT SECRET_KEY

```bash
openssl rand -base64 32
```

#### 数据库密码

```bash
# 生成24位随机密码
openssl rand -base64 24

# 生成32位随机密码
openssl rand -base64 32
```

#### Grafana管理员密码

```bash
openssl rand -base64 16
```

---

## 密钥存储

### 开发环境

**存储位置**:
- `backend/.env.development`
- `web-client/.env.development`
- `admin-client/.env.development`

**安全要求**:
- ✅ 可以使用简单的密钥（如 `dev-secret-key`）
- ✅ 可以提交到私有仓库（如果团队内部使用）
- ❌ 不要提交到公共仓库
- ❌ 不要使用生产环境密钥

### 生产环境

**存储位置**:
- `.env.production`（根目录）
- `backend/.env.production`
- `web-client/.env.production`
- `admin-client/.env.production`

**安全要求**:
- ✅ 必须使用强随机密钥
- ✅ 文件权限设置为 600（仅所有者可读写）
- ✅ 使用密钥管理服务（推荐）
- ❌ 绝对不要提交到版本控制
- ❌ 不要通过邮件或聊天工具传输
- ❌ 不要在日志中输出

### 文件权限设置

#### Linux/Mac

```bash
# 设置环境变量文件权限为 600
chmod 600 .env.production
chmod 600 backend/.env.production
chmod 600 web-client/.env.production
chmod 600 admin-client/.env.production

# 验证权限
ls -la .env.production
# 应显示: -rw------- (600)
```

#### Windows

```powershell
# 使用PowerShell设置文件权限
icacls .env.production /inheritance:r
icacls .env.production /grant:r "$env:USERNAME:(R,W)"
```

---

## 密钥管理服务

### 推荐的密钥管理服务

#### 1. AWS Secrets Manager

**优点**:
- 自动轮换密钥
- 细粒度访问控制
- 审计日志
- 与AWS服务集成

**使用方法**:
```bash
# 存储密钥
aws secretsmanager create-secret \
    --name blog/production/django-secret \
    --secret-string "your-secret-key"

# 获取密钥
aws secretsmanager get-secret-value \
    --secret-id blog/production/django-secret \
    --query SecretString \
    --output text
```

#### 2. HashiCorp Vault

**优点**:
- 开源
- 动态密钥生成
- 密钥版本控制
- 多云支持

**使用方法**:
```bash
# 存储密钥
vault kv put secret/blog/production \
    django_secret="your-secret-key" \
    jwt_secret="your-jwt-secret"

# 获取密钥
vault kv get -field=django_secret secret/blog/production
```

#### 3. Azure Key Vault

**优点**:
- 与Azure服务集成
- HSM支持
- 访问策略管理

#### 4. Google Cloud Secret Manager

**优点**:
- 与GCP服务集成
- 自动版本控制
- IAM集成

### Docker Secrets

**使用方法**:
```bash
# 创建密钥
echo "your-secret-key" | docker secret create django_secret -

# 在docker-compose.yml中使用
services:
  backend:
    secrets:
      - django_secret
    environment:
      SECRET_KEY_FILE: /run/secrets/django_secret

secrets:
  django_secret:
    external: true
```

---

## 密钥轮换

### 轮换策略

| 密钥类型 | 轮换频率 | 优先级 |
|---------|---------|--------|
| Django SECRET_KEY | 每季度 | 高 |
| JWT SECRET_KEY | 每季度 | 高 |
| 数据库密码 | 每半年 | 中 |
| 服务密码 | 每半年 | 中 |

### 轮换流程

#### 1. 准备阶段

```bash
# 1. 生成新密钥
./scripts/generate-keys.sh > new-keys.txt

# 2. 备份当前配置
cp .env.production .env.production.backup.$(date +%Y%m%d)

# 3. 通知团队成员
```

#### 2. 更新阶段

```bash
# 1. 更新环境变量文件
vim .env.production

# 2. 重启服务
docker-compose -f docker-compose.prod.yml restart

# 3. 验证服务正常
docker-compose -f docker-compose.prod.yml ps
```

#### 3. 验证阶段

```bash
# 1. 测试API访问
curl https://benevolence.com.cn/api/v1/health/

# 2. 测试用户登录
# 3. 检查日志
docker-compose -f docker-compose.prod.yml logs backend

# 4. 监控错误率
```

#### 4. 清理阶段

```bash
# 1. 删除旧密钥备份（30天后）
find . -name ".env.production.backup.*" -mtime +30 -delete

# 2. 更新密钥管理服务
# 3. 更新文档
```

---

## 密钥泄露应急响应

### 发现密钥泄露时

#### 立即行动（0-1小时）

1. **评估影响范围**
   - 确定泄露的密钥类型
   - 确定泄露时间
   - 确定可能的访问者

2. **撤销泄露的密钥**
   ```bash
   # 生成新密钥
   ./scripts/generate-keys.sh
   
   # 立即更新生产环境
   vim .env.production
   docker-compose -f docker-compose.prod.yml restart
   ```

3. **撤销所有活动会话**
   ```bash
   # 清空Redis中的会话
   docker-compose exec redis redis-cli FLUSHDB
   ```

#### 短期行动（1-24小时）

4. **审计访问日志**
   ```bash
   # 检查异常访问
   docker-compose logs backend | grep "401\|403\|500"
   
   # 检查数据库访问
   docker-compose exec db psql -U blog_user -d blog_db -c "SELECT * FROM pg_stat_activity;"
   ```

5. **通知相关人员**
   - 通知团队成员
   - 通知安全团队
   - 必要时通知用户

6. **更新所有密钥**
   - 更换所有相关密钥
   - 更新密钥管理服务
   - 更新文档

#### 长期行动（1-7天）

7. **根因分析**
   - 分析泄露原因
   - 记录事件详情
   - 制定预防措施

8. **加强安全措施**
   - 实施密钥管理服务
   - 加强访问控制
   - 增加安全培训

9. **监控和验证**
   - 持续监控异常活动
   - 验证新密钥正常工作
   - 更新应急响应流程

---

## 安全检查清单

### 开发环境

- [ ] 环境变量文件已创建
- [ ] 使用简单的开发密钥
- [ ] 不使用生产环境密钥
- [ ] 团队成员了解密钥管理流程

### 生产环境部署前

- [ ] 生成所有强随机密钥
- [ ] 更新所有环境变量文件
- [ ] 设置正确的文件权限（600）
- [ ] 验证 .gitignore 排除敏感文件
- [ ] 测试密钥是否正常工作
- [ ] 备份密钥到安全位置
- [ ] 文档化密钥存储位置

### 生产环境运行中

- [ ] 定期轮换密钥（每季度）
- [ ] 监控异常访问
- [ ] 审计密钥访问日志
- [ ] 保持密钥管理文档更新
- [ ] 定期进行安全审计
- [ ] 测试应急响应流程

---

## 常见问题

### Q1: 如何在Docker容器中使用环境变量？

**答**: Docker Compose会自动加载 `.env` 文件和 `env_file` 指定的文件。

```yaml
# docker-compose.prod.yml
services:
  backend:
    env_file:
      - .env.production
    environment:
      - DEBUG=False
```

### Q2: 如何在CI/CD中管理密钥？

**答**: 使用CI/CD平台的密钥管理功能。

**GitHub Actions**:
```yaml
- name: Deploy
  env:
    SECRET_KEY: ${{ secrets.DJANGO_SECRET_KEY }}
    JWT_SECRET: ${{ secrets.JWT_SECRET_KEY }}
```

**GitLab CI**:
```yaml
deploy:
  script:
    - echo "SECRET_KEY=$SECRET_KEY" > .env.production
  variables:
    SECRET_KEY: $SECRET_KEY
```

### Q3: 密钥泄露到Git历史中怎么办？

**答**: 使用 `git-filter-repo` 或 `BFG Repo-Cleaner` 清理历史。

```bash
# 使用BFG清理
bfg --replace-text passwords.txt

# 强制推送
git push --force
```

**重要**: 清理后仍需轮换所有泄露的密钥。

### Q4: 如何在多个环境之间同步密钥？

**答**: 使用密钥管理服务或加密的密钥存储。

```bash
# 使用ansible-vault加密
ansible-vault encrypt .env.production

# 解密
ansible-vault decrypt .env.production
```

### Q5: 开发环境可以使用生产密钥吗？

**答**: 绝对不可以！开发环境必须使用独立的密钥。

---

## 最佳实践总结

### ✅ 应该做的

1. **使用强随机密钥**
   - 至少32个字符
   - 包含大小写字母、数字、特殊字符

2. **环境隔离**
   - 每个环境使用独立的密钥
   - 不要在开发环境使用生产密钥

3. **访问控制**
   - 限制密钥文件访问权限
   - 使用密钥管理服务
   - 实施最小权限原则

4. **定期轮换**
   - 每季度轮换应用密钥
   - 每半年轮换数据库密码
   - 记录轮换历史

5. **监控和审计**
   - 监控异常访问
   - 审计密钥访问日志
   - 定期安全审计

### ❌ 不应该做的

1. **不要硬编码密钥**
   - 不要在代码中硬编码
   - 不要在配置文件中硬编码

2. **不要提交到版本控制**
   - 不要提交 `.env.production`
   - 不要提交包含密钥的文件

3. **不要通过不安全渠道传输**
   - 不要通过邮件发送
   - 不要通过聊天工具发送
   - 不要通过HTTP传输

4. **不要在日志中输出**
   - 不要记录密钥到日志
   - 不要在错误消息中暴露密钥

5. **不要重复使用密钥**
   - 不要在多个服务使用相同密钥
   - 不要在多个环境使用相同密钥

---

## 参考资源

- [OWASP Secrets Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html)
- [12-Factor App: Config](https://12factor.net/config)
- [Django Security Settings](https://docs.djangoproject.com/en/stable/topics/security/)
- [AWS Secrets Manager](https://aws.amazon.com/secrets-manager/)
- [HashiCorp Vault](https://www.vaultproject.io/)
- [Docker Secrets](https://docs.docker.com/engine/swarm/secrets/)

---

**文档维护**: DevOps团队  
**最后更新**: 2026-01-12  
**版本**: 1.0.0
