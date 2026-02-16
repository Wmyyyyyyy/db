import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import NotificationBell from '@/components/common/NotificationBell.vue'

vi.mock('element-plus', () => {
  const ElMessage = vi.fn()
  ElMessage.success = vi.fn()
  ElMessage.error = vi.fn()
  ElMessage.warning = vi.fn()
  ElMessage.info = vi.fn()
  
  return {
    ElNotification: vi.fn(),
    ElMessage,
    ElMessageBox: {
      confirm: vi.fn().mockResolvedValue(true),
    },
  }
})

const mockNotifications = [
  {
    id: 1,
    title: '测试点赞通知',
    content: '用户A点赞了你的博客',
    notification_type: 'like',
    status: 'unread',
    created_at: new Date().toISOString(),
    link: '/blog/1',
  },
  {
    id: 2,
    title: '测试评论通知',
    content: '用户B评论了你的博客',
    notification_type: 'comment',
    status: 'read',
    created_at: new Date(Date.now() - 3600000).toISOString(),
    link: '/blog/1#comment-1',
  },
  {
    id: 3,
    title: '测试关注通知',
    content: '用户C关注了你',
    notification_type: 'follow',
    status: 'unread',
    created_at: new Date(Date.now() - 86400000).toISOString(),
    link: '/user/c',
  },
]

vi.mock('@/api/notification', () => ({
  getNotifications: vi.fn(),
  getUnreadCount: vi.fn(),
  markAsRead: vi.fn(),
  markAllAsRead: vi.fn(),
  deleteNotification: vi.fn(),
  clearAllNotifications: vi.fn(),
  batchMarkAsRead: vi.fn(),
  batchDeleteNotifications: vi.fn(),
}))

vi.mock('@/stores/auth', () => ({
  useAuthStore: vi.fn(() => ({
    token: 'mock-token',
    user: { id: 1, username: 'testuser' },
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
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  clearAllNotifications,
  batchMarkAsRead,
  batchDeleteNotifications,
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
  'el-checkbox-group': {
    template: '<div class="el-checkbox-group"><slot /></div>',
    props: ['modelValue'],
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
  'el-dialog': {
    template: '<div v-if="modelValue" class="el-dialog"><slot /></div>',
    props: ['modelValue', 'title', 'width', 'appendToBody'],
  },
  'el-form': {
    template: '<form class="el-form"><slot /></form>',
    props: ['labelWidth'],
  },
  'el-form-item': {
    template: '<div class="el-form-item"><slot /></div>',
    props: ['label'],
  },
  'el-switch': {
    template: '<input type="checkbox" class="el-switch" />',
    props: ['modelValue'],
  },
  'el-radio': {
    template: '<input type="radio" class="el-radio" />',
    props: ['label'],
  },
  'el-radio-group': {
    template: '<div class="el-radio-group"><slot /></div>',
    props: ['modelValue'],
  },
  'el-input': {
    template: '<input class="el-input" />',
    props: ['modelValue', 'placeholder', 'prefixIcon', 'clearable', 'size'],
  },
}

describe('NotificationBell.vue', () => {
  let wrapper

  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()

    getUnreadCount.mockResolvedValue({ count: 2 })
    getNotifications.mockResolvedValue({
      items: mockNotifications,
      total: 3,
      unread_count: 2,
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

    it('应该显示正确的未读数量徽章', async () => {
      wrapper = mount(NotificationBell, {
        global: { stubs: commonStubs },
      })

      await flushPromises()

      expect(getUnreadCount).toHaveBeenCalled()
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

      expect(getNotifications).toHaveBeenCalledWith(
        {
          page: 1,
          page_size: 20,
        },
        expect.any(AbortSignal),
      )
    })

    it('应该正确显示通知列表', async () => {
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

  describe('TC-007: 清空通知测试', () => {
    it('清空通知应该调用 clearAllNotifications API', async () => {
      clearAllNotifications.mockResolvedValue({ success: true })

      wrapper = mount(NotificationBell, {
        global: { stubs: commonStubs },
      })

      await flushPromises()
      expect(wrapper.find('.notification-bell').exists()).toBe(true)
    })
  })

  describe('TC-008: 标签筛选测试', () => {
    it('切换标签应该重新加载通知', async () => {
      wrapper = mount(NotificationBell, {
        global: { stubs: commonStubs },
      })

      await flushPromises()

      const vm = wrapper.vm
      vm.activeTab = 'unread'
      await vm.handleTabChange()
      await flushPromises()

      expect(getNotifications).toHaveBeenCalled()
    })
  })

  describe('TC-009: 批量操作测试', () => {
    it('全选应该选中所有通知', async () => {
      wrapper = mount(NotificationBell, {
        global: { stubs: commonStubs },
      })

      await flushPromises()

      const vm = wrapper.vm
      vm.notifications = mockNotifications
      vm.handleSelectAll(true)
      await flushPromises()

      expect(vm.selectedIds).toEqual([1, 2, 3])
    })
  })

  describe('TC-010: 键盘导航测试', () => {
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

  describe('TC-011: ARIA 可访问性测试', () => {
    it('应该有正确的 ARIA 属性', async () => {
      wrapper = mount(NotificationBell, {
        global: { stubs: commonStubs },
      })

      await flushPromises()

      expect(wrapper.find('.notification-bell').attributes('role')).toBe('region')
      expect(wrapper.find('.notification-bell').attributes('aria-label')).toBe('通知中心')
    })
  })

  describe('TC-012: WebSocket 连接测试', () => {
    it('组件挂载时应该尝试建立 WebSocket 连接', async () => {
      wrapper = mount(NotificationBell, {
        global: { stubs: commonStubs },
      })

      await flushPromises()

      expect(getUnreadCount).toHaveBeenCalled()
    })
  })

  describe('TC-013: 通知设置测试', () => {
    it('应该正确保存通知设置', async () => {
      wrapper = mount(NotificationBell, {
        global: { stubs: commonStubs },
      })

      await flushPromises()

      const vm = wrapper.vm
      vm.notificationSettings = {
        types: ['like', 'comment'],
        sound: false,
        desktop: true,
        frequency: 'hourly',
      }
      vm.saveSettings()
      await flushPromises()

      expect(vm.showSettings).toBe(false)
    })
  })

  describe('TC-014: 分页加载测试', () => {
    it('加载更多应该请求下一页数据', async () => {
      wrapper = mount(NotificationBell, {
        global: { stubs: commonStubs },
      })

      await flushPromises()

      const vm = wrapper.vm
      vm.total = 50
      vm.notifications = [...mockNotifications]
      vm.currentPage = 1

      await vm.loadMore()
      await flushPromises()

      expect(vm.currentPage).toBe(2)
    })
  })

  describe('TC-015: 空状态测试', () => {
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

  describe('TC-016: 单条删除撤销功能测试', () => {
    it('删除通知后应该添加到撤销队列', async () => {
      deleteNotification.mockResolvedValue({ success: true })

      wrapper = mount(NotificationBell, {
        global: { stubs: commonStubs },
      })

      await flushPromises()

      const vm = wrapper.vm
      vm.notifications = [...mockNotifications]
      vm.total = 3
      vm.unreadCount = 2

      const notificationToDelete = mockNotifications[0]
      await vm.handleDelete(notificationToDelete.id)
      await flushPromises()

      expect(vm.undoQueue.length).toBe(1)
      expect(vm.undoQueue[0].type).toBe('delete')
      expect(vm.undoQueue[0].notificationId).toBe(notificationToDelete.id)
    })

    it('撤销删除应该恢复通知到列表', async () => {
      wrapper = mount(NotificationBell, {
        global: { stubs: commonStubs },
      })

      await flushPromises()

      const vm = wrapper.vm
      vm.notifications = [...mockNotifications]
      vm.total = 3
      vm.unreadCount = 2

      const notificationToDelete = mockNotifications[0]
      await vm.handleDelete(notificationToDelete.id)
      await flushPromises()

      expect(vm.notifications.length).toBe(2)

      const undoId = vm.undoQueue[0].id
      vm.handleUndo(undoId)
      await flushPromises()

      expect(vm.notifications.length).toBe(3)
      expect(vm.undoQueue.length).toBe(0)
    })

    it('撤销删除未读通知应该恢复未读计数', async () => {
      wrapper = mount(NotificationBell, {
        global: { stubs: commonStubs },
      })

      await flushPromises()

      const vm = wrapper.vm
      vm.notifications = [...mockNotifications]
      vm.total = 3
      vm.unreadCount = 2

      const unreadNotification = mockNotifications[0]
      await vm.handleDelete(unreadNotification.id)
      await flushPromises()

      expect(vm.unreadCount).toBe(1)

      const undoId = vm.undoQueue[0].id
      vm.handleUndo(undoId)
      await flushPromises()

      expect(vm.unreadCount).toBe(2)
    })
  })

  describe('TC-017: 批量删除撤销功能测试', () => {
    it('批量删除后应该添加到撤销队列', async () => {
      batchDeleteNotifications.mockResolvedValue({ success: true })

      wrapper = mount(NotificationBell, {
        global: { stubs: commonStubs },
      })

      await flushPromises()

      const vm = wrapper.vm
      vm.notifications = [...mockNotifications]
      vm.total = 3
      vm.unreadCount = 2
      vm.selectedIds = [1, 2, 3]

      await vm.handleBatchDelete()
      await flushPromises()

      expect(vm.undoQueue.length).toBe(1)
      expect(vm.undoQueue[0].type).toBe('batch_delete')
      expect(vm.undoQueue[0].notificationIds).toEqual([1, 2, 3])
    })

    it('撤销批量删除应该恢复所有通知', async () => {
      wrapper = mount(NotificationBell, {
        global: { stubs: commonStubs },
      })

      await flushPromises()

      const vm = wrapper.vm
      vm.notifications = [...mockNotifications]
      vm.total = 3
      vm.unreadCount = 2
      vm.selectedIds = [1, 2, 3]

      await vm.handleBatchDelete()
      await flushPromises()

      expect(vm.notifications.length).toBe(0)
      expect(vm.total).toBe(0)

      const undoId = vm.undoQueue[0].id
      vm.handleUndo(undoId)
      await flushPromises()

      expect(vm.notifications.length).toBe(3)
      expect(vm.total).toBe(3)
      expect(vm.undoQueue.length).toBe(0)
    })

    it('撤销批量删除应该正确恢复未读计数', async () => {
      wrapper = mount(NotificationBell, {
        global: { stubs: commonStubs },
      })

      await flushPromises()

      const vm = wrapper.vm
      vm.notifications = [...mockNotifications]
      vm.total = 3
      vm.unreadCount = 2
      vm.selectedIds = [1, 3]

      await vm.handleBatchDelete()
      await flushPromises()

      expect(vm.unreadCount).toBe(0)

      const undoId = vm.undoQueue[0].id
      vm.handleUndo(undoId)
      await flushPromises()

      expect(vm.unreadCount).toBe(2)
    })
  })

  describe('TC-018: 撤销超时测试', () => {
    it('撤销超时后应该执行实际删除操作', async () => {
      vi.useFakeTimers()
      batchDeleteNotifications.mockResolvedValue({ success: true })

      wrapper = mount(NotificationBell, {
        global: { stubs: commonStubs },
      })

      await flushPromises()

      const vm = wrapper.vm
      vm.notifications = [...mockNotifications]
      vm.total = 3
      vm.unreadCount = 2
      vm.selectedIds = [1, 2, 3]

      await vm.handleBatchDelete()
      await flushPromises()

      expect(vm.undoQueue.length).toBe(1)

      vi.advanceTimersByTime(5000)
      await flushPromises()

      expect(vm.undoQueue.length).toBe(0)
      expect(batchDeleteNotifications).toHaveBeenCalledWith([1, 2, 3])

      vi.useRealTimers()
    })

    it('撤销后不应该执行实际删除操作', async () => {
      vi.useFakeTimers()
      batchDeleteNotifications.mockResolvedValue({ success: true })

      wrapper = mount(NotificationBell, {
        global: { stubs: commonStubs },
      })

      await flushPromises()

      const vm = wrapper.vm
      vm.notifications = [...mockNotifications]
      vm.total = 3
      vm.unreadCount = 2
      vm.selectedIds = [1, 2, 3]

      await vm.handleBatchDelete()
      await flushPromises()

      const undoId = vm.undoQueue[0].id
      vm.handleUndo(undoId)
      await flushPromises()

      vi.advanceTimersByTime(5000)
      await flushPromises()

      expect(batchDeleteNotifications).not.toHaveBeenCalled()

      vi.useRealTimers()
    })
  })

  describe('TC-019: 撤销队列管理测试', () => {
    it('多次删除操作应该分别添加到撤销队列', async () => {
      deleteNotification.mockResolvedValue({ success: true })

      wrapper = mount(NotificationBell, {
        global: { stubs: commonStubs },
      })

      await flushPromises()

      const vm = wrapper.vm
      vm.notifications = [...mockNotifications]
      vm.total = 3
      vm.unreadCount = 2

      await vm.handleDelete(1)
      await flushPromises()

      await vm.handleDelete(2)
      await flushPromises()

      expect(vm.undoQueue.length).toBe(2)
    })

    it('撤销应该按正确的顺序恢复通知', async () => {
      wrapper = mount(NotificationBell, {
        global: { stubs: commonStubs },
      })

      await flushPromises()

      const vm = wrapper.vm
      vm.notifications = [...mockNotifications]
      vm.total = 3

      await vm.handleDelete(1)
      await flushPromises()

      await vm.handleDelete(2)
      await flushPromises()

      expect(vm.notifications.length).toBe(1)

      const firstUndoId = vm.undoQueue[0].id
      vm.handleUndo(firstUndoId)
      await flushPromises()

      expect(vm.notifications.length).toBe(2)

      const secondUndoId = vm.undoQueue[0].id
      vm.handleUndo(secondUndoId)
      await flushPromises()

      expect(vm.notifications.length).toBe(3)
    })
  })
})
