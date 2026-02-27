import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useAppStore } from '@/stores/app'

describe('app.js - 应用状态管理', () => {
  let pinia

  beforeEach(() => {
    pinia = createPinia()
    setActivePinia(pinia)
  })

  afterEach(() => {
    pinia = null
  })

  describe('initial state', () => {
    it('应该初始化为默认状态', () => {
      const store = useAppStore()

      expect(store.loading).toBe(false)
      expect(store.sidebarCollapsed).toBe(false)
    })
  })

  describe('setLoading', () => {
    it('应该设置 loading 状态', () => {
      const store = useAppStore()

      store.setLoading(true)
      expect(store.loading).toBe(true)

      store.setLoading(false)
      expect(store.loading).toBe(false)
    })
  })

  describe('toggleSidebar', () => {
    it('应该切换侧边栏状态', () => {
      const store = useAppStore()

      expect(store.sidebarCollapsed).toBe(false)

      store.toggleSidebar()
      expect(store.sidebarCollapsed).toBe(true)

      store.toggleSidebar()
      expect(store.sidebarCollapsed).toBe(false)
    })
  })
})
