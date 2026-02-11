/**
 * 用户信息同步管理器
 * 用于三端数据同步
 */

import request from './request'
import { useAuthStore } from '@/stores/auth'

class UserSyncManager {
  constructor() {
    this.syncInterval = null
    this.localVersion = 0
    this.syncIntervalTime = 5 * 60 * 1000 // 5分钟
    this.isSync = false
  }

  /**
   * 初始化同步管理器
   */
  init() {
    // 从localStorage读取版本号
    const user = JSON.parse(localStorage.getItem('user') || '{}')
    if (user.updated_at) {
      this.localVersion = new Date(user.updated_at).getTime() / 1000
    }
  }

  /**
   * 启动自动同步
   */
  startAutoSync() {
    if (this.syncInterval) {
      return // 已经启动
    }

    console.log('[UserSync] 启动自动同步')

    // 立即执行一次同步
    this.checkAndSync()

    // 定时同步
    this.syncInterval = setInterval(() => {
      this.checkAndSync()
    }, this.syncIntervalTime)

    // 监听页面可见性变化
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        // 页面变为可见时同步
        this.checkAndSync()
      }
    })
  }

  /**
   * 停止自动同步
   */
  stopAutoSync() {
    if (this.syncInterval) {
      console.log('[UserSync] 停止自动同步')
      clearInterval(this.syncInterval)
      this.syncInterval = null
    }
  }

  /**
   * 检查并同步用户信息
   */
  async checkAndSync() {
    if (this.isSyncing) {
      return // 正在同步中，跳过
    }

    const authStore = useAuthStore()
    if (!authStore.isAuthenticated) {
      return // 未登录，跳过
    }

    this.isSyncing = true

    try {
      const response = await request.post('/users/sync/', {
        version: this.localVersion,
      })

      if (response.code === 200) {
        const { message, data } = response

        if (message === 'sync_required') {
          // 需要同步
          console.log('[UserSync] 检测到用户信息更新，开始同步')
          this.updateLocalUser(data.user)
          this.localVersion = data.version
        } else {
          // 无需同步
          console.log('[UserSync] 用户信息已是最新')
        }
      }
    } catch (error) {
      // 请求被中止时不输出错误日志（如页面跳转时）
      if (!error.message?.includes('ERR_ABORTED')) {
        console.error('[UserSync] 同步失败:', error)
      }

      // 如果是401错误，说明token失效，已在request.js中处理
      // 这里不需要再次调用logout
      if (error.response?.status === 401) {
        console.log('[UserSync] Token失效，停止同步')
        this.stopAutoSync()
      }
    } finally {
      this.isSyncing = false
    }
  }

  /**
   * 更新本地用户信息
   */
  updateLocalUser(userData) {
    // 更新localStorage
    localStorage.setItem('user', JSON.stringify(userData))

    // 更新Pinia store
    const authStore = useAuthStore()
    authStore.setUser(userData)

    // 触发全局事件
    window.dispatchEvent(
      new CustomEvent('user-updated', {
        detail: userData,
      }),
    )

    console.log('[UserSync] 用户信息已更新')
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
      const response = await request.get('/users/sessions/')
      if (response.code === 200) {
        return response.data.sessions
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
      const response = await request.post(`/users/sessions/${sessionId}/revoke/`)
      return response.code === 200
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
      const response = await request.post('/users/sessions/revoke-all/')
      return response.code === 200
    } catch (error) {
      console.error('[UserSync] 撤销所有会话失败:', error)
      return false
    }
  }
}

// 创建单例
export const userSyncManager = new UserSyncManager()

// 导出类供测试使用
export { UserSyncManager }
