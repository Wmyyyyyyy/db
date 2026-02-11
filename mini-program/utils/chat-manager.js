/**
 * 聊天管理器
 * 
 * 基于WebSocket实现实时聊天功能
 * 管理聊天连接、消息发送接收、未读消息等
 */

const socketClient = require('./websocket')
const Chat = require('../models/chat')

class ChatManager {
  constructor() {
    this.currentRoomId = null
    this.messageHandlers = new Map()
    this.unreadCount = 0
    this.isInitialized = false
  }

  /**
   * 初始化聊天管理器
   * @param {string} token - JWT token
   */
  init(token) {
    if (this.isInitialized) {
      console.log('[ChatManager] 已初始化')
      return
    }

    console.log('[ChatManager] 初始化聊天管理器')

    // 连接WebSocket（使用chat端点）
    socketClient.connect(token, 'chat')

    // 注册消息处理器
    this.registerHandlers()

    // 加载未读消息数
    this.loadUnreadCount()

    this.isInitialized = true
  }

  /**
   * 注册WebSocket消息处理器
   */
  registerHandlers() {
    // 连接成功
    socketClient.on('connection.success', () => {
      console.log('[ChatManager] WebSocket连接成功')
      this.loadUnreadCount()
    })

    // 收到聊天消息
    socketClient.on('chat.message', (data) => {
      console.log('[ChatManager] 收到聊天消息:', data)
      this.handleChatMessage(data)
    })

    // 消息已读通知
    socketClient.on('chat.read', (data) => {
      console.log('[ChatManager] 消息已读:', data)
      this.handleReadNotification(data)
    })

    // 用户在线状态
    socketClient.on('user.online', (data) => {
      console.log('[ChatManager] 用户上线:', data)
      this.handleUserOnline(data)
    })

    socketClient.on('user.offline', (data) => {
      console.log('[ChatManager] 用户下线:', data)
      this.handleUserOffline(data)
    })
  }

  /**
   * 处理聊天消息
   * @param {Object} data - 消息数据
   */
  handleChatMessage(data) {
    const { room_id, message } = data

    // 更新未读消息数
    if (room_id !== this.currentRoomId) {
      this.unreadCount++
      this.updateUnreadBadge()
    }

    // 触发消息处理器
    const handler = this.messageHandlers.get(room_id)
    if (handler) {
      handler(message)
    }

    // 触发全局消息处理器
    const globalHandler = this.messageHandlers.get('*')
    if (globalHandler) {
      globalHandler(message)
    }
  }

  /**
   * 处理已读通知
   * @param {Object} data - 已读数据
   */
  handleReadNotification(data) {
    const { room_id } = data

    // 触发已读处理器
    const handler = this.messageHandlers.get(`read:${room_id}`)
    if (handler) {
      handler(data)
    }
  }

  /**
   * 处理用户上线
   * @param {Object} data - 用户数据
   */
  handleUserOnline(data) {
    const handler = this.messageHandlers.get('user.online')
    if (handler) {
      handler(data)
    }
  }

  /**
   * 处理用户下线
   * @param {Object} data - 用户数据
   */
  handleUserOffline(data) {
    const handler = this.messageHandlers.get('user.offline')
    if (handler) {
      handler(data)
    }
  }

  /**
   * 进入聊天室
   * @param {string} roomId - 聊天室ID
   */
  enterRoom(roomId) {
    console.log('[ChatManager] 进入聊天室:', roomId)
    this.currentRoomId = roomId

    // 发送进入聊天室消息
    socketClient.send({
      type: 'chat.enter',
      data: { room_id: roomId }
    })

    // 标记消息已读
    this.markRoomAsRead(roomId)
  }

  /**
   * 离开聊天室
   * @param {string} roomId - 聊天室ID
   */
  leaveRoom(roomId) {
    console.log('[ChatManager] 离开聊天室:', roomId)

    if (this.currentRoomId === roomId) {
      this.currentRoomId = null
    }

    // 发送离开聊天室消息
    socketClient.send({
      type: 'chat.leave',
      data: { room_id: roomId }
    })
  }

  /**
   * 发送消息
   * @param {string} roomId - 聊天室ID
   * @param {string} content - 消息内容
   * @param {string} type - 消息类型 (text/image/video)
   * @returns {boolean}
   */
  sendMessage(roomId, content, type = 'text') {
    if (!socketClient.isConnected()) {
      wx.showToast({
        title: '连接已断开，请稍后重试',
        icon: 'none'
      })
      return false
    }

    const message = {
      type: 'chat.message',
      data: {
        room_id: roomId,
        content: content,
        message_type: type,
        timestamp: Date.now()
      }
    }

    socketClient.send(message)
    return true
  }

  /**
   * 注册消息处理器
   * @param {string} roomId - 聊天室ID，使用'*'表示全局处理器
   * @param {Function} handler - 处理函数
   */
  onMessage(roomId, handler) {
    this.messageHandlers.set(roomId, handler)
  }

  /**
   * 移除消息处理器
   * @param {string} roomId - 聊天室ID
   */
  offMessage(roomId) {
    this.messageHandlers.delete(roomId)
  }

  /**
   * 标记聊天室消息已读
   * @param {string} roomId - 聊天室ID
   */
  async markRoomAsRead(roomId) {
    try {
      const response = await Chat.markAsRead(roomId)
      if (response.code === 200) {
        // 更新未读消息数
        this.loadUnreadCount()

        // 发送已读通知
        socketClient.send({
          type: 'chat.read',
          data: { room_id: roomId }
        })
      }
    } catch (error) {
      console.error('[ChatManager] 标记已读失败:', error)
    }
  }

  /**
   * 加载未读消息数
   */
  async loadUnreadCount() {
    try {
      const response = await Chat.getUnreadCount()
      if (response.code === 200 && response.data) {
        this.unreadCount = response.data.count || 0
        this.updateUnreadBadge()
      }
    } catch (error) {
      console.error('[ChatManager] 加载未读消息数失败:', error)
    }
  }

  /**
   * 更新未读消息角标
   */
  updateUnreadBadge() {
    if (this.unreadCount > 0) {
      wx.setTabBarBadge({
        index: 2, // 消息Tab的索引
        text: this.unreadCount > 99 ? '99+' : String(this.unreadCount)
      })
    } else {
      wx.removeTabBarBadge({
        index: 2
      })
    }
  }

  /**
   * 获取未读消息数
   * @returns {number}
   */
  getUnreadCount() {
    return this.unreadCount
  }

  /**
   * 断开连接
   */
  disconnect() {
    console.log('[ChatManager] 断开聊天连接')
    this.currentRoomId = null
    this.messageHandlers.clear()
    this.isInitialized = false
    socketClient.disconnect()
  }
}

// 导出单例
module.exports = new ChatManager()
