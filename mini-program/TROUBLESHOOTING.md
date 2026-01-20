# 故障排除指南

## 常见错误及解决方案

### 1. "不在合法域名列表中" 错误

**错误信息**:
```
request 合法域名校验出错
http://localhost:8000 不在以下 request 合法域名列表中
```

**原因**: 
- 开发工具没有关闭域名校验

**解决方案**:
1. 点击开发工具右上角 **详情**
2. 选择 **本地设置** 标签
3. **勾选** "不校验合法域名、web-view（业务域名）、TLS 版本以及 HTTPS 证书"
4. 重新编译项目

---

### 2. "Cannot read property 'globalData' of undefined" 错误

**错误信息**:
```
TypeError: Cannot read property 'globalData' of undefined
at isLoggedIn (auth.js:143)
```

**原因**: 
- `getApp()` 在 app 未完全初始化时被调用

**解决方案**:
- 已修复，现在优先从 `wx.getStorageSync()` 读取数据
- 如果仍然出现，请更新 `utils/auth.js` 文件

---

### 3. "网络连接失败" 错误

**错误信息**:
```
加载内容失败: {code: -1, message: "网络连接失败"}
```

**可能原因**:
1. 后端服务未启动
2. 后端地址配置错误
3. 防火墙阻止了请求
4. 没有关闭域名校验

**解决方案**:

#### 检查后端服务
```bash
# 启动后端服务
cd backend
python manage.py runserver 0.0.0.0:8000

# 测试后端是否可访问
curl http://localhost:8000/api/v1/
```

#### 检查配置
打开 `config/index.js`，确认 `apiBaseUrl` 配置正确：
```javascript
apiBaseUrl: 'http://localhost:8000/api/v1'
```

#### 检查防火墙
- Windows: 允许 Python 通过防火墙
- Mac: 系统偏好设置 -> 安全性与隐私 -> 防火墙

#### 关闭域名校验
按照错误1的解决方案操作

---

### 4. 图片加载失败

**错误信息**:
```
Failed to load local image resource /assets/images/default-avatar.png
```

**原因**: 
- 图片文件不存在
- 图片路径错误

**解决方案**:

#### 方案1: 使用网络图片
修改 `config/index.js`:
```javascript
defaultAvatar: 'https://via.placeholder.com/100',
defaultCover: 'https://via.placeholder.com/400x200'
```

#### 方案2: 添加本地图片
1. 在 `assets/images/` 目录添加图片文件
2. 确保文件名正确：`default-avatar.png`

#### 方案3: 使用 Base64
```javascript
// 在组件中使用
<image src="data:image/svg+xml;base64,..." />
```

---

### 5. 页面空白

**可能原因**:
1. API 请求失败
2. 数据格式错误
3. 组件渲染错误
4. 缓存问题

**解决方案**:

#### 检查控制台
1. 打开开发工具 **调试器**
2. 查看 **Console** 面板
3. 查看错误信息

#### 检查网络请求
1. 打开 **Network** 面板
2. 查看请求是否成功
3. 查看响应数据格式

#### 清除缓存
1. 点击 **清缓存** -> **清除数据缓存**
2. 或在 Console 执行：`wx.clearStorageSync()`
3. 重新编译项目

#### 检查数据
在页面 `.js` 文件中添加日志：
```javascript
console.log('数据:', this.data)
```

---

### 6. 登录失败

**错误信息**:
```
登录失败: 获取微信登录code失败
```

**可能原因**:
1. AppID 配置错误
2. 网络问题
3. 微信服务器问题

**解决方案**:

#### 检查 AppID
1. 打开 `project.config.json`
2. 确认 `appid` 配置正确
3. 或使用测试号：`"appid": "touristappid"`

#### 检查后端配置
打开 `backend/.env`，确认微信配置：
```
WECHAT_APP_ID=你的AppID
WECHAT_APP_SECRET=你的AppSecret
```

#### 测试登录流程
```javascript
// 在 Console 执行
wx.login({
  success: res => console.log('code:', res.code),
  fail: err => console.error('登录失败:', err)
})
```

---

### 7. Token 过期

**错误信息**:
```
登录已过期，请重新登录
```

**原因**: 
- JWT Token 已过期（默认24小时）

**解决方案**:
1. 重新登录
2. 或实现自动刷新 Token（已实现）

---

### 8. 权限不足

**错误信息**:
```
权限不足
```

**原因**: 
- 用户没有执行该操作的权限
- 未登录

**解决方案**:
1. 确认已登录
2. 确认用户角色正确
3. 检查后端权限配置

---

### 9. 编译错误

**错误信息**:
```
module "xxx" is not defined
```

**原因**: 
- 模块路径错误
- 模块未导出

**解决方案**:

#### 检查路径
```javascript
// 相对路径
const { request } = require('../../utils/request')

// 绝对路径（不推荐）
const { request } = require('/utils/request')
```

#### 检查导出
确保模块正确导出：
```javascript
// utils/request.js
module.exports = {
  request,
  get,
  post
}
```

---

### 10. 性能问题

**症状**:
- 页面加载慢
- 滚动卡顿
- 内存占用高

**解决方案**:

#### 优化图片
```javascript
// 使用压缩图片
<image src="{{imageUrl}}?x-oss-process=image/resize,w_750" />

// 启用懒加载
<image lazy-load="{{true}}" />
```

#### 优化列表
```javascript
// 使用虚拟列表
// 分页加载
// 防抖节流
```

#### 优化请求
```javascript
// 启用缓存
const response = await request({
  url: '/blogs/',
  enableCache: true,
  cacheTime: 5 * 60 * 1000
})
```

详见 [性能优化指南](./PERFORMANCE_OPTIMIZATION_SUMMARY.md)

---

## 调试技巧

### 1. 使用 Console

```javascript
// 打印变量
console.log('变量:', variable)

// 打印对象
console.log('对象:', JSON.stringify(object, null, 2))

// 打印错误
console.error('错误:', error)

// 打印警告
console.warn('警告:', warning)
```

### 2. 使用 Debugger

```javascript
// 在代码中添加断点
debugger

// 或在开发工具中设置断点
```

### 3. 查看网络请求

1. 打开 **Network** 面板
2. 查看请求详情
3. 查看请求头和响应

### 4. 查看存储

```javascript
// 查看所有存储
console.log('Storage:', wx.getStorageInfoSync())

// 查看特定键
console.log('Token:', wx.getStorageSync('token'))
```

### 5. 模拟慢网络

1. 打开 **Network** 面板
2. 选择网络类型（如 3G）
3. 测试慢网络下的表现

---

## 获取帮助

如果以上方案都无法解决问题：

1. 查看 [微信小程序官方文档](https://developers.weixin.qq.com/miniprogram/dev/framework/)
2. 查看项目其他文档
3. 联系开发团队

---

## 常用命令

```bash
# 启动后端
cd backend
python manage.py runserver 0.0.0.0:8000

# 查看后端日志
tail -f backend/logs/debug.log

# 测试 API
curl http://localhost:8000/api/v1/blogs/

# 清除小程序缓存（在 Console 执行）
wx.clearStorageSync()
```

---

## 预防措施

1. **定期更新依赖**
2. **编写单元测试**
3. **代码审查**
4. **性能监控**
5. **错误日志收集**
6. **用户反馈收集**
