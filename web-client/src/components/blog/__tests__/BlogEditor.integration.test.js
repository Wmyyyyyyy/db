import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import BlogEditor from '../BlogEditor.vue'
import FormatPreviewDialog from '../FormatPreviewDialog.vue'

// Mock Vditor
vi.mock('vditor', () => {
  return {
    default: class MockVditor {
      constructor(element, options) {
        this.element = element
        this.options = options
        this.value = ''
        
        // 模拟初始化完成
        setTimeout(() => {
          if (options.after) {
            options.after()
          }
        }, 0)
      }
      
      getValue() {
        return this.value
      }
      
      setValue(value) {
        this.value = value
        if (this.options.input) {
          this.options.input(value)
        }
      }
      
      getHTML() {
        return `<p>${this.value}</p>`
      }
      
      destroy() {
        // 清理
      }
      
      insertValue(value) {
        this.value += value
      }
    }
  }
})

// Mock upload API
vi.mock('@/api/upload', () => ({
  uploadApi: {
    uploadImage: vi.fn()
  }
}))

describe('BlogEditor - 格式化功能集成测试', () => {
  let wrapper
  
  beforeEach(() => {
    wrapper = mount(BlogEditor, {
      props: {
        modelValue: '',
        height: '500px'
      },
      global: {
        stubs: {
          FormatPreviewDialog: true
        }
      }
    })
  })
  
  it('应该渲染编辑器容器', () => {
    expect(wrapper.find('.blog-editor').exists()).toBe(true)
    expect(wrapper.find('.vditor-container').exists()).toBe(true)
  })
  
  it('应该包含格式化预览对话框组件', () => {
    expect(wrapper.findComponent(FormatPreviewDialog).exists()).toBe(true)
  })
  
  it('应该暴露 handleAutoFormat 方法', () => {
    expect(wrapper.vm.handleAutoFormat).toBeDefined()
    expect(typeof wrapper.vm.handleAutoFormat).toBe('function')
  })
  
  it('应该在内容为空时显示警告', async () => {
    const mockMessage = vi.fn()
    vi.stubGlobal('ElMessage', { warning: mockMessage })
    
    wrapper.vm.handleAutoFormat()
    
    expect(mockMessage).toHaveBeenCalledWith('编辑器内容为空，无需排版')
  })
  
  it('应该在有内容时打开预览对话框', async () => {
    // 设置编辑器内容
    wrapper.vm.setValue('# 测试标题\n\n这是测试内容')
    await nextTick()
    
    // 触发格式化
    wrapper.vm.handleAutoFormat()
    await nextTick()
    
    // 检查对话框是否打开
    expect(wrapper.vm.showFormatPreview).toBe(true)
    expect(wrapper.vm.originalContent).toBe('# 测试标题\n\n这是测试内容')
    expect(wrapper.vm.formattedContent).toBeTruthy()
  })
  
  it('应该能够应用格式化结果', async () => {
    wrapper.vm.setValue('# 测试')
    wrapper.vm.handleAutoFormat()
    await nextTick()
    
    const formattedContent = wrapper.vm.formattedContent
    
    // 应用格式化
    wrapper.vm.applyFormat()
    await nextTick()
    
    // 检查内容是否更新
    expect(wrapper.vm.getValue()).toBe(formattedContent)
    expect(wrapper.vm.showFormatPreview).toBe(false)
  })
  
  it('应该能够取消格式化', async () => {
    wrapper.vm.setValue('# 测试')
    wrapper.vm.handleAutoFormat()
    await nextTick()
    
    const originalValue = wrapper.vm.getValue()
    
    // 取消格式化
    wrapper.vm.cancelFormat()
    await nextTick()
    
    // 检查状态是否重置
    expect(wrapper.vm.showFormatPreview).toBe(false)
    expect(wrapper.vm.originalContent).toBe('')
    expect(wrapper.vm.formattedContent).toBe('')
    expect(wrapper.vm.getValue()).toBe(originalValue)
  })
  
  it('应该处理格式化错误', async () => {
    const mockError = vi.fn()
    vi.stubGlobal('ElMessage', { error: mockError })
    
    // 模拟格式化引擎抛出错误
    const originalFormat = wrapper.vm.formatEngine.format
    wrapper.vm.formatEngine.format = vi.fn(() => {
      throw new Error('格式化失败')
    })
    
    wrapper.vm.setValue('# 测试')
    wrapper.vm.handleAutoFormat()
    await nextTick()
    
    expect(mockError).toHaveBeenCalledWith('排版失败，请稍后重试')
    
    // 恢复原始方法
    wrapper.vm.formatEngine.format = originalFormat
  })
})

describe('BlogEditor - 快捷键测试', () => {
  let wrapper
  
  beforeEach(() => {
    wrapper = mount(BlogEditor, {
      props: {
        modelValue: '# 测试内容',
        height: '500px'
      },
      global: {
        stubs: {
          FormatPreviewDialog: true
        }
      }
    })
  })
  
  it('应该响应 Ctrl+Shift+F 快捷键', async () => {
    const spy = vi.spyOn(wrapper.vm, 'handleAutoFormat')
    
    // 模拟按键事件
    const event = new KeyboardEvent('keydown', {
      key: 'F',
      ctrlKey: true,
      shiftKey: true,
      bubbles: true
    })
    
    document.dispatchEvent(event)
    await nextTick()
    
    expect(spy).toHaveBeenCalled()
  })
  
  it('应该响应 Cmd+Shift+F 快捷键 (Mac)', async () => {
    const spy = vi.spyOn(wrapper.vm, 'handleAutoFormat')
    
    // 模拟按键事件
    const event = new KeyboardEvent('keydown', {
      key: 'F',
      metaKey: true,
      shiftKey: true,
      bubbles: true
    })
    
    document.dispatchEvent(event)
    await nextTick()
    
    expect(spy).toHaveBeenCalled()
  })
  
  it('应该阻止默认的浏览器搜索行为', async () => {
    const event = new KeyboardEvent('keydown', {
      key: 'F',
      ctrlKey: true,
      shiftKey: true,
      bubbles: true
    })
    
    const preventDefaultSpy = vi.spyOn(event, 'preventDefault')
    
    document.dispatchEvent(event)
    await nextTick()
    
    expect(preventDefaultSpy).toHaveBeenCalled()
  })
})
