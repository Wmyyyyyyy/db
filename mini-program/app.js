// app.js
import config from './config/index'
const { updateTabBarBadge } = require('./utils/notification')
const { isLoggedIn } = require('./utils/auth')
const { userSyncManager } = require('./utils/user-sync')
const websocket = require('./utils/websocket')
const { setupGlobalErrorHandler } = require('./utils/error-boundary')
const { smartPreloader } = require('./utils/smart-preloader')
const { initAutoUpdate } = require('./utils/update-manager')

App({
  globalData: {
    userInfo: null,
    token: null,
    apiBaseUrl: config.apiBaseUrl,
    imageBaseUrl: config.imageBaseUrl,
    wsBaseUrl: config.wsBaseUrl,       // WebSocket 基础URL
    env: config.env,                    // 当前环境标识
    isInitialized: false
  },

  onLaunch() {
    // 小程序启动时执行
    try {
      console.log('小程序启动')

      // 设置全局错误处理器（最优先）
      setupGlobalErrorHandler()

      // 初始化自动更新检测
      initAutoUpdate()

      // 标记应用已初始化
      this.globalData.isInitialized = true

      // 挂载测试工具到全局（仅开发环境）
      this.mountTestRunner()

      // 安全地初始化用户数据
      this.initializeUserData()

      // 初始化智能预加载
      this.initializeSmartPreloader()

      // 如果已登录，延迟启动用户服务
      if (isLoggedIn()) {
        this.initializeUserServices()
        this.initializeWebSocket()
      }
    } catch (error) {
      console.error('应用初始化失败:', error)
      // 降级处理，确保基本功能可用
      this.fallbackInitialization()
    }
  },

  /**
   * 初始化智能预加载
   */
  initializeSmartPreloader() {
    try {
      console.log('初始化智能预加载系统')
      
      // 预加载核心资源
      this.preloadCoreResources()
      
      // 启动预加载监控
      setInterval(() => {
        const stats = smartPreloader.getStats()
        console.log('预加载统计:', stats)
      }, 30000) // 每30秒输出一次统计
      
    } catch (error) {
      console.error('智能预加载初始化失败:', error)
    }
  },

  /**
   * 预加载核心资源
   */
  preloadCoreResources() {
    // 预加载高频访问的分包
    const corePackages = ['blog', 'qa']
    
    corePackages.forEach(pkg => {
      smartPreloader.addToPreloadQueue({
        type: 'page',
        resource: `subpages/${pkg}/`,
        priority: 8,
        condition: ['network:all']
      })
    })
    
    // 预加载常用图标（使用正确的路径）
    const commonIcons = [
      '/assets/icons/home.png',
      '/assets/icons/discover.png',
      '/assets/icons/notification.png',
      '/assets/icons/user.png'
    ]
    
    commonIcons.forEach(icon => {
      smartPreloader.addToPreloadQueue({
        type: 'image',
        resource: icon,
        priority: 6,
        condition: ['network:all']
      })
    })
    
    // 处理预加载队列
    setTimeout(() => {
      smartPreloader.processPreloadQueue()
    }, 2000) // 延迟2秒执行，等待应用完全启动
  },

  onShow() {
    // 小程序显示时执行
    console.log('小程序进入前台')

    // 如果已登录，更新未读通知数
    if (isLoggedIn()) {
      this.updateNotificationBadge()

      // 重新连接 WebSocket
      const token = wx.getStorageSync('token')
      if (token && !websocket.isConnected()) {
        console.log('重新连接 WebSocket')
        websocket.connect(token, 'notifications')
      }
    }
  },

  onHide() {
    // 小程序隐藏时执行
    console.log('小程序进入后台')

    // 断开 WebSocket 连接以节省资源
    if (websocket.isConnected()) {
      console.log('断开 WebSocket 连接')
      websocket.disconnect()
    }
  },

  onError(error) {
    console.error('小程序全局错误:', error)

    // 如果是 webapi_getwxaasyncsecinfo 错误，尝试重新初始化
    if (error.includes && error.includes('webapi_getwxaasyncsecinfo')) {
      console.log('检测到安全信息获取失败，尝试重新初始化...')
      this.retryInitialization()
    }
  },

  /**
   * 挂载测试工具到全局
   */
  mountTestRunner() {
    try {
      // 动态引入测试工具（避免启动时的引入问题）
      const testRunnerModule = require('./utils/test-runner')
      
      // 将测试工具挂载到全局对象
      this.testRunner = testRunnerModule
      
      // 同时挂载到 wx 对象，方便在控制台使用
      if (typeof wx !== 'undefined') {
        wx.testRunner = testRunnerModule
      }

      console.log('✅ 测试工具已挂载到全局')
      console.log('💡 使用方法:')
      console.log('   testRunner.runAll()      - 运行所有测试')
      console.log('   testRunner.viewReport()  - 查看测试报告')
      console.log('   testRunner.help()        - 显示帮助信息')
    } catch (error) {
      console.error('测试工具挂载失败:', error)
      console.error('错误详情:', error.message)
    }
  },

  /**
   * 安全地初始化用户数据
   */
  initializeUserData() {
    try {
      const token = wx.getStorageSync('token')
      const userInfo = wx.getStorageSync('userInfo')

      if (token) {
        this.globalData.token = token
        console.log('已加载token到globalData')
      }

      if (userInfo) {
        this.globalData.userInfo = userInfo
        console.log('已加载用户信息到globalData')
      }
    } catch (error) {
      console.error('用户数据初始化失败:', error)
    }
  },

  /**
   * 初始化用户服务
   */
  initializeUserServices() {
    // 延迟执行，确保app完全初始化
    setTimeout(() => {
      try {
        // 初始化并启动用户同步
        userSyncManager.init()
        userSyncManager.startAutoSync()

        // 更新未读通知数
        this.updateNotificationBadge()
      } catch (error) {
        console.error('用户服务初始化失败:', error)
      }
    }, 1000)
  },

  /**
   * 初始化 WebSocket 连接
   */
  initializeWebSocket() {
    try {
      const token = wx.getStorageSync('token')
      if (token) {
        console.log('初始化 WebSocket 连接')
        websocket.connect(token, 'notifications')

        // 监听通知消息
        websocket.on('notification.new', (data) => {
          console.log('收到新通知:', data)

          // 更新未读通知数
          this.updateNotificationBadge()

          // 显示通知提示
          if (data.title) {
            wx.showToast({
              title: data.title,
              icon: 'none',
              duration: 2000
            })
          }
        })

        // 监听未读数更新
        websocket.on('notification.count', (data) => {
          console.log('未读通知数更新:', data.unread_count)

          // 更新 TabBar 徽标
          if (data.unread_count > 0) {
            wx.setTabBarBadge({
              index: 3, // 通知页面的索引
              text: data.unread_count > 99 ? '99+' : String(data.unread_count)
            })
          } else {
            wx.removeTabBarBadge({
              index: 3
            })
          }
        })
      }
    } catch (error) {
      console.error('WebSocket 初始化失败:', error)
    }
  },

  /**
   * 降级初始化
   */
  fallbackInitialization() {
    // 基础功能初始化，确保小程序可以正常使用
    this.globalData.isInitialized = true
    console.log('使用降级模式初始化完成')
  },

  /**
   * 重试初始化
   */
  retryInitialization() {
    // 延迟重试初始化
    setTimeout(() => {
      console.log('重新初始化应用...')
      try {
        this.initializeUserData()
        if (isLoggedIn()) {
          this.initializeUserServices()
          this.initializeWebSocket()
        }
      } catch (error) {
        console.error('重试初始化失败:', error)
        this.fallbackInitialization()
      }
    }, 2000)
  },

  /**
   * 更新未读通知数
   */
  updateNotificationBadge() {
    try {
      updateTabBarBadge().catch(err => {
        console.error('更新未读通知数失败:', err)
      })
    } catch (error) {
      console.error('更新通知徽章失败:', error)
    }
  }
})
