# 静心启慧 - 微信小程序

中国传统文化社区博客平台的微信小程序端。

## 快速开始

### 1. 开发工具设置

**重要：必须先配置开发工具才能正常运行！**

1. 打开微信开发者工具
2. 点击右上角 **详情**
3. 选择 **本地设置** 标签
4. **勾选** "不校验合法域名、web-view（业务域名）、TLS 版本以及 HTTPS 证书"

> 这一步非常重要！不勾选将无法访问本地后端服务。

### 2. 启动后端服务

```bash
cd backend
python manage.py runserver 0.0.0.0:8000
```

确保后端运行在 `http://localhost:8000`

### 3. 导入项目

1. 打开微信开发者工具
2. 选择 **导入项目**
3. 选择 `mini-program` 目录
4. AppID 选择 **测试号** 或输入你的 AppID
5. 点击 **导入**

### 4. 运行项目

项目导入后会自动编译运行。如果遇到问题，请查看下面的常见问题。

## 项目结构

```
mini-program/
├── pages/              # 页面
│   ├── index/         # 首页
│   ├── blog/          # 博客
│   ├── qa/            # 问答
│   ├── column/        # 专栏
│   ├── dynamic/       # 动态
│   ├── user/          # 用户
│   ├── notification/  # 通知
│   ├── search/        # 搜索
│   └── auth/          # 认证
├── components/         # 组件
│   ├── blog-card/     # 博客卡片
│   ├── question-card/ # 问题卡片
│   ├── column-card/   # 专栏卡片
│   ├── dynamic-card/  # 动态卡片
│   ├── user-card/     # 用户卡片
│   └── comment-list/  # 评论列表
├── api/               # API接口
│   ├── blog.js        # 博客API
│   ├── qa.js          # 问答API
│   ├── column.js      # 专栏API
│   ├── dynamic.js     # 动态API
│   ├── user.js        # 用户API
│   ├── comment.js     # 评论API
│   ├── notification.js # 通知API
│   └── common.js      # 公共API
├── utils/             # 工具函数
│   ├── request.js     # 请求封装
│   ├── response.js    # 响应处理
│   ├── auth.js        # 认证工具
│   ├── format.js      # 格式化工具
│   ├── cache.js       # 缓存工具
│   ├── image.js       # 图片工具
│   ├── performance.js # 性能监控
│   └── error-handler.js # 错误处理
├── config/            # 配置
│   └── index.js       # 配置文件
├── assets/            # 静态资源
│   └── images/        # 图片
├── app.js             # 应用入口
├── app.json           # 应用配置
├── app.wxss           # 全局样式
└── project.config.json # 项目配置
```

## 功能模块

### 已实现功能

- ✅ 微信登录
- ✅ 首页信息流
- ✅ 博客列表和详情
- ✅ 问答列表和详情
- ✅ 专栏列表和详情
- ✅ 动态发布和浏览
- ✅ 用户主页
- ✅ 评论功能
- ✅ 点赞、收藏、关注
- ✅ 通知中心
- ✅ 搜索功能

### 待实现功能

- ⏳ 博客发布（编辑器）
- ⏳ 问题提问
- ⏳ 专栏创建
- ⏳ 个人设置
- ⏳ 消息聊天

## 常见问题

### Q1: 报错 "不在合法域名列表中"

**原因**: 没有勾选"不校验合法域名"

**解决**: 
1. 点击右上角 **详情**
2. 选择 **本地设置**
3. 勾选 "不校验合法域名..."

### Q2: 报错 "Cannot read property 'globalData' of undefined"

**原因**: `getApp()` 在 app 未完全初始化时被调用

**解决**: 已修复，现在优先从 `wx.getStorageSync()` 读取数据

### Q3: 网络请求失败

**检查清单**:
- [ ] 后端服务是否启动（`http://localhost:8000`）
- [ ] 是否勾选"不校验合法域名"
- [ ] 防火墙是否阻止了请求
- [ ] 查看控制台错误信息

### Q4: 图片加载失败

**原因**: 图片路径不正确或图片不存在

**解决**: 
- 检查图片路径
- 确保图片文件存在
- 使用网络图片时确保 URL 正确

### Q5: 页面空白

**检查清单**:
- [ ] 查看控制台是否有错误
- [ ] 检查 API 请求是否成功
- [ ] 检查数据是否正确返回
- [ ] 尝试清除缓存重新编译

## 开发指南

### 添加新页面

1. 在 `pages/` 目录创建页面文件夹
2. 创建 `.js`, `.wxml`, `.wxss`, `.json` 文件
3. 在 `app.json` 中注册页面

### 添加新组件

1. 在 `components/` 目录创建组件文件夹
2. 创建 `.js`, `.wxml`, `.wxss`, `.json` 文件
3. 在页面的 `.json` 中引用组件

### 调用 API

```javascript
const { getBlogList } = require('../../api/blog')
const { isSuccess, getData } = require('../../utils/response')

async function loadBlogs() {
  const response = await getBlogList({ page: 1 })
  if (isSuccess(response)) {
    const data = getData(response)
    this.setData({
      blogs: data.items
    })
  }
}
```

## 性能优化

- 使用分包加载减小主包体积
- 图片懒加载和压缩
- 请求缓存策略
- 防抖和节流
- 虚拟列表（长列表）

详见 [性能优化指南](./PERFORMANCE_OPTIMIZATION_SUMMARY.md)

## 相关文档

### 开发文档
- [开发环境配置](./DEVELOPMENT_SETUP.md)
- [快速开始指南](./QUICK_START.md)
- [认证实现总结](./AUTH_IMPLEMENTATION_SUMMARY.md)
- [交互功能实现](./INTERACTION_IMPLEMENTATION.md)
- [搜索功能实现](./SEARCH_IMPLEMENTATION.md)
- [通知中心实现](./NOTIFICATION_IMPLEMENTATION.md)
- [性能优化总结](./PERFORMANCE_OPTIMIZATION_SUMMARY.md)

### 部署文档 ⚠️
- [**生产环境部署清单**](./PRODUCTION_DEPLOYMENT_CHECKLIST.md) - 📋 完整部署步骤
- [**生产环境快速参考**](./PRODUCTION_QUICK_REFERENCE.md) - 🚀 5分钟快速部署
- [故障排查指南](./TROUBLESHOOTING.md)

> **重要提醒**：部署到生产环境前，请务必阅读部署文档！

## 技术栈

- 微信小程序原生框架
- ES6+ JavaScript
- WXSS 样式
- 后端 API: Django REST Framework

## 联系方式

如有问题，请查看项目文档或联系开发团队。
