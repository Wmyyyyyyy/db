# 前端开发规范

## 代码风格规范

### JavaScript/TypeScript

- 使用单引号 `'` 而非双引号 `"`
- 使用2个空格缩进
- 语句结尾不使用分号
- 对象字面量属性使用尾随逗号
- 函数参数超过3个时换行

### Vue组件

- 组件名使用PascalCase命名
- 组件文件名使用PascalCase或kebab-case
- 组件选项顺序：
  1. name
  2. components
  3. props
  4. emits
  5. setup/data
  6. computed
  7. watch
  8. lifecycle hooks
  9. methods

### CSS/SCSS

- 使用BEM命名规范
- 颜色值使用变量定义
- 避免使用!important
- 响应式断点使用Tailwind CSS预设值

## 目录结构规范

```
src/
├── api/          # API接口定义
├── assets/       # 静态资源
├── components/   # 可复用组件
│   ├── common/   # 通用组件
│   └── business/ # 业务组件
├── composables/  # Composition函数
├── config/       # 配置文件
├── directives/   # 自定义指令
├── layouts/      # 布局组件
├── pages/        # 页面组件
├── plugins/      # 插件
├── router/       # 路由配置
├── stores/       # 状态管理
├── styles/       # 全局样式
├── utils/        # 工具函数
└── views/        # 视图组件
```

## 命名规范

### 文件命名

- 组件文件：PascalCase (如 `UserProfile.vue`)
- 工具文件：kebab-case (如 `format-date.js`)
- 配置文件：kebab-case (如 `api-config.js`)

### 变量命名

- 常量：UPPER_SNAKE_CASE
- 变量：camelCase
- 布尔值：is/has/can前缀
- 数组：复数形式

### 函数命名

- 普通函数：动词开头 (getUser, formatDate)
- 事件处理：handle前缀 (handleClick, handleSubmit)
- 工具函数：功能描述 (formatDate, validateEmail)

## Git提交规范

使用Angular提交规范：

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Type类型

- feat: 新功能
- fix: 修复bug
- docs: 文档更新
- style: 代码格式调整
- refactor: 代码重构
- test: 测试相关
- chore: 构建过程或辅助工具变动

### 示例

```
feat(user): 添加用户头像上传功能

- 支持jpg/png/webp格式
- 限制文件大小为2MB
- 添加上传进度显示

Closes #123
```

## 代码质量要求

### 复杂度控制

- 函数圈复杂度不超过10
- 单个文件不超过500行
- 函数参数不超过4个

### 注释规范

```javascript
/**
 * 获取用户信息
 * @param {number} userId - 用户ID
 * @returns {Promise<Object>} 用户信息对象
 * @throws {Error} 当用户不存在时抛出错误
 */
function getUserInfo(userId) {
  // 实现代码
}
```

### 错误处理

- 所有异步操作必须有错误处理
- 用户输入必须进行验证
- API调用需要loading状态和错误提示

## 性能优化要求

### 加载优化

- 图片使用懒加载
- 组件按需加载
- 路由懒加载

### 渲染优化

- 合理使用v-show和v-if
- 列表渲染使用key
- 避免不必要的响应式数据

### 网络优化

- 合理设置HTTP缓存
- API请求防抖节流
- 错误重试机制

## 安全规范

### XSS防护

- 所有用户输入都要转义
- 使用DOMPurify清理HTML
- 避免使用v-html

### CSRF防护

- 使用CSRF Token
- 验证Referer头部
- 敏感操作二次确认

### 数据安全

- 敏感信息不记录日志
- Token安全存储
- 权限验证不依赖前端

## 测试要求

### 单元测试

- 核心业务逻辑100%覆盖
- 工具函数100%覆盖
- 组件关键功能80%以上覆盖

### E2E测试

- 核心业务流程覆盖
- 关键用户场景覆盖
- 边界条件测试

## 评审检查清单

代码合并前必须通过以下检查：

- [ ] 代码符合规范要求
- [ ] 通过ESLint检查
- [ ] 通过单元测试
- [ ] 代码评审通过
- [ ] 性能测试达标
- [ ] 安全扫描通过
