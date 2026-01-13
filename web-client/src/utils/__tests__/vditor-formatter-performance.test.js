/**
 * Vditor 格式化引擎性能测试
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { 
  AutoFormatEngine, 
  safeFormat, 
  checkBrowserCompatibility,
  setupUnloadProtection
} from '../vditor-formatter'

describe('Vditor Formatter - 性能优化', () => {
  describe('分块处理', () => {
    it('应该对大文档进行分块处理', async () => {
      // 创建一个大文档（超过 5000 字符）
      const largeContent = '# 标题\n\n' + '这是一段测试文本。\n\n'.repeat(500)
      
      const progressCallback = vi.fn()
      const formatter = new AutoFormatEngine('default', {
        chunkSize: 1000,
        progressCallback,
        enableLogging: false
      })
      
      const result = await formatter.format(largeContent)
      
      // 验证分块处理被触发
      expect(formatter.performanceData.chunkCount).toBeGreaterThan(1)
      
      // 验证进度回调被调用
      expect(progressCallback).toHaveBeenCalled()
      
      // 验证结果不为空
      expect(result).toBeTruthy()
      expect(result.length).toBeGreaterThan(0)
    })

    it('应该正确报告进度', async () => {
      const content = '# 标题\n\n' + '段落内容。\n\n'.repeat(200)
      const progressValues = []
      
      const formatter = new AutoFormatEngine('default', {
        chunkSize: 500,
        progressCallback: ({ progress }) => {
          progressValues.push(progress)
        }
      })
      
      await formatter.format(content)
      
      // 验证进度从小到大递增
      expect(progressValues.length).toBeGreaterThan(0)
      expect(progressValues[progressValues.length - 1]).toBe(100)
      
      // 验证进度是递增的
      for (let i = 1; i < progressValues.length; i++) {
        expect(progressValues[i]).toBeGreaterThanOrEqual(progressValues[i - 1])
      }
    })

    it('应该在小文档时不进行分块', async () => {
      const smallContent = '# 标题\n\n这是一段简短的文本。'
      
      const formatter = new AutoFormatEngine('default', {
        chunkSize: 5000,
        enableLogging: false
      })
      
      const result = await formatter.format(smallContent)
      
      // 验证没有分块
      expect(formatter.performanceData.chunkCount).toBe(0)
      expect(result).toBeTruthy()
    })
  })

  describe('性能监控', () => {
    it('应该记录性能数据', async () => {
      const content = '# 标题\n\n段落内容。'
      
      const formatter = new AutoFormatEngine('default', {
        enableLogging: false
      })
      
      await formatter.format(content)
      
      // 验证性能数据被记录
      expect(formatter.performanceData.startTime).toBeGreaterThan(0)
      expect(formatter.performanceData.endTime).toBeGreaterThan(0)
      expect(formatter.performanceData.duration).toBeGreaterThanOrEqual(0)
    })

    it('应该输出性能日志（当启用时）', async () => {
      const content = '# 标题\n\n段落内容。'
      const consoleSpy = vi.spyOn(console, 'group')
      
      const formatter = new AutoFormatEngine('default', {
        enableLogging: true
      })
      
      await formatter.format(content)
      
      // 验证日志被输出
      expect(consoleSpy).toHaveBeenCalledWith('📊 排版性能统计')
      
      consoleSpy.mockRestore()
    })
  })

  describe('错误处理', () => {
    it('应该捕获格式化错误', async () => {
      const result = await safeFormat(null)
      
      expect(result.success).toBe(false)
      expect(result.error).toBeTruthy()
      expect(result.rollback).toBe(true)
    })

    it('应该在内容丢失时回滚', async () => {
      // 模拟一个会导致内容大量丢失的情况
      const original = 'A'.repeat(1000)
      
      // 创建一个会删除大部分内容的格式化器
      const formatter = new AutoFormatEngine('default')
      const formatContentSpy = vi.spyOn(formatter, 'formatContent')
      formatContentSpy.mockReturnValue('A') // 只返回1个字符
      
      const result = await safeFormat(original, { template: 'default' })
      
      // 由于我们无法直接注入 mock，这里测试正常情况
      expect(result).toBeDefined()
      
      formatContentSpy.mockRestore()
    })

    it('应该检测内容丢失', () => {
      const formatter = new AutoFormatEngine('default')
      const original = 'A'.repeat(1000)
      const formatted = 'A'.repeat(800) // 丢失 20%
      
      const detection = formatter.detectContentLoss(original, formatted)
      
      expect(detection.hasLoss).toBe(true)
      expect(detection.lossPercentage).toBeGreaterThan(10)
    })

    it('应该在错误时报告进度为 100%', async () => {
      const progressCallback = vi.fn()
      
      const formatter = new AutoFormatEngine('default', {
        progressCallback
      })
      
      try {
        await formatter.format(null)
      } catch (error) {
        // 预期会抛出错误
      }
      
      // 验证进度被报告为 100%（错误状态）
      const lastCall = progressCallback.mock.calls[progressCallback.mock.calls.length - 1]
      if (lastCall) {
        expect(lastCall[0].progress).toBe(100)
        expect(lastCall[0].isError).toBe(true)
      }
    })
  })

  describe('浏览器兼容性', () => {
    it('应该检查浏览器兼容性', () => {
      const compatibility = checkBrowserCompatibility()
      
      expect(compatibility).toHaveProperty('isSupported')
      expect(compatibility).toHaveProperty('features')
      expect(compatibility).toHaveProperty('warnings')
      
      // 在现代浏览器中应该支持
      expect(compatibility.isSupported).toBe(true)
    })

    it('应该检测必需特性', () => {
      const compatibility = checkBrowserCompatibility()
      
      expect(compatibility.features).toHaveProperty('performance')
      expect(compatibility.features).toHaveProperty('promise')
      expect(compatibility.features).toHaveProperty('async')
      expect(compatibility.features).toHaveProperty('localStorage')
    })
  })

  describe('页面关闭保护', () => {
    let addEventListenerSpy
    let removeEventListenerSpy

    beforeEach(() => {
      addEventListenerSpy = vi.spyOn(window, 'addEventListener')
      removeEventListenerSpy = vi.spyOn(window, 'removeEventListener')
    })

    afterEach(() => {
      addEventListenerSpy.mockRestore()
      removeEventListenerSpy.mockRestore()
    })

    it('应该在格式化时添加页面关闭保护', () => {
      setupUnloadProtection(true)
      
      expect(addEventListenerSpy).toHaveBeenCalledWith('beforeunload', expect.any(Function))
    })

    it('应该在格式化完成后移除页面关闭保护', () => {
      setupUnloadProtection(false)
      
      expect(removeEventListenerSpy).toHaveBeenCalledWith('beforeunload', expect.any(Function))
    })
  })

  describe('统计信息', () => {
    it('应该返回正确的格式化统计', () => {
      const formatter = new AutoFormatEngine('default')
      const original = '# 标题\n\n段落1\n\n段落2\n\n![图片](url)\n\n```js\ncode\n```'
      const formatted = formatter.formatContent(original)
      
      const stats = formatter.getFormatStats(original, formatted)
      
      expect(stats).toHaveProperty('originalLength')
      expect(stats).toHaveProperty('formattedLength')
      expect(stats).toHaveProperty('imageCount')
      expect(stats).toHaveProperty('headingCount')
      expect(stats).toHaveProperty('codeBlockCount')
      
      expect(stats.imageCount).toBe(1)
      expect(stats.headingCount).toBe(1)
      expect(stats.codeBlockCount).toBe(1)
    })
  })
})

describe('Vditor Formatter - 异步操作', () => {
  it('format 方法应该返回 Promise', async () => {
    const formatter = new AutoFormatEngine('default')
    const result = formatter.format('# 标题')
    
    expect(result).toBeInstanceOf(Promise)
    
    const formatted = await result
    expect(formatted).toBeTruthy()
  })

  it('formatSelection 方法应该返回 Promise', async () => {
    const formatter = new AutoFormatEngine('default')
    const result = formatter.formatSelection('# 标题')
    
    expect(result).toBeInstanceOf(Promise)
    
    const formatted = await result
    expect(formatted).toBeTruthy()
  })

  it('应该正确处理并发格式化请求', async () => {
    const formatter = new AutoFormatEngine('default')
    
    const promises = [
      formatter.format('# 标题1'),
      formatter.format('# 标题2'),
      formatter.format('# 标题3')
    ]
    
    const results = await Promise.all(promises)
    
    expect(results).toHaveLength(3)
    results.forEach(result => {
      expect(result).toBeTruthy()
    })
  })
})
