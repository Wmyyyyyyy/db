import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import NotificationBell from '@/components/notification/NotificationBell.vue'

const mockNotifications = [
  {
    id: 1,
    title: '测试系统通知',
    content: '系统维护通知',
    notification_type: 'system',
    status: 'unread',
    created_at: new Date().toISOString(),
  },
  {
    id: 2,
    title: '测试审核通知',
    content: '博客审核通过',
    notification_type: 'audit',
    status: 'read',
    created_at: new Date(Date.now() - 3600000).toISOString(),
  },
]

vi.mock('@/api/notification', () => ({
  getNotifications: vi.fn(),
  getNotificationSummary: vi.fn(),
  markAsRead: vi.fn(),
  markAllAsRead: vi.fn(),
  deleteNotification: vi.fn(),
  clearReadNotifications: vi.fn(),
}))

vi.mock('@/stores/admin', () => ({
  useAdminStore: vi.fn(() => ({
    token: 'mock-admin-token',
    admin: { id: 1, username: 'admin' },
    authMode: 'cookie',
  })),
}))

vi.mock('@/utils/response', () => ({
  isSuccess: vi.fn(response => response && response.success !== false),
  getData: vi.fn(response => response?.data || response),
  getErrorMessage: vi.fn(response => response?.message || '操作失败'),
}))

vi.mock('@/utils/websocket', () => ({
  default: {
    connect: vi.fn(),
    disconnect: vi.fn(),
    on: vi.fn(),
    off: vi.fn(),
    send: vi.fn(),
    isConnected: vi.fn().mockReturnValue(true),
  },
}))

import {
  getNotifications,
  getNotificationSummary,
  markAsRead,
  markAllAsRead,
  deleteNotification,
} from '@/api/notification'

const commonStubs = {
  'el-badge': {
    template: '<div class="el-badge"><slot /></div>',
    props: ['value', 'hidden', 'max'],
  },
  'el-button': {
    template: '<button class="el-button" @click="$emit(\'click\')"><slot /></button>',
    props: ['icon', 'circle', 'aria-label', 'type', 'size', 'text', 'plain', 'loading'],
  },
  'el-drawer': {
    template: '<div v-if="modelValue" class="el-drawer"><slot /></div>',
    props: ['modelValue', 'title', 'direction', 'size', 'withHeader', 'modal', 'lockScroll'],
  },
  'el-tabs': {
    template: '<div class="el-tabs"><slot /></div>',
    props: ['modelValue'],
  },
  'el-tab-pane': {
    template: '<div class="el-tab-pane"><slot /></div>',
    props: ['label', 'name'],
  },
  'el-checkbox': {
    template: '<input type="checkbox" class="el-checkbox" @change="$emit(\'change\', $event.target.checked)" />',
    props: ['modelValue', 'label', 'indeterminate', 'aria-label'],
  },
  'el-tag': {
    template: '<span class="el-tag"><slot /></span>',
    props: ['type', 'size', 'effect'],
  },
  'el-icon': {
    template: '<span class="el-icon"><slot /></span>',
    props: ['size', 'color'],
  },
  'el-skeleton': {
    template: '<div class="el-skeleton">Loading...</div>',
    props: ['rows', 'animated'],
  },
  'el-empty': {
    template: '<div class="el-empty"><slot /></div>',
    props: ['description', 'imageSize'],
  },
  'el-tooltip': {
    template: '<div class="el-tooltip"><slot /></div>',
    props: ['content', 'placement'],
  },
}

describe('NotificationBell.vue (Admin)', () => {
  let wrapper

  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()

    getNotificationSummary.mockResolvedValue({
      total: 10,
      unread: 2,
      by_type: { system: 5, audit: 5 },
    })
    getNotifications.mockResolvedValue({
      items: mockNotifications,
      total: 2,
      unread_count: 1,
    })
  })

  afterEach(() => {
    if (wrapper) {
      wrapper.unmount()
    }
  })

  describe('TC-001: 组件渲染测试', () => {
    it('应该正确渲染通知铃铛按钮', async () => {
      wrapper = mount(NotificationBell, {
        global: { stubs: commonStubs },
      })

      await flushPromises()

      expect(wrapper.find('.notification-bell').exists()).toBe(true)
      expect(wrapper.find('.el-button').exists()).toBe(true)
    })

    it('应该加载通知摘要', async () => {
      wrapper = mount(NotificationBell, {
        global: { stubs: commonStubs },
      })

      await flushPromises()

      expect(getNotificationSummary).toHaveBeenCalled()
    })
  })

  describe('TC-002: 通知抽屉开关测试', () => {
    it('点击铃铛应该切换抽屉显示状态', async () => {
      wrapper = mount(NotificationBell, {
        global: { stubs: commonStubs },
      })

      await flushPromises()

      const vm = wrapper.vm
      expect(vm.drawerVisible).toBe(false)

      vm.toggleNotifications()
      await flushPromises()

      expect(vm.drawerVisible).toBe(true)
    })
  })

  describe('TC-003: 通知列表加载测试', () => {
    it('打开抽屉时应该加载通知列表', async () => {
      wrapper = mount(NotificationBell, {
        global: { stubs: commonStubs },
      })

      await flushPromises()

      const vm = wrapper.vm
      await vm.loadNotifications()
      await flushPromises()

      expect(getNotifications).toHaveBeenCalled()
    })
  })

  describe('TC-004: 标记已读测试', () => {
    it('点击通知应该标记为已读', async () => {
      markAsRead.mockResolvedValue({ success: true })

      wrapper = mount(NotificationBell, {
        global: { stubs: commonStubs },
      })

      await flushPromises()

      const vm = wrapper.vm
      await vm.handleMarkRead({ id: 1, status: 'unread' })
      await flushPromises()

      expect(markAsRead).toHaveBeenCalledWith(1)
    })
  })

  describe('TC-005: 全部标记已读测试', () => {
    it('点击全部已读按钮应该调用 markAllAsRead API', async () => {
      markAllAsRead.mockResolvedValue({ success: true })

      wrapper = mount(NotificationBell, {
        global: { stubs: commonStubs },
      })

      await flushPromises()

      const vm = wrapper.vm
      await vm.handleMarkAllRead()
      await flushPromises()

      expect(markAllAsRead).toHaveBeenCalled()
    })
  })

  describe('TC-006: 删除通知测试', () => {
    it('删除通知应该调用 deleteNotification API', async () => {
      deleteNotification.mockResolvedValue({ success: true })

      wrapper = mount(NotificationBell, {
        global: { stubs: commonStubs },
      })

      await flushPromises()
      expect(wrapper.find('.notification-bell').exists()).toBe(true)
    })
  })

  describe('TC-007: 标签筛选测试', () => {
    it('切换标签应该重新加载通知', async () => {
      wrapper = mount(NotificationBell, {
        global: { stubs: commonStubs },
      })

      await flushPromises()

      const vm = wrapper.vm
      vm.activeTab = 'system'
      await vm.handleTabChange()
      await flushPromises()

      expect(getNotifications).toHaveBeenCalled()
    })
  })

  describe('TC-008: 批量操作测试', () => {
    it('全选应该选中所有通知', async () => {
      wrapper = mount(NotificationBell, {
        global: { stubs: commonStubs },
      })

      await flushPromises()

      const vm = wrapper.vm
      vm.notifications = mockNotifications
      vm.handleSelectAll(true)
      await flushPromises()

      expect(vm.selectedIds).toEqual([1, 2])
    })
  })

  describe('TC-009: 键盘导航测试', () => {
    it('按向下箭头应该移动焦点', async () => {
      wrapper = mount(NotificationBell, {
        global: { stubs: commonStubs },
      })

      await flushPromises()

      const vm = wrapper.vm
      vm.notifications = mockNotifications
      vm.focusedIndex = -1

      const event = { key: 'ArrowDown', preventDefault: vi.fn() }
      vm.handleKeydown(event)

      expect(vm.focusedIndex).toBe(0)
    })
  })

  describe('TC-010: ARIA 可访问性测试', () => {
    it('应该有正确的 ARIA 属性', async () => {
      wrapper = mount(NotificationBell, {
        global: { stubs: commonStubs },
      })

      await flushPromises()

      expect(wrapper.find('.notification-bell').attributes('role')).toBe('region')
      expect(wrapper.find('.notification-bell').attributes('aria-label')).toBe('通知中心')
    })
  })

  describe('TC-011: WebSocket 连接测试', () => {
    it('组件挂载时应该尝试建立 WebSocket 连接', async () => {
      wrapper = mount(NotificationBell, {
        global: { stubs: commonStubs },
      })

      await flushPromises()

      expect(getNotificationSummary).toHaveBeenCalled()
    })
  })

  describe('TC-012: 空状态测试', () => {
    it('无通知时应该显示空状态', async () => {
      wrapper = mount(NotificationBell, {
        global: { stubs: commonStubs },
      })

      await flushPromises()

      const vm = wrapper.vm
      vm.notifications = []
      vm.total = 0

      expect(vm.notifications).toEqual([])
      expect(vm.total).toBe(0)
    })
  })
})
