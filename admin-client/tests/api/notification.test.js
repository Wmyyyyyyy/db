import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  getNotifications,
  getUnreadCount,
  getNotificationSummary,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  clearReadNotifications,
  clearAllNotifications,
} from '@/api/notification'

vi.mock('@/utils/request', () => ({
  default: vi.fn(),
}))

import request from '@/utils/request'

describe('Notification API (Admin)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('TC-API-001: getNotifications', () => {
    it('应该正确调用通知列表 API', async () => {
      const mockResponse = {
        items: [
          { id: 1, title: '通知1' },
          { id: 2, title: '通知2' },
        ],
        total: 2,
        unread_count: 1,
      }
      request.mockResolvedValue(mockResponse)

      const params = { page: 1, page_size: 20 }
      const result = await getNotifications(params)

      expect(request).toHaveBeenCalledWith({
        url: '/notifications/',
        method: 'get',
        params,
      })
      expect(result).toEqual(mockResponse)
    })

    it('应该支持状态筛选参数', async () => {
      request.mockResolvedValue({ items: [], total: 0 })

      await getNotifications({ page: 1, page_size: 20, status: 'unread' })

      expect(request).toHaveBeenCalledWith({
        url: '/notifications/',
        method: 'get',
        params: { page: 1, page_size: 20, status: 'unread' },
      })
    })
  })

  describe('TC-API-002: getUnreadCount', () => {
    it('应该正确调用获取未读数量 API', async () => {
      const mockResponse = { count: 5 }
      request.mockResolvedValue(mockResponse)

      const result = await getUnreadCount()

      expect(request).toHaveBeenCalledWith({
        url: '/notifications/unread-count/',
        method: 'get',
      })
      expect(result).toEqual(mockResponse)
    })
  })

  describe('TC-API-003: getNotificationSummary', () => {
    it('应该正确调用获取通知摘要 API', async () => {
      const mockResponse = {
        total: 100,
        unread: 10,
        by_type: {
          system: 50,
          audit: 30,
        },
      }
      request.mockResolvedValue(mockResponse)

      const result = await getNotificationSummary()

      expect(request).toHaveBeenCalledWith({
        url: '/notifications/summary/',
        method: 'get',
      })
      expect(result).toEqual(mockResponse)
    })
  })

  describe('TC-API-004: markAsRead', () => {
    it('应该正确调用标记已读 API', async () => {
      const mockResponse = { success: true }
      request.mockResolvedValue(mockResponse)

      const result = await markAsRead(123)

      expect(request).toHaveBeenCalledWith({
        url: '/notifications/123/mark-as-read/',
        method: 'post',
      })
      expect(result).toEqual(mockResponse)
    })
  })

  describe('TC-API-005: markAllAsRead', () => {
    it('应该正确调用全部标记已读 API', async () => {
      const mockResponse = { success: true, count: 10 }
      request.mockResolvedValue(mockResponse)

      const result = await markAllAsRead()

      expect(request).toHaveBeenCalledWith({
        url: '/notifications/mark-all-as-read/',
        method: 'post',
      })
      expect(result).toEqual(mockResponse)
    })
  })

  describe('TC-API-006: deleteNotification', () => {
    it('应该正确调用删除通知 API', async () => {
      const mockResponse = { success: true }
      request.mockResolvedValue(mockResponse)

      const result = await deleteNotification(123)

      expect(request).toHaveBeenCalledWith({
        url: '/notifications/123/',
        method: 'delete',
      })
      expect(result).toEqual(mockResponse)
    })
  })

  describe('TC-API-007: clearReadNotifications', () => {
    it('应该正确调用清空已读通知 API', async () => {
      const mockResponse = { success: true, count: 5 }
      request.mockResolvedValue(mockResponse)

      const result = await clearReadNotifications()

      expect(request).toHaveBeenCalledWith({
        url: '/notifications/clear-read/',
        method: 'delete',
      })
      expect(result).toEqual(mockResponse)
    })
  })

  describe('TC-API-008: clearAllNotifications', () => {
    it('应该正确调用清空所有通知 API', async () => {
      const mockResponse = { success: true, count: 20 }
      request.mockResolvedValue(mockResponse)

      const result = await clearAllNotifications()

      expect(request).toHaveBeenCalledWith({
        url: '/notifications/clear-all/',
        method: 'delete',
      })
      expect(result).toEqual(mockResponse)
    })
  })

  describe('TC-API-009: 错误处理测试', () => {
    it('应该正确处理网络错误', async () => {
      const networkError = new Error('Network Error')
      request.mockRejectedValue(networkError)

      await expect(getNotifications()).rejects.toThrow('Network Error')
    })

    it('应该正确处理 401 未授权错误', async () => {
      const authError = new Error('Unauthorized')
      authError.response = { status: 401 }
      request.mockRejectedValue(authError)

      await expect(getUnreadCount()).rejects.toThrow('Unauthorized')
    })
  })

  describe('TC-API-010: 并发请求测试', () => {
    it('应该正确处理并发标记已读请求', async () => {
      request.mockResolvedValue({ success: true })

      const ids = [1, 2, 3, 4, 5]
      const promises = ids.map(id => markAsRead(id))

      const results = await Promise.all(promises)

      expect(request).toHaveBeenCalledTimes(5)
      results.forEach(result => {
        expect(result).toEqual({ success: true })
      })
    })
  })
})
