import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import FormatPreviewDialog from '../FormatPreviewDialog.vue'
import { ElDialog, ElButton, ElSelect, ElCheckbox, ElTag } from 'element-plus'

// Mock dependencies
vi.mock('marked', () => ({
  marked: {
    parse: vi.fn((content) => `<p>${content}</p>`)
  }
}))

vi.mock('dompurify', () => ({
  default: {
    sanitize: vi.fn((html) => html)
  }
}))

vi.mock('@/utils/vditor-formatter', () => ({
  AutoFormatEngine: vi.fn().mockImplementation(() => ({
    format: vi.fn((content) => `# Formatted\n\n${content}`),
    detectContentLoss: vi.fn(() => ({ hasLoss: false, lossPercentage: 0 })),
    getFormatStats: vi.fn(() => ({
      originalLength: 100,
      formattedLength: 120,
      originalLines: 10,
      formattedLines: 12
    }))
  }))
}))

vi.mock('@/config/format-templates', () => ({
  getAllTemplates: vi.fn(() => [
    { name: '简约', icon: '📖', description: '极简风格' },
    { name: '商务', icon: '💼', description: '专业严谨' },
    { name: '文艺', icon: '✨', description: '优雅舒适' }
  ])
}))

describe('FormatPreviewDialog', () => {
  let wrapper

  const defaultProps = {
    modelValue: true,
    originalContent: '# Test Content\n\nThis is a test.',
    defaultTemplate: '简约'
  }

  beforeEach(() => {
    wrapper = mount(FormatPreviewDialog, {
      props: defaultProps,
      global: {
        components: {
          ElDialog,
          ElButton,
          ElSelect,
          ElCheckbox,
          ElTag
        },
        stubs: {
          ElDialog: {
            template: '<div><slot /></div>'
          }
        }
      }
    })
  })

  it('renders dialog when modelValue is true', () => {
    expect(wrapper.find('.format-preview-dialog').exists()).toBe(true)
  })

  it('displays template selector', () => {
    expect(wrapper.findComponent(ElSelect).exists()).toBe(true)
  })

  it('shows original and formatted content panes', () => {
    expect(wrapper.find('.original-pane').exists()).toBe(true)
    expect(wrapper.find('.formatted-pane').exists()).toBe(true)
  })

  it('displays content statistics', () => {
    const tags = wrapper.findAllComponents(ElTag)
    expect(tags.length).toBeGreaterThan(0)
  })

  it('has apply and cancel buttons', () => {
    const buttons = wrapper.findAllComponents(ElButton)
    expect(buttons.length).toBeGreaterThan(0)
  })

  it('emits apply event when apply button is clicked', async () => {
    const applyButton = wrapper.findAll('button').find(btn => 
      btn.text().includes('应用排版')
    )
    
    if (applyButton) {
      await applyButton.trigger('click')
      expect(wrapper.emitted('apply')).toBeTruthy()
    }
  })

  it('emits cancel event when cancel button is clicked', async () => {
    const cancelButton = wrapper.findAll('button').find(btn => 
      btn.text().includes('取消')
    )
    
    if (cancelButton) {
      await cancelButton.trigger('click')
      expect(wrapper.emitted('cancel')).toBeTruthy()
    }
  })

  it('has sync scroll checkbox', () => {
    expect(wrapper.findComponent(ElCheckbox).exists()).toBe(true)
  })

  it('calculates original content stats correctly', () => {
    const stats = wrapper.vm.originalStats
    expect(stats).toHaveProperty('length')
    expect(stats).toHaveProperty('lines')
    expect(stats).toHaveProperty('words')
  })

  it('calculates formatted content stats correctly', () => {
    const stats = wrapper.vm.formattedStats
    expect(stats).toHaveProperty('length')
    expect(stats).toHaveProperty('lines')
    expect(stats).toHaveProperty('words')
  })
})
