import { describe, it, expect } from 'vitest'
import {
  isSuccess,
  getData,
  getPaginatedData,
  getErrorMessage,
  isCreated,
  getCreatedId,
} from './response'

describe('Response Utils', () => {
  describe('isSuccess', () => {
    it('should return true for successful response', () => {
      const response = { code: 200, message: 'success', data: {} }
      expect(isSuccess(response)).toBe(true)
    })

    it('should return false for error response', () => {
      const response = { code: 400, message: 'error', data: null }
      expect(isSuccess(response)).toBe(false)
    })

    it('should return false for null response', () => {
      expect(isSuccess(null)).toBe(false)
    })
  })

  describe('getData', () => {
    it('should return data from successful response', () => {
      const response = {
        code: 200,
        message: 'success',
        data: { id: 1, name: 'test' },
      }
      expect(getData(response)).toEqual({ id: 1, name: 'test' })
    })

    it('should return null for error response', () => {
      const response = { code: 400, message: 'error', data: null }
      expect(getData(response)).toBeNull()
    })
  })

  describe('getPaginatedData', () => {
    it('should return paginated data from successful response', () => {
      const response = {
        code: 200,
        message: 'success',
        data: {
          items: [{ id: 1 }, { id: 2 }],
          total: 10,
          page: 1,
          page_size: 20,
          total_pages: 1,
        },
      }
      const result = getPaginatedData(response)
      expect(result.items).toHaveLength(2)
      expect(result.total).toBe(10)
      expect(result.page).toBe(1)
      expect(result.pageSize).toBe(20)
      expect(result.totalPages).toBe(1)
    })

    it('should return empty data for error response', () => {
      const response = { code: 400, message: 'error', data: null }
      const result = getPaginatedData(response)
      expect(result.items).toEqual([])
      expect(result.total).toBe(0)
    })

    it('should handle missing fields', () => {
      const response = {
        code: 200,
        message: 'success',
        data: {
          items: [{ id: 1 }],
        },
      }
      const result = getPaginatedData(response)
      expect(result.items).toHaveLength(1)
      expect(result.total).toBe(0)
      expect(result.page).toBe(1)
      expect(result.pageSize).toBe(20)
    })
  })

  describe('getErrorMessage', () => {
    it('should return message from response', () => {
      const response = { code: 400, message: '参数错误', data: null }
      expect(getErrorMessage(response)).toBe('参数错误')
    })

    it('should return default message for null response', () => {
      expect(getErrorMessage(null)).toBe('请求失败')
    })

    it('should return default message when message is missing', () => {
      const response = { code: 400, data: null }
      expect(getErrorMessage(response)).toBe('操作失败')
    })
  })

  describe('isCreated', () => {
    it('should return true for 201 response', () => {
      const response = { code: 201, message: 'created', data: { id: 1 } }
      expect(isCreated(response)).toBe(true)
    })

    it('should return true for 200 response', () => {
      const response = { code: 200, message: 'success', data: { id: 1 } }
      expect(isCreated(response)).toBe(true)
    })

    it('should return false for error response', () => {
      const response = { code: 400, message: 'error', data: null }
      expect(isCreated(response)).toBe(false)
    })
  })

  describe('getCreatedId', () => {
    it('should return id from created response', () => {
      const response = {
        code: 201,
        message: 'created',
        data: { id: 123 },
      }
      expect(getCreatedId(response)).toBe(123)
    })

    it('should return null for error response', () => {
      const response = { code: 400, message: 'error', data: null }
      expect(getCreatedId(response)).toBeNull()
    })

    it('should return null when id is missing', () => {
      const response = {
        code: 201,
        message: 'created',
        data: { name: 'test' },
      }
      expect(getCreatedId(response)).toBeNull()
    })
  })
})
