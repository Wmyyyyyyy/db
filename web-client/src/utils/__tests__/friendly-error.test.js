/**
 * @vitest-environment happy-dom
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import {
  showFriendlyError,
  showSuccess,
  showWarning,
  showLoading,
  getErrorType,
  withErrorHandling,
} from '@/utils/friendly-error'

// Mock Element Plus
vi.mock('element-plus', () => ({
  ElMessage: vi.fn(),
  ElMessageBox: {
    confirm: vi.fn(() => Promise.resolve()),
  },
}))

import { ElMessage, ElMessageBox } from 'element-plus'

describe('Friendly Error Handler', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('showFriendlyError', () => {
    it('应该显示初始化失败的友好提示', () => {
      const error = new Error('Network error')
      showFriendlyError('init-failed', error)

      expect(ElMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringContaining('编辑器加载遇到问题'),
          type: 'warning',
          duration: 5000,
        })
      )
    })

    it('应该显示上传失败的友好提示', () => {
      const error = new Error('File too large')
      showFriendlyError('upload-failed', error)

      expect(ElMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringContaining('图片上传遇到问题'),
          type: 'error',
        })
      )
    })

    it('应该显示排版失败的友好提示', () => {
      const error = new Error('Format error')
      showFriendlyError('format-failed', error)

      expect(ElMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringContaining('排版过程中遇到错误'),
          type: 'warning',
        })
      )
    })

    it('应该显示内容超限的友好提示', () => {
      const error = new Error('Content limit exceeded')
      showFriendlyError('content-too-large', error)

      expect(ElMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringContaining('内容已接近或超过最大字符限制'),
          type: 'warning',
        })
      )
    })

    it('应该显示网络错误的友好提示', () => {
      const error = new Error('Network timeout')
      showFriendlyError('network-error', error)

      expect(ElMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringContaining('网络连接出现问题'),
          type: 'error',
        })
      )
    })

    it('应该显示未知错误的默认提示', () => {
      const error = new Error('Unknown error')
      showFriendlyError('unknown-type', error)

      expect(ElMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringContaining('发生未知错误'),
          type: 'error',
        })
      )
    })

    it('应该在有 onRetry 时显示确认对话框', () => {
      const error = new Error('Retry error')
      const onRetry = vi.fn()

      showFriendlyError('init-failed', error, { onRetry })

      expect(ElMessageBox.confirm).toHaveBeenCalled()
    })

    it('应该在点击重试时调用 onRetry 回调', async () => {
      const error = new Error('Retry error')
      const onRetry = vi.fn()

      ElMessageBox.confirm.mockImplementation(() => Promise.resolve())

      showFriendlyError('init-failed', error, { onRetry })

      // 等待 Promise resolve
      await new Promise(resolve => setTimeout(resolve, 0))

      expect(onRetry).toHaveBeenCalled()
    })

    it('应该在点击取消时调用 onCancel 回调', async () => {
      const error = new Error('Cancel error')
      const onCancel = vi.fn()

      ElMessageBox.confirm.mockImplementation(() => Promise.reject())

      showFriendlyError('init-failed', error, { onCancel })

      // 等待 Promise reject
      await new Promise(resolve => setTimeout(resolve, 0))

      expect(onCancel).toHaveBeenCalled()
    })
  })

  describe('showSuccess', () => {
    it('应该显示成功提示', () => {
      showSuccess('操作成功')

      expect(ElMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          message: '操作成功',
          type: 'success',
          duration: 3000,
          showClose: true,
        })
      )
    })

    it('应该使用自定义时长', () => {
      showSuccess('操作成功', { duration: 5000 })

      expect(ElMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          message: '操作成功',
          duration: 5000,
        })
      )
    })

    it('应该启用消息分组', () => {
      showSuccess('操作成功')

      expect(ElMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          grouping: true,
        })
      )
    })
  })

  describe('showWarning', () => {
    it('应该显示警告提示', () => {
      showWarning('注意内容')

      expect(ElMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          message: '注意内容',
          type: 'warning',
          duration: 4000,
        })
      )
    })

    it('应该使用自定义时长', () => {
      showWarning('注意内容', { duration: 6000 })

      expect(ElMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          duration: 6000,
        })
      )
    })
  })

  describe('showLoading', () => {
    it('应该显示加载提示', () => {
      showLoading('加载中...')

      expect(ElMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          message: '加载中...',
          type: 'info',
          duration: 0,
        })
      )
    })

    it('应该返回关闭函数', () => {
      const closeFn = vi.fn()
      ElMessage.mockReturnValue({ close: closeFn })

      const result = showLoading('加载中...')

      expect(result).toHaveProperty('close')
    })
  })

  describe('getErrorType', () => {
    it('应该识别网络错误', () => {
      const error = new Error('Network timeout')
      expect(getErrorType(error)).toBe('network-error')
    })

    it('应该识别上传错误', () => {
      const error = new Error('Upload failed')
      expect(getErrorType(error)).toBe('upload-failed')
    })

    it('应该识别格式化错误', () => {
      const error = new Error('Format failed')
      expect(getErrorType(error)).toBe('format-failed')
    })

    it('应该识别初始化错误', () => {
      const error = new Error('Init failed')
      expect(getErrorType(error)).toBe('init-failed')
    })

    it('应该识别内容超限错误', () => {
      const error = new Error('Content limit exceeded')
      expect(getErrorType(error)).toBe('content-too-large')
    })

    it('应该返回未知错误类型', () => {
      const error = new Error('Some random error')
      expect(getErrorType(error)).toBe('unknown')
    })

    it('应该处理空错误对象', () => {
      expect(getErrorType(null)).toBe('unknown')
      expect(getErrorType(undefined)).toBe('unknown')
    })
  })

  describe('withErrorHandling', () => {
    it('应该包装函数并处理错误', async () => {
      const mockFn = vi.fn().mockRejectedValue(new Error('Test error'))
      const wrappedFn = withErrorHandling('init-failed')(
        { test: mockFn },
        'test',
        { value: mockFn }
      ).value

      await expect(wrappedFn()).rejects.toThrow()
      expect(ElMessageBox.confirm).toHaveBeenCalled()
    })

    it('应该在成功时不显示错误', async () => {
      const mockFn = vi.fn().mockResolvedValue('success')
      const wrappedFn = withErrorHandling('init-failed')(
        { test: mockFn },
        'test',
        { value: mockFn }
      ).value

      const result = await wrappedFn()

      expect(result).toBe('success')
      expect(ElMessageBox.confirm).not.toHaveBeenCalled()
    })

    it('应该使用自定义错误类型', async () => {
      const mockFn = vi.fn().mockRejectedValue(new Error('Test error'))
      const wrappedFn = withErrorHandling('upload-failed', {
        errorType: 'upload-failed',
      })(
        { test: mockFn },
        'test',
        { value: mockFn }
      ).value

      await expect(wrappedFn()).rejects.toThrow()
      // 应该显示上传错误的提示
    })
  })
})

describe('错误提示消息内容', () => {
  it('初始化失败提示应该包含建议操作', () => {
    const error = new Error('Test')
    showFriendlyError('init-failed', error)

    const callArgs = ElMessage.mock.calls[0][0]
    expect(callArgs.message).toContain('检查网络连接')
    expect(callArgs.message).toContain('清除浏览器缓存')
    expect(callArgs.message).toContain('刷新页面重试')
  })

  it('上传失败提示应该包含大小和格式建议', () => {
    const error = new Error('Test')
    showFriendlyError('upload-failed', error)

    const callArgs = ElMessage.mock.calls[0][0]
    expect(callArgs.message).toContain('5MB')
    expect(callArgs.message).toContain('JPG/PNG/GIF')
  })

  it('排版失败提示应该包含分段建议', () => {
    const error = new Error('Test')
    showFriendlyError('format-failed', error)

    const callArgs = ElMessage.mock.calls[0][0]
    expect(callArgs.message).toContain('分段')
  })
})
