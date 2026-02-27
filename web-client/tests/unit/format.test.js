import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import {
  formatDateTime,
  formatDate,
  formatTime,
  formatFileSize,
  formatNumber,
  formatPercent,
  truncateText,
  formatPhone,
  formatEmail,
} from '@/utils/format'

describe('format.js - 格式化工具函数', () => {
  describe('formatDateTime', () => {
    it('应该返回空字符串当传入 null 或 undefined', () => {
      expect(formatDateTime(null)).toBe('')
      expect(formatDateTime(undefined)).toBe('')
    })

    it('应该使用默认格式 YYYY-MM-DD HH:mm:ss', () => {
      const result = formatDateTime('2024-01-15T14:30:45Z')
      expect(result).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/)
    })

    it('应该支持自定义格式', () => {
      const date = '2024-01-15T14:30:45Z'
      expect(formatDateTime(date, 'YYYY-MM-DD')).toBe('2024-01-15')
      expect(formatDateTime(date, 'HH:mm:ss')).toMatch(/^\d{2}:\d{2}:\d{2}$/)
    })
  })

  describe('formatDate', () => {
    it('应该格式化日期为 YYYY-MM-DD', () => {
      expect(formatDate('2024-01-15T14:30:45Z')).toContain('2024-01-15')
    })

    it('应该返回空字符串当传入 null', () => {
      expect(formatDate(null)).toBe('')
    })
  })

  describe('formatTime', () => {
    it('应该格式化时间为 HH:mm:ss', () => {
      const result = formatTime('2024-01-15T14:30:45Z')
      expect(result).toMatch(/^\d{2}:\d{2}:\d{2}$/)
    })

    it('应该返回空字符串当传入 null', () => {
      expect(formatTime(null)).toBe('')
    })
  })

  describe('formatFileSize', () => {
    it('应该返回 "0 B" 当传入为 null 或 0', () => {
      expect(formatFileSize(null)).toBe('0 B')
      expect(formatFileSize(0)).toBe('0 B')
    })

    it('应该正确格式化字节', () => {
      expect(formatFileSize(500)).toBe('500.00 B')
      expect(formatFileSize(1023)).toBe('1023.00 B')
    })

    it('应该正确格式化KB', () => {
      expect(formatFileSize(1024)).toBe('1.00 KB')
      expect(formatFileSize(1536)).toBe('1.50 KB')
    })

    it('应该正确格式化MB', () => {
      expect(formatFileSize(1024 * 1024)).toBe('1.00 MB')
      expect(formatFileSize(5 * 1024 * 1024)).toBe('5.00 MB')
    })

    it('应该正确格式化GB', () => {
      expect(formatFileSize(1024 * 1024 * 1024)).toBe('1.00 GB')
    })

    it('应该正确格式化TB', () => {
      expect(formatFileSize(1024 * 1024 * 1024 * 1024)).toBe('1.00 TB')
    })
  })

  describe('formatNumber', () => {
    it('应该返回 "0" 当传入 null 或 undefined', () => {
      expect(formatNumber(null)).toBe('0')
      expect(formatNumber(undefined)).toBe('0')
    })

    it('应该添加千分位分隔符', () => {
      expect(formatNumber(1000)).toBe('1,000')
      expect(formatNumber(1000000)).toBe('1,000,000')
      expect(formatNumber(1234567890)).toBe('1,234,567,890')
    })

    it('应该正确处理小数', () => {
      expect(formatNumber(1234.56)).toBe('1,234.56')
    })

    it('应该正确处理负数', () => {
      expect(formatNumber(-1000)).toBe('-1,000')
    })
  })

  describe('formatPercent', () => {
    it('应该返回百分比格式当传入 null 或 undefined', () => {
      const resultNull = formatPercent(null)
      const resultUndefined = formatPercent(undefined)
      expect(resultNull).toContain('%')
      expect(resultUndefined).toContain('%')
    })

    it('应该正确格式化小数形式的百分比 (0-1)', () => {
      expect(formatPercent(0.5)).toBe('50.00%')
      expect(formatPercent(0.75)).toBe('75.00%')
      expect(formatPercent(1)).toBe('100.00%')
    })

    it('应该正确格式化百分数形式的百分比 (0-100)', () => {
      expect(formatPercent(50, 2, false)).toBe('50.00%')
      expect(formatPercent(75.5, 1, false)).toBe('75.5%')
    })

    it('应该支持自定义小数位数', () => {
      expect(formatPercent(0.3333, 0)).toBe('33%')
      expect(formatPercent(0.3333, 1)).toBe('33.3%')
      expect(formatPercent(0.3333, 3)).toBe('33.330%')
    })
  })

  describe('truncateText', () => {
    it('应该返回空字符串当传入空值', () => {
      expect(truncateText(null)).toBe('')
      expect(truncateText('')).toBe('')
    })

    it('应该返回原文当长度小于等于最大长度', () => {
      expect(truncateText('Hello', 10)).toBe('Hello')
      expect(truncateText('Hello', 5)).toBe('Hello')
    })

    it('应该截断文本并添加默认后缀', () => {
      expect(truncateText('Hello World', 5)).toBe('Hello...')
    })

    it('应该支持自定义后缀', () => {
      expect(truncateText('Hello World', 5, '…')).toBe('Hello…')
      expect(truncateText('Hello World', 5, ' [更多]')).toBe('Hello [更多]')
    })
  })

  describe('formatPhone', () => {
    it('应该返回空字符串当传入空值', () => {
      expect(formatPhone(null)).toBe('')
      expect(formatPhone('')).toBe('')
    })

    it('应该隐藏手机号中间4位', () => {
      expect(formatPhone('13812345678')).toBe('138****5678')
      expect(formatPhone('15900001111')).toBe('159****1111')
    })
  })

  describe('formatEmail', () => {
    it('应该返回空字符串当传入空值', () => {
      expect(formatEmail(null)).toBe('')
      expect(formatEmail('')).toBe('')
    })

    it('应该隐藏邮箱部分字符（名称长度>3）', () => {
      expect(formatEmail('test@example.com')).toBe('tes***@example.com')
      expect(formatEmail('hello.world@domain.com')).toBe('hel***@domain.com')
    })

    it('应该正确处理短邮箱名称（名称长度<=3）', () => {
      expect(formatEmail('ab@domain.com')).toBe('a***@domain.com')
      expect(formatEmail('abc@domain.com')).toBe('a***@domain.com')
    })
  })
})
