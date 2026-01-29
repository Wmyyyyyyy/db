/**
 * 微信小程序 WebSocket 客户端封装
 * 
 * 提供统一的 WebSocket 连接管理、消息处理和自动重连功能
 */

class WebSocketClient {
  constructor() {
    this.socketTask = null
    this.reconnectAttempts = 0
    this.maxReconnectAttempts = 5
    this.reconnectDelay = 3000
    this.handlers = new Map()
    this.isConnecting = false
    this.isManualClose = false
    this.token = null
    this.heartbeatTimer = null
    this.heartbeatInterval = 30000 // 30秒心跳
    
    // 开发环境检测：禁用WebSocket以避免阻塞
    this.isDevelopment = this.checkDevelopmentEnvironment()
    this.isEnabled = !this.isDevelopment // 开发环境禁用
    
    if (this.isDevelopment) {
      console.log('🔧 开发环境检测到，WebSocket功能已禁用（避免连接超时阻塞）')
      console.log('💡 生产环境将自动启用WebSocket实时通知')
    }
  }
  
  /**
   * 检测是否为开发环境
   * @returns {boolean}
   */
  checkDevelopmentEnvironment() {
    try {
      const accountInfo = wx.getAccountInfoSync()
      const envVersion = accountInfo.miniProgram.envVersion
      // 开发版或体验版视为开发环境
      const isDev = envVersion === 'develop' || envVersion === 'trial'
      console.log(`📱 小程序环境: ${envVersion} (${isDev ? '开发' : '生产'})`)
      return isDev
    } catch (e) {
      // 无法获取环境信息，默认为开发环境（安全策略）
      console.warn('⚠️ 无法获取环境信息，默认为开发环境')
      return true
    }
  }

  /**
   * 连接 WebSocket
   * @param {string} token - JWT token
   * @param {string} endpoint - WebSocket 端点 (默认: notifications)
   */
  connect(token, endpoint = 'notifications') {
    // 开发环境跳过连接，避免超时阻塞
    if (!this.isEnabled) {
      console.log('⏭️ 开发环境已跳过WebSocket连接')
      return
    }
    
    if (this.isConnecting || (this.socketTask && this.socketTask.readyState === 1)) {
      console.log('WebSocket 已连接或正在连接中')
      return
    }

    this.isConnecting = true
    this.isManualClose = false
    this.token = token

    // 从配置中心获取 WebSocket URL
    const app = getApp()
    const wsBaseUrl = app && app.globalData && app.globalData.wsBaseUrl
      ? app.globalData.wsBaseUrl
      : 'ws://localhost:8000'
    const wsUrl = `${wsBaseUrl}/ws/${endpoint}/?token=${token}`

    console.log('正在连接 WebSocket:', wsUrl)

    try {
      this.socketTask = wx.connectSocket({
        url: wsUrl,
        success: () => {
          console.log('WebSocket 连接请求已发送')
        },
        fail: (error) => {
          console.error('WebSocket 连接请求失败:', error)
          this.isConnecting = false
          this.reconnect()
        }
      })

      // 监听连接打开
      this.socketTask.onOpen(() => {
        console.log('✅ WebSocket 连接成功')
        this.isConnecting = false
        this.reconnectAttempts = 0
        this.startHeartbeat()

        // 触发连接成功事件
        this.trigger('connection.success', {})
      })

      // 监听消息接收
      this.socketTask.onMessage((res) => {
        try {
          const message = JSON.parse(res.data)
          this.handleMessage(message)
        } catch (error) {
          console.error('解析 WebSocket 消息失败:', error)
        }
      })

      // 监听错误
      this.socketTask.onError((error) => {
        console.error('❌ WebSocket 错误:', error)
        this.isConnecting = false
      })

      // 监听连接关闭
      this.socketTask.onClose((res) => {
        console.log('WebSocket 连接关闭:', res.code, res.reason)
        this.isConnecting = false
        this.stopHeartbeat()

        // 如果不是手动关闭，尝试重连
        if (!this.isManualClose) {
          this.reconnect()
        }
      })
    } catch (error) {
      console.error('创建 WebSocket 连接失败:', error)
      this.isConnecting = false
      this.reconnect()
    }
  }

  /**
   * 自动重连（指数退避策略）
   */
  reconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('❌ 达到最大重连次数，停止重连')
      wx.showToast({
        title: '实时通知连接失败',
        icon: 'none',
        duration: 2000
      })
      return
    }

    this.reconnectAttempts++

    // 指数退避：每次重连延迟翻倍，最大30秒
    const delay = Math.min(
      this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1),
      30000
    )

    console.log(`⏳ ${delay / 1000}秒后尝试第 ${this.reconnectAttempts} 次重连...`)

    setTimeout(() => {
      if (this.token && !this.isManualClose) {
        this.connect(this.token)
      }
    }, delay)
  }

  /**
   * 启动心跳
   */
  startHeartbeat() {
    this.stopHeartbeat()

    this.heartbeatTimer = setInterval(() => {
      if (this.socketTask) {
        this.send({
          type: 'ping',
          data: { timestamp: Date.now() }
        })
      }
    }, this.heartbeatInterval)
  }

  /**
   * 停止心跳
   */
  stopHeartbeat() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer)
      this.heartbeatTimer = null
    }
  }

  /**
   * 处理接收到的消息
   * @param {Object} message - 消息对象 { type, data }
   */
  handleMessage(message) {
    const { type, data } = message

    console.log('📨 收到 WebSocket 消息:', type, data)

    // 触发对应的处理器
    this.trigger(type, data)
  }

  /**
   * 触发事件处理器
   * @param {string} type - 事件类型
   * @param {*} data - 事件数据
   */
  trigger(type, data) {
    const handler = this.handlers.get(type)
    if (handler) {
      try {
        handler(data)
      } catch (error) {
        console.error(`处理 ${type} 事件失败:`, error)
      }
    }
  }

  /**
   * 注册事件处理器
   * @param {string} type - 事件类型
   * @param {Function} handler - 处理函数
   */
  on(type, handler) {
    this.handlers.set(type, handler)
  }

  /**
   * 移除事件处理器
   * @param {string} type - 事件类型
   */
  off(type) {
    this.handlers.delete(type)
  }

  /**
   * 发送消息
   * @param {Object} message - 消息对象 { type, data }
   */
  send(message) {
    if (this.socketTask) {
      try {
        this.socketTask.send({
          data: JSON.stringify(message),
          success: () => {
            console.log('✅ 消息发送成功')
          },
          fail: (error) => {
            console.error('❌ 消息发送失败:', error)
          }
        })
      } catch (error) {
        console.error('发送 WebSocket 消息失败:', error)
      }
    } else {
      console.warn('WebSocket 未连接，无法发送消息')
    }
  }

  /**
   * 手动断开连接
   */
  disconnect() {
    console.log('手动断开 WebSocket 连接')
    this.isManualClose = true
    this.stopHeartbeat()

    if (this.socketTask) {
      this.socketTask.close({
        success: () => {
          console.log('WebSocket 已关闭')
        }
      })
      this.socketTask = null
    }

    this.handlers.clear()
    this.reconnectAttempts = 0
  }

  /**
   * 获取连接状态
   * @returns {boolean}
   */
  isConnected() {
    // 开发环境始终返回false
    if (!this.isEnabled) {
      return false
    }
    return this.socketTask && this.socketTask.readyState === 1
  }
}

// 导出单例
module.exports = new WebSocketClient()
