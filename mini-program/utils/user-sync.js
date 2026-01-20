/**
 * 小程序用户信息同步管理器
 */

class UserSyncManager {
  constructor() {
    this.syncTimer = null
    this.localVersion = 0
    this.syncIntervalTime = 10 * 60 * 1000 // 10分钟
    this.isSyncing = false
  }

  /**
   * 初始化同步管理器
   */
  init() {
    // 从storage读取版本号
    try {
      const userInfo = wx.getStorageSync('userInfo')
      if (userInfo && userInfo.updated_at) {
        this.localVersion = new Date(userInfo.updated_at).getTime() / 1000
      }
    } catch (error) {
      console.error('[UserSync] 初始化失败:', error)
    }
  }

  /**
   * 启动自动同步
   */
  startAutoSync() {
    if (this.syncTimer) {
      return // 已经启动
    }

    console.log('[UserSync] 启动自动同步')
    
    // 立即执行一次同步
    this.checkAndSync()
    
    // 定时同步
    this.syncTimer = setInterval(() => {
      this.checkAndSync()
    }, this.syncIntervalTime)

    // 监听小程序显示事件
    wx.onAppShow(() => {
      console.log('[UserSync] 小程序进入前台，触发同步')
      this.checkAndSync()
    })
  }

  /**
   * 停止自动同步
   */
  stopAutoSync() {
    if (this.syncTimer) {
      console.log('[UserSync] 停止自动同步')
      clearInterval(this.syncTimer)
      this.syncTimer = null
    }
  }

  /**
   * 检查并同步用户信息
   */
  async checkAndSync() {
    if (this.isSyncing) {
      return // 正在同步中，跳过
    }

    const token = wx.getStorageSync('token')
    if (!token) {
      return // 未登录，跳过
    }

    this.isSyncing = true

    try {
      // 安全获取app实例
      const app = getApp()
      if (!app || !app.globalData || !app.globalData.apiBaseUrl) {
        console.warn('[UserSync] App未初始化，跳过同步')
        return
      }

      const response = await wx.request({
        url: `${app.globalData.apiBaseUrl}/users/sync/`,
        method: 'POST',
        data: {
          version: this.localVersion
        },
        header: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      })

      const data = response.data

      if (data && data.code === 200) {
        if (data.message === 'sync_required') {
          // 需要同步
          console.log('[UserSync] 检测到用户信息更新，开始同步')
          this.updateLocalUser(data.data.user)
          this.localVersion = data.data.version
        } else {
          // 无需同步
          console.log('[UserSync] 用户信息已是最新')
        }
      }
    } catch (error) {
      console.error('[UserSync] 同步失败:', error)
      
      // 如果是401错误，说明token失效
      if (error.statusCode === 401) {
        console.log('[UserSync] Token失效，停止同步')
        this.stopAutoSync()
        // 清除登录信息
        wx.removeStorageSync('token')
        wx.removeStorageSync('userInfo')
      }
    } finally {
      this.isSyncing = false
    }
  }

  /**
   * 更新本地用户信息
   */
  updateLocalUser(userData) {
    try {
      // 更新storage
      wx.setStorageSync('userInfo', userData)
      
      // 更新全局数据
      const app = getApp()
      if (app && app.globalData) {
        app.globalData.userInfo = userData
      }
      
      // 触发全局事件（通过EventChannel或自定义事件系统）
      if (app && app.emitEvent) {
        app.emitEvent('user-updated', userData)
      }
      
      console.log('[UserSync] 用户信息已更新')
    } catch (error) {
      console.error('[UserSync] 更新本地用户信息失败:', error)
    }
  }

  /**
   * 手动触发同步
   */
  async manualSync() {
    console.log('[UserSync] 手动触发同步')
    await this.checkAndSync()
  }

  /**
   * 获取用户会话列表
   */
  async getSessions() {
    try {
      const app = getApp()
      const token = wx.getStorageSync('token')
      
      const response = await wx.request({
        url: `${app.globalData.apiBaseUrl}/users/sessions/`,
        method: 'GET',
        header: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (response.data.code === 200) {
        return response.data.data.sessions
      }
      return []
    } catch (error) {
      console.error('[UserSync] 获取会话列表失败:', error)
      return []
    }
  }

  /**
   * 撤销指定会话
   */
  async revokeSession(sessionId) {
    try {
      const app = getApp()
      const token = wx.getStorageSync('token')
      
      const response = await wx.request({
        url: `${app.globalData.apiBaseUrl}/users/sessions/${sessionId}/revoke/`,
        method: 'POST',
        header: {
          'Authorization': `Bearer ${token}`
        }
      })

      return response.data.code === 200
    } catch (error) {
      console.error('[UserSync] 撤销会话失败:', error)
      return false
    }
  }

  /**
   * 撤销所有其他会话
   */
  async revokeAllSessions() {
    try {
      const app = getApp()
      const token = wx.getStorageSync('token')
      
      const response = await wx.request({
        url: `${app.globalData.apiBaseUrl}/users/sessions/revoke-all/`,
        method: 'POST',
        header: {
          'Authorization': `Bearer ${token}`
        }
      })

      return response.data.code === 200
    } catch (error) {
      console.error('[UserSync] 撤销所有会话失败:', error)
      return false
    }
  }
}

// 创建单例
const userSyncManager = new UserSyncManager()

module.exports = {
  userSyncManager
}
