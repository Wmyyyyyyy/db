import { describe, it, expect, vi } from 'vitest'
import {
  isSuccess,
  getData,
  getPaginatedData,
  getErrorMessage,
  isCreated,
  getCreatedId,
  handleListResponse,
  handleDetailResponse,
} from '@/utils/response'

describe('response.js - API响应处理工具', () => {
  describe('isSuccess', () => {
    it('应该返回 true 当状态码在 200-299 之间', () => {
      expect(isSuccess({ code: 200 })).toBe(true)
      expect(isSuccess({ code: 201 })).toBe(true)
      expect(isSuccess({ code: 299 })).toBe(true)
    })

    it('应该返回 false 当状态码不在范围内', () => {
      expect(isSuccess({ code: 199 })).toBe(false)
      expect(isSuccess({ code: 300 })).toBe(false)
      expect(isSuccess({ code: 400 })).toBe(false)
      expect(isSuccess({ code: 500 })).toBe(false)
    })

    it('应该返回 falsy 值 当传入 null 或 undefined', () => {
      expect(isSuccess(null)).toBeFalsy()
      expect(isSuccess(undefined)).toBeFalsy()
    })

    it('应该返回 false 当传入空对象', () => {
      expect(isSuccess({})).toBe(false)
    })
  })

  describe('getData', () => {
    it('应该返回 data 当响应成功', () => {
      const response = { code: 200, data: { id: 1, name: 'test' } }
      expect(getData(response)).toEqual({ id: 1, name: 'test' })
    })

    it('应该返回 null 当响应失败', () => {
      const response = { code: 400, data: { id: 1 } }
      expect(getData(response)).toBe(null)
    })

    it('应该返回 null 当响应为 null', () => {
      expect(getData(null)).toBe(null)
    })
  })

  describe('getPaginatedData', () => {
    it('应该返回默认空数据当响应失败', () => {
      const response = { code: 400 }
      const result = getPaginatedData(response)

      expect(result).toEqual({
        items: [],
        total: 0,
        page: 1,
        pageSize: 20,
        totalPages: 0,
      })
    })

    it('应该正确解析分页数据', () => {
      const response = {
        code: 200,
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

    it('应该使用默认值当字段缺失', () => {
      const response = { code: 200, data: {} }
      const result = getPaginatedData(response)

      expect(result.items).toEqual([])
      expect(result.total).toBe(0)
      expect(result.page).toBe(1)
      expect(result.pageSize).toBe(20)
      expect(result.totalPages).toBe(0)
    })
  })

  describe('getErrorMessage', () => {
    it('应该返回 "请求失败" 当响应为空', () => {
      expect(getErrorMessage(null)).toBe('请求失败')
      expect(getErrorMessage(undefined)).toBe('请求失败')
    })

    it('应该返回 message 字段', () => {
      const response = { message: '用户名已存在' }
      expect(getErrorMessage(response)).toBe('用户名已存在')
    })

    it('应该返回默认消息当 message 字段不存在', () => {
      const response = { code: 500 }
      expect(getErrorMessage(response)).toBe('操作失败')
    })
  })

  describe('isCreated', () => {
    it('应该返回 true 当状态码为 201', () => {
      expect(isCreated({ code: 201 })).toBe(true)
    })

    it('应该返回 true 当状态码为 200', () => {
      expect(isCreated({ code: 200 })).toBe(true)
    })

    it('应该返回 false 当状态码不是 200 或 201', () => {
      expect(isCreated({ code: 199 })).toBe(false)
      expect(isCreated({ code: 202 })).toBe(false)
    })

    it('应该返回 falsy 值 当响应为空', () => {
      expect(isCreated(null)).toBeFalsy()
      expect(isCreated(undefined)).toBeFalsy()
    })
  })

  describe('getCreatedId', () => {
    it('应该返回 data.id 当创建成功', () => {
      const response = { code: 201, data: { id: 123 } }
      expect(getCreatedId(response)).toBe(123)
    })

    it('应该返回 null 当创建失败', () => {
      const response = { code: 400, data: { id: 123 } }
      expect(getCreatedId(response)).toBe(null)
    })

    it('应该返回 null 当 data.id 不存在', () => {
      const response = { code: 201, data: { name: 'test' } }
      expect(getCreatedId(response)).toBe(null)
    })

    it('应该处理字符串类型的 ID', () => {
      const response = { code: 201, data: { id: 'abc-123' } }
      expect(getCreatedId(response)).toBe('abc-123')
    })
  })

  describe('handleListResponse', () => {
    it('应该更新 state.items 和 state.total 当响应成功', () => {
      const response = {
        code: 200,
        data: { items: [{ id: 1 }], total: 10 },
      }
      const state = { items: [], total: 0 }

      handleListResponse(response, state)

      expect(state.items).toEqual([{ id: 1 }])
      expect(state.total).toBe(10)
    })

    it('应该调用 onError 回调当响应失败', () => {
      const response = { code: 400, message: 'Error' }
      const state = { items: [], total: 0 }
      const onError = vi.fn()

      handleListResponse(response, state, onError)

      expect(onError).toHaveBeenCalledWith('Error')
    })
  })

  describe('handleDetailResponse', () => {
    it('应该使用 getData 的结果更新 state 当响应成功', () => {
      const response = { code: 200, data: { id: 1, name: 'test' } }
      const state = {}

      handleDetailResponse(response, state)

      expect(state).toEqual({ id: 1, name: 'test' })
    })

    it('应该合并数据到现有 state', () => {
      const response = { code: 200, data: { id: 1, name: 'updated' } }
      const state = { id: 0, age: 25 }

      handleDetailResponse(response, state)

      expect(state).toEqual({ id: 1, name: 'updated', age: 25 })
    })

    it('应该调用 onError 回调当响应失败', () => {
      const response = { code: 400, message: 'Not Found' }
      const state = {}
      const onError = vi.fn()

      handleDetailResponse(response, state, onError)

      expect(onError).toHaveBeenCalledWith('Not Found')
    })
  })
})
