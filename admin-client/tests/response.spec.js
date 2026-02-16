import { describe, it, expect } from 'vitest'
import { getPaginatedData, getCreatedId } from '../src/utils/response.js'

describe('response utils', () => {
  it('getPaginatedData should handle null', () => {
    const result = getPaginatedData(null)
    expect(result.items).toEqual([])
    expect(result.total).toBe(0)
    expect(result.page).toBe(1)
  })

  it('getPaginatedData should handle array', () => {
    const result = getPaginatedData([1, 2, 3])
    expect(result.items).toEqual([1, 2, 3])
    expect(result.total).toBe(3)
    expect(result.totalPages).toBe(1)
  })

  it('getPaginatedData should handle object', () => {
    const result = getPaginatedData({
      items: [1],
      total: 5,
      page: 2,
      page_size: 10,
      total_pages: 1
    })
    expect(result.items).toEqual([1])
    expect(result.total).toBe(5)
    expect(result.page).toBe(2)
    expect(result.pageSize).toBe(10)
    expect(result.totalPages).toBe(1)
  })

  it('getCreatedId should handle data', () => {
    expect(getCreatedId({ id: 12 })).toBe(12)
    expect(getCreatedId({})).toBe(null)
  })
})
