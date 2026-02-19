/**
 * 用户信息同步管理器
 * 用于三端数据同步
 */

import request from './request'

let authStore = null

function getAuthStore() {
  if (!authStore) {
    try {
      const pinia = window.__PINIA__
      if (pinia && pinia.state && pinia.state.value && pinia.state.value.auth) {
        authStore = pinia.state.value.auth
      }
    } catch (error) {
      console.warn('[UserSync] 获取 authStore 失败:', error)
    }
  }
  return authStore
}

function resetAuthStore() {
  authStore = null
}

class UserSyncManager {
  constructor() {
    this.syncInterval = null
    this.localVersion = 0
    this.syncIntervalTime = 5 * 60 * 1000
    this.isSyncing = false
  }

  init() {
    const user = JSON.parse(localStorage.getItem('user') || '{}')
    if (user.updated_at) {
      this.localVersion = new Date(user.updated_at).getTime() / 1000
    }
  }

  startAutoSync() {
    if (this.syncInterval) {
      return
    }

    console.log('[UserSync] 启动自动同步')

    this.checkAndSync()

    this.syncInterval = setInterval(() => {
      this.checkAndSync()
    }, this.syncIntervalTime)

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        this.checkAndSync()
      }
    })
  }

  stopAutoSync() {
    if (this.syncInterval) {
      console.log('[UserSync] 停止自动同步')
      clearInterval(this.syncInterval)
      this.syncInterval = null
    }
  }

  async checkAndSync() {
    if (this.isSyncing) {
      return
    }

    const currentAuthStore = getAuthStore()
    if (!currentAuthStore || !currentAuthStore.token) {
      return
    }

    this.isSyncing = true

    try {
      console.log('[UserSync] 开始同步用户信息，版本:', this.localVersion)
      const response = await request.post('/users/sync/', {
        version: this.localVersion,
      })

      if (response.code === 200) {
        const { message, data } = response

        if (message === 'sync_required') {
          console.log('[UserSync] 检测到用户信息更新，开始同步')
          this.updateLocalUser(data.user)
          this.localVersion = data.version
        } else {
          console.log('[UserSync] 用户信息已是最新')
        }
      }
    } catch (error) {
      if (error.name === 'CanceledError' || error.code === 'ERR_CANCELED' || error.message?.includes('ERR_ABORTED')) {
        return
      }
      
      console.error('[UserSync] 同步失败:', error)

      if (error.response?.status === 401) {
        console.log('[UserSync] Token失效，停止同步')
        this.stopAutoSync()
      }
    } finally {
      this.isSyncing = false
    }
  }

  updateLocalUser(userData) {
    localStorage.setItem('user', JSON.stringify(userData))

    const currentAuthStore = getAuthStore()
    if (currentAuthStore) {
      currentAuthStore.user = userData
    }

    window.dispatchEvent(
      new CustomEvent('user-updated', {
        detail: userData,
      }),
    )

    console.log('[UserSync] 用户信息已更新')
  }

  async manualSync() {
    console.log('[UserSync] 手动触发同步')
    await this.checkAndSync()
  }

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

  async revokeSession(sessionId) {
    try {
      const response = await request.post(`/users/sessions/${sessionId}/revoke/`)
      return response.code === 200
    } catch (error) {
      console.error('[UserSync] 撤销会话失败:', error)
      return false
    }
  }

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

export const userSyncManager = new UserSyncManager()

export { UserSyncManager, resetAuthStore }
