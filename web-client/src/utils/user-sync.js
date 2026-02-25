/**
 * User info sync manager
 * Keeps profile data aligned across clients.
 */

import { useAuthStore } from '@/stores/auth'
import request from './request'

let authStore = null

function getAuthStore() {
  if (authStore) {
    return authStore
  }

  try {
    const pinia = window.__PINIA__
    if (!pinia) {
      return null
    }

    authStore = useAuthStore(pinia)
    return authStore
  } catch (error) {
    console.warn('[UserSync] Failed to get auth store:', error)
    return null
  }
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
      const response = await request.post('/users/sync/', {
        version: this.localVersion,
      })

      if (response.code === 200) {
        const { message, data } = response

        if (message === 'sync_required') {
          this.updateLocalUser(data.user)
          this.localVersion = data.version
        }
      }
    } catch (error) {
      if (
        error.name === 'CanceledError'
        || error.code === 'ERR_CANCELED'
        || error.message?.includes('ERR_ABORTED')
      ) {
        return
      }

      console.error('[UserSync] Sync failed:', error)

      if (error.response?.status === 401) {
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
      if (typeof currentAuthStore.setUser === 'function') {
        currentAuthStore.setUser(userData)
      } else {
        currentAuthStore.user = userData
      }
    }

    window.dispatchEvent(
      new CustomEvent('user-updated', {
        detail: userData,
      }),
    )
  }

  async manualSync() {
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
      console.error('[UserSync] Failed to fetch sessions:', error)
      return []
    }
  }

  async revokeSession(sessionId) {
    try {
      const response = await request.post(`/users/sessions/${sessionId}/revoke/`)
      return response.code === 200
    } catch (error) {
      console.error('[UserSync] Failed to revoke session:', error)
      return false
    }
  }

  async revokeAllSessions() {
    try {
      const response = await request.post('/users/sessions/revoke-all/')
      return response.code === 200
    } catch (error) {
      console.error('[UserSync] Failed to revoke all sessions:', error)
      return false
    }
  }
}

export const userSyncManager = new UserSyncManager()

export { UserSyncManager, resetAuthStore }
