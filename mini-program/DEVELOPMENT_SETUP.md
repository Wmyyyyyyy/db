# 微信小程序开发环境配置

## 开发工具设置

### 1. 不校验合法域名（开发阶段必需）

在微信开发者工具中：

1. 点击右上角 **详情**
2. 选择 **本地设置** 标签
3. 勾选 **不校验合法域名、web-view（业务域名）、TLS 版本以及 HTTPS 证书**

这样才能在开发阶段访问 `http://localhost:8000`

### 2. 启动后端服务

```bash
cd backend
python manage.py runserver 0.0.0.0:8000
```

确保后端服务运行在 `http://localhost:8000`

### 3. 配置 AppID

在 `mini-program/project.config.json` 中配置你的 AppID：

```json
{
  "appid": "你的AppID",
  ...
}
```

如果没有 AppID，可以使用测试号。

## 常见问题

### Q1: 报错 "不在合法域名列表中"

**原因**: 没有勾选"不校验合法域名"

**解决**: 按照上面步骤1操作

### Q2: 报错 "Cannot read property 'globalData' of undefined"

**原因**: `getApp()` 在 app 未完全初始化时被调用

**解决**: 已修复，现在优先从 `wx.getStorageSync()` 读取数据

### Q3: 网络请求失败

**检查清单**:
- [ ] 后端服务是否启动
- [ ] 后端地址是否正确（`http://localhost:8000`）
- [ ] 是否勾选"不校验合法域名"
- [ ] 防火墙是否阻止了请求

### Q4: 图片加载失败

**原因**: 图片路径不正确或图片不存在

**解决**: 
- 检查图片路径是否正确
- 确保图片文件存在于 `mini-program/assets/images/` 目录
- 使用网络图片时确保 URL 正确

## 生产环境配置

### 1. 配置服务器域名

在微信公众平台配置合法域名：

1. 登录 [微信公众平台](https://mp.weixin.qq.com/)
2. 进入 **开发** -> **开发管理** -> **开发设置**
3. 在 **服务器域名** 中配置：
   - request合法域名: `https://api.yourdomain.com`
   - uploadFile合法域名: `https://api.yourdomain.com`
   - downloadFile合法域名: `https://api.yourdomain.com`

### 2. 修改 API 地址

在 `mini-program/utils/request.js` 中修改生产环境配置：

```javascript
const PROD_CONFIG = {
  baseURL: 'https://api.yourdomain.com/api/v1',
  timeout: 10000
}
```

### 3. 上传代码

1. 在开发者工具中点击 **上传**
2. 填写版本号和项目备注
3. 上传成功后在微信公众平台提交审核

## 调试技巧

### 1. 查看网络请求

在开发者工具中：
- 点击 **调试器** 标签
- 选择 **Network** 面板
- 查看所有网络请求和响应

### 2. 查看 Console 日志

在开发者工具中：
- 点击 **调试器** 标签
- 选择 **Console** 面板
- 查看所有日志输出

### 3. 清除缓存

```javascript
// 在 Console 中执行
wx.clearStorageSync()
```

或者在开发者工具中：
- 点击 **清缓存** -> **清除数据缓存**

## 性能优化建议

1. **图片优化**
   - 使用 WebP 格式
   - 压缩图片大小
   - 使用 CDN 加速

2. **代码优化**
   - 使用分包加载
   - 按需加载组件
   - 减少不必要的 setData

3. **网络优化**
   - 使用缓存策略
   - 合并请求
   - 使用 HTTP/2

## 相关文档

- [微信小程序开发文档](https://developers.weixin.qq.com/miniprogram/dev/framework/)
- [API 响应规范](../.kiro/steering/api-response-specification.md)
- [项目开发规范](../.kiro/steering/project-standards.md)
