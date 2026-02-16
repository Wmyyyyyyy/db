# 第2周功能增强 - 快速参考指南

## 📋 快速导航

- [图片裁剪](#图片裁剪)
- [实时聊天](#实时聊天)
- [常见问题](#常见问题)

---

## 图片裁剪

### 头像裁剪

**使用方法**:
```javascript
// 1. 选择图片
wx.chooseImage({
  count: 1,
  sizeType: ['compressed'],
  sourceType: ['album', 'camera'],
  success: (res) => {
    const imageSrc = res.tempFilePaths[0]
    
    // 2. 跳转到裁剪页面
    wx.navigateTo({
      url: `/pages/user/edit-avatar/edit-avatar?imageSrc=${encodeURIComponent(imageSrc)}`
    })
  }
})
```

**配置参数**:
- 尺寸: 300x300（圆形）
- 输出质量: 3倍
- 格式: JPEG/PNG

### 封面裁剪

**使用方法**:
```javascript
// 1. 选择图片
wx.chooseImage({
  count: 1,
  success: (res) => {
    const imageSrc = res.tempFilePaths[0]
    
    // 2. 跳转到裁剪页面
    wx.navigateTo({
      url: `/pages/user/edit-cover/edit-cover?imageSrc=${encodeURIComponent(imageSrc)}`
    })
  }
})

// 3. 接收裁剪结果
setCoverImage(imagePath) {
  this.setData({ coverImage: imagePath })
}
```

**配置参数**:
- 尺寸: 600x400（3:2比例）
- 输出质量: 2倍
- 格式: JPEG/PNG

---

## 实时聊天

### 初始化

**在app.js中**:
```javascript
const chatManager = require('./utils/chat-manager')

App({
  onLaunch() {
    // 用户登录后初始化
    const token = this.globalData.token
    if (token) {
      chatManager.init(token)
    }
  }
})
```

### 打开聊天

**从用户主页**:
```javascript
const Chat = require('../../models/chat')

async openChat(userId) {
  // 创建聊天室
  const response = await Chat.createChatRoom(userId)
  
  if (response.code === 200) {
    const { room_id, other_user } = response.data
    
    wx.navigateTo({
      url: `/pages/chat/room/room?roomId=${room_id}&toUser=${encodeURIComponent(JSON.stringify(other_user))}`
    })
  }
}
```

### 发送消息

**在聊天室页面**:
```javascript
const chatManager = require('../../../utils/chat-manager')

// 发送文字消息
chatManager.sendMessage(roomId, '你好', 'text')

// 发送图片消息
chatManager.sendMessage(roomId, imageUrl, 'image')
```

### 接收消息

**注册消息处理器**:
```javascript
// 进入聊天室
chatManager.enterRoom(roomId)

// 注册消息处理器
chatManager.onMessage(roomId, (message) => {
  console.log('收到消息:', message)
  // 更新UI
})

// 离开聊天室
chatManager.leaveRoom(roomId)
chatManager.offMessage(roomId)
```

### 未读消息

**获取未读数**:
```javascript
const unreadCount = chatManager.getUnreadCount()
```

**标记已读**:
```javascript
await Chat.markAsRead(roomId)
```

---

## 常见问题

### Q1: image-cropper组件在哪里下载？

**A**: 从GitHub下载
```bash
git clone https://github.com/1977474741/image-cropper.git
cp -r image-cropper/image-cropper mini-program/components/third-party/
```

### Q2: WebSocket连接失败？

**A**: 检查以下几点：
1. 后端WebSocket服务是否启动
2. token是否有效
3. 网络连接是否正常
4. 开发环境已自动禁用（避免阻塞）

### Q3: 裁剪后的图片模糊？

**A**: 调整export_scale参数：
- 头像: `export_scale="{{3}}"`
- 封面: `export_scale="{{2}}"`

### Q4: 消息发送失败？

**A**: 检查：
1. WebSocket是否连接
2. 聊天室ID是否正确
3. 消息内容是否为空

### Q5: 未读消息不更新？

**A**: 确保：
1. chatManager已初始化
2. 已调用markAsRead()
3. 已调用loadUnreadCount()

---

## 📁 文件位置

### 图片裁剪
```
mini-program/
├── components/third-party/image-cropper/  # 裁剪组件
├── pages/user/edit-avatar/                # 头像裁剪页
├── pages/user/edit-cover/                 # 封面裁剪页
└── docs/IMAGE_CROPPER_INTEGRATION.md      # 集成指南
```

### 实时聊天
```
mini-program/
├── models/chat.js                         # 聊天Model
├── utils/chat-manager.js                  # 聊天管理器
├── utils/websocket.js                     # WebSocket客户端
├── pages/chat/room/                       # 聊天室页面
└── pages/chat/list/                       # 聊天列表页面
```

---

## 🔗 相关文档

- [IMAGE_CROPPER_INTEGRATION.md](mini-program/docs/IMAGE_CROPPER_INTEGRATION.md) - 完整集成指南
- [WEEK2_COMPLETION_SUMMARY.md](WEEK2_COMPLETION_SUMMARY.md) - 完成总结
- [MINI_PROGRAM_ENHANCEMENT_PLAN.md](MINI_PROGRAM_ENHANCEMENT_PLAN.md) - 改造方案

---

**更新日期**: 2026-02-05  
**版本**: 1.0.0
