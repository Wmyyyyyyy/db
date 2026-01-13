import { describe, it, expect } from 'vitest'
import {
  truncateText,
  truncateTextByWidth,
  formatLargeNumber,
  extractSummary,
  capitalize,
  stripHtml
} from './text'

describe('Text Utils', () => {
  describe('truncateText', () => {
    it('truncates long text', () => {
      const text = '这是一段很长的文本内容'
      expect(truncateText(text, 5)).toBe('这是一段很...')
    })

    it('does not truncate short text', () => {
      const text = '短文本'
      expect(truncateText(text, 10)).toBe('短文本')
    })

    it('uses custom suffix', () => {
      const text = '这是一段很长的文本内容'
      expect(truncateText(text, 5, '…')).toBe('这是一段很…')
    })

    it('handles empty text', () => {
      expect(truncateText('', 10)).toBe('')
      expect(truncateText(null, 10)).toBe('')
    })
  })

  describe('truncateTextByWidth', () => {
    it('truncates by character width', () => {
      const text = 'Hello世界'
      // H(1) e(1) l(1) l(1) o(1) = 5, 世(2) 界(2) = 4, total = 9
      expect(truncateTextByWidth(text, 7)).toBe('Hello世...')
    })

    it('handles pure ASCII text', () => {
      const text = 'Hello World'
      expect(truncateTextByWidth(text, 5)).toBe('Hello...')
    })

    it('handles pure Chinese text', () => {
      const text = '你好世界'
      // 你(2) 好(2) = 4
      expect(truncateTextByWidth(text, 4)).toBe('你好...')
    })
  })

  describe('formatLargeNumber', () => {
    it('formats numbers less than 1000', () => {
      expect(formatLargeNumber(999)).toBe('999')
    })

    it('formats thousands', () => {
      expect(formatLargeNumber(1234)).toBe('1.2k')
      expect(formatLargeNumber(9999)).toBe('10.0k')
    })

    it('formats millions', () => {
      expect(formatLargeNumber(1234567)).toBe('1.2M')
    })

    it('formats billions', () => {
      expect(formatLargeNumber(1234567890)).toBe('1.2B')
    })

    it('handles non-number input', () => {
      expect(formatLargeNumber('abc')).toBe('0')
    })
  })

  describe('stripHtml', () => {
    it('removes HTML tags', () => {
      const html = '<p>这是<strong>HTML</strong>内容</p>'
      expect(stripHtml(html)).toBe('这是HTML内容')
    })

    it('handles nested tags', () => {
      const html = '<div><p><span>嵌套</span>标签</p></div>'
      expect(stripHtml(html)).toBe('嵌套标签')
    })

    it('handles empty input', () => {
      expect(stripHtml('')).toBe('')
      expect(stripHtml(null)).toBe('')
    })
  })

  describe('extractSummary', () => {
    it('extracts summary from HTML', () => {
      const html = '<p>这是一段很长的HTML内容，包含很多文字</p>'
      expect(extractSummary(html, 10)).toBe('这是一段很长的H...')
    })

    it('removes extra whitespace', () => {
      const html = '<p>文本   有   很多   空格</p>'
      expect(extractSummary(html, 50)).toBe('文本 有 很多 空格')
    })
  })

  describe('capitalize', () => {
    it('capitalizes first letter', () => {
      expect(capitalize('hello')).toBe('Hello')
    })

    it('handles already capitalized text', () => {
      expect(capitalize('Hello')).toBe('Hello')
    })

    it('handles empty string', () => {
      expect(capitalize('')).toBe('')
    })
  })
})
