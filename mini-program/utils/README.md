# 工具函数文档

本目录包含微信小程序的所有工具函数，提供统一的API调用、响应处理、认证管理和数据格式化功能。

## 目录结构

```
utils/
├── request.js      # HTTP请求封装
├── response.js     # 响应数据处理
├── auth.js         # 认证管理
├── format.js       # 数据格式化
├── index.js        # 统一导出
└── README.md       # 本文档
```

## 使用指南

### 1. 请求工具 (request.js)

提供统一的HTTP请求封装，支持自动token管理、错误处理和加载提示。

#### 基础用法

```javascript
const { request, get, post, put, del } = require('../../utils/request')

// GET请求
const response = await get('/blogs/', { page: 1, page_size: 20 })

// POST请求
const response = await post('/blogs/', {
  title: '标题',
  content: '内容'
})

// PUT请求
const response = await put('/blogs/1/', {
  title: '新标题'
})

// DELETE请求
const response = await del('/blogs/1/')

// 自定义请求
const response = await request({
  url: '/blogs/',
  method: 'GET',
  data: {},
  showLoading: true,
  loadingText: '加载中...'
})
```

#### 文件上传

```javascript
const { uploadFile } = require('../../utils/request')

// 选择图片
wx.chooseImage({
  count: 1,
  success: async (res) => {
    const filePath = res.tempFilePaths[0]
    
    // 上传图片
    const response = await uploadFile(
      '/upload/image/',
      filePath,
      'image',
      { type: 'avatar' }
    )
  }
})
```

### 2. 响应处理 (response.js)

提供统一的响应数据处理工具，符合API响应规范。

#### 基础用法

```javascript
const { isSuccess, getData, getErrorMessage } = require('../../utils/response')

// 检查响应是否成功
const response = await get('/blogs/')
if (isSuccess(response)) {
  const data = getData(response)
  console.log(data)
} else {
  const errorMsg = getErrorMessage(response)
  wx.showToast({ title: errorMsg, icon: 'none' })
}
```

#### 分页数据处理

```javascript
const { getPaginationData } = require('../../utils/response')

const response = await get('/blogs/', { page: 1 })
const { items, total, page, pageSize, totalPages } = getPaginationData(response)

this.setData({
  blogs: items,
  total: total,
  currentPage: page
})
```

#### 字段错误处理

```javascript
const { getFieldErrors } = require('../../utils/response')

const response = await post('/users/register/', userData)
if (!isSuccess(response)) {
  const errors = getFieldErrors(response)
  // errors = { username: ['用户名已存在'], email: ['邮箱格式不正确'] }
}
```

### 3. 认证管理 (auth.js)

提供完整的用户认证功能，包括微信登录、账号绑定、token管理等。

#### 微信登录

```javascript
const { wechatLogin } = require('../../utils/auth')

// 执行微信登录
const result = await wechatLogin()
if (result.success) {
  wx.showToast({ title: '登录成功', icon: 'success' })
  // 跳转到首页
  wx.switchTab({ url: '/pages/index/index' })
} else {
  wx.showToast({ title: result.message, icon: 'none' })
}
```

#### 账号绑定

```javascript
const { bindAccount } = require('../../utils/auth')

// 绑定已有账号
const result = await bindAccount(username, password)
if (result.success) {
  wx.showToast({ title: '绑定成功', icon: 'success' })
} else {
  wx.showToast({ title: result.message, icon: 'none' })
}
```

#### 登录状态检查

```javascript
const { isLoggedIn, requireAuth } = require('../../utils/auth')

// 检查是否已登录
if (isLoggedIn()) {
  console.log('用户已登录')
}

// 要求登录（未登录则跳转登录页）
if (requireAuth('/pages/blog/detail?id=1')) {
  // 已登录，继续执行
  this.loadBlogDetail()
}
```

#### 获取当前用户

```javascript
const { getCurrentUser } = require('../../utils/auth')

const user = getCurrentUser()
if (user) {
  console.log('当前用户:', user.username)
}
```

#### 退出登录

```javascript
const { logout } = require('../../utils/auth')

// 退出登录
logout()
```

### 4. 格式化工具 (format.js)

提供丰富的数据格式化功能。

#### 日期时间格式化

```javascript
const { formatDate, formatRelativeTime } = require('../../utils/format')

// 格式化日期
formatDate('2024-01-06T10:00:00Z')  // '2024-01-06 10:00:00'
formatDate('2024-01-06T10:00:00Z', 'YYYY-MM-DD')  // '2024-01-06'

// 相对时间
formatRelativeTime('2024-01-06T10:00:00Z')  // '2小时前'
```

#### 数字格式化

```javascript
const { formatNumber, formatLargeNumber } = require('../../utils/format')

// 千分位格式化
formatNumber(1234567)  // '1,234,567'

// 大数字格式化
formatLargeNumber(12345)  // '1.2万'
formatLargeNumber(123456789)  // '1.2亿'
```

#### 文本处理

```javascript
const { truncateText, stripHtml } = require('../../utils/format')

// 截断文本
truncateText('这是一段很长的文本', 10)  // '这是一段很长的文...'

// 移除HTML标签
stripHtml('<p>这是<strong>HTML</strong>内容</p>')  // '这是HTML内容'
```

#### 验证功能

```javascript
const { isValidPhone, isValidEmail } = require('../../utils/format')

// 验证手机号
isValidPhone('13800138000')  // true

// 验证邮箱
isValidEmail('user@example.com')  // true
```

## 完整示例

### 博客列表页面

```javascript
// pages/blog/list/list.js
const { get } = require('../../../utils/request')
const { isSuccess, getPaginationData, getErrorMessage } = require('../../../utils/response')
const { formatRelativeTime } = require('../../../utils/format')

Page({
  data: {
    blogs: [],
    page: 1,
    pageSize: 20,
    total: 0,
    loading: false,
    hasMore: true
  },

  onLoad() {
    this.loadBlogs()
  },

  async loadBlogs() {
    if (this.data.loading || !this.data.hasMore) return
    
    this.setData({ loading: true })

    try {
      const response = await get('/blogs/', {
        page: this.data.page,
        page_size: this.data.pageSize
      })

      if (isSuccess(response)) {
        const { items, total } = getPaginationData(response)
        
        // 格式化时间
        const formattedBlogs = items.map(blog => ({
          ...blog,
          created_at_text: formatRelativeTime(blog.created_at)
        }))
        
        const newBlogs = this.data.page === 1 
          ? formattedBlogs 
          : [...this.data.blogs, ...formattedBlogs]
        
        this.setData({
          blogs: newBlogs,
          total: total,
          hasMore: newBlogs.length < total
        })
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
    } finally {
      this.setData({ loading: false })
    }
  },

  onReachBottom() {
    if (this.data.hasMore) {
      this.setData({ page: this.data.page + 1 })
      this.loadBlogs()
    }
  },

  onPullDownRefresh() {
    this.setData({
      page: 1,
      blogs: [],
      hasMore: true
    })
    this.loadBlogs().then(() => {
      wx.stopPullDownRefresh()
    })
  }
})
```

### 登录页面

```javascript
// pages/auth/login/login.js
const { wechatLogin, bindAccount } = require('../../../utils/auth')

Page({
  data: {
    showBindForm: false,
    username: '',
    password: ''
  },

  // 微信一键登录
  async handleWechatLogin() {
    wx.showLoading({ title: '登录中...', mask: true })
    
    const result = await wechatLogin()
    
    wx.hideLoading()
    
    if (result.success) {
      if (result.data.is_new_user) {
        // 新用户，显示绑定表单
        this.setData({ showBindForm: true })
        wx.showToast({
          title: '请绑定已有账号',
          icon: 'none'
        })
      } else {
        // 老用户，直接登录成功
        wx.showToast({ title: '登录成功', icon: 'success' })
        wx.switchTab({ url: '/pages/index/index' })
      }
    } else {
      wx.showToast({
        title: result.message,
        icon: 'none'
      })
    }
  },

  // 绑定账号
  async handleBindAccount() {
    if (!this.data.username || !this.data.password) {
      wx.showToast({
        title: '请输入用户名和密码',
        icon: 'none'
      })
      return
    }
    
    wx.showLoading({ title: '绑定中...', mask: true })
    
    const result = await bindAccount(this.data.username, this.data.password)
    
    wx.hideLoading()
    
    if (result.success) {
      wx.showToast({ title: '绑定成功', icon: 'success' })
      wx.switchTab({ url: '/pages/index/index' })
    } else {
      wx.showToast({
        title: result.message,
        icon: 'none'
      })
    }
  }
})
```

## 注意事项

1. **循环依赖**: `request.js` 依赖 `auth.js`，`auth.js` 依赖 `request.js`，已通过延迟加载解决
2. **Token管理**: Token自动存储在全局数据和本地存储中，请求时自动添加到请求头
3. **错误处理**: 所有请求都会自动处理常见错误（401、403、404、500等）
4. **加载提示**: 可通过 `showLoading` 参数控制是否显示加载提示
5. **响应格式**: 所有API响应必须符合统一的响应格式规范

## 更新日志

- **v1.0.0** (2026-01-19): 初始版本，实现基础工具函数
