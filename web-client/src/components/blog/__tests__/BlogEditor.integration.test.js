import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import BlogEditor from '../BlogEditor.vue'
import { ElMessage } from 'element-plus'

vi.mock('element-plus', () => ({
  ElMessage: {
    warning: vi.fn(),
    success: vi.fn(),
    error: vi.fn(),
  },
}))

vi.mock('vditor', () => ({
  default: class MockVditor {
    constructor(element, options) {
      this.element = element
      this.options = options
      this.value = ''

      setTimeout(() => {
        if (this.options.after) this.options.after()
      }, 0)
    }

    getValue() {
      return this.value
    }

    setValue(value) {
      this.value = value
      if (this.options.input) this.options.input(value)
    }

    getHTML() {
      return `<p>${this.value}</p>`
    }

    insertValue(value) {
      this.value += value
    }

    destroy() {}
  },
}))

vi.mock('@/api/upload', () => ({
  uploadApi: {
    uploadImage: vi.fn(),
  },
}))

const FormatPreviewDialogStub = {
  name: 'FormatPreviewDialog',
  props: ['modelValue', 'originalContent'],
  emits: ['update:modelValue', 'apply', 'cancel'],
  template: `
    <div
      class="format-preview-dialog-stub"
      :data-open="modelValue ? '1' : '0'"
      :data-original="originalContent"
    >
      <button
        class="emit-apply"
        @click="$emit('apply', { formatted: '## formatted result', template: '简约' })"
      >
        apply
      </button>
      <button class="emit-cancel" @click="$emit('cancel')">cancel</button>
    </div>
  `,
}

async function waitEditorReady() {
  await new Promise(resolve => setTimeout(resolve, 0))
  await nextTick()
}

describe('BlogEditor integration', () => {
  let wrapper

  beforeEach(async () => {
    vi.clearAllMocks()

    wrapper = mount(BlogEditor, {
      props: {
        modelValue: '',
        height: '500px',
      },
      global: {
        stubs: {
          FormatPreviewDialog: FormatPreviewDialogStub,
        },
      },
    })

    await waitEditorReady()
  })

  afterEach(() => {
    if (wrapper) wrapper.unmount()
  })

  it('renders editor container', () => {
    expect(wrapper.find('.blog-editor').exists()).toBe(true)
    expect(wrapper.find('.vditor-container').exists()).toBe(true)
  })

  it('exposes core public methods', () => {
    expect(typeof wrapper.vm.getValue).toBe('function')
    expect(typeof wrapper.vm.setValue).toBe('function')
    expect(typeof wrapper.vm.handleAutoFormat).toBe('function')
  })

  it('shows warning when auto format runs on empty content', () => {
    wrapper.vm.setValue('')
    wrapper.vm.handleAutoFormat()

    expect(ElMessage.warning).toHaveBeenCalledWith('编辑器内容为空，无需排版')
  })

  it('opens preview dialog with original content', async () => {
    const content = '# Title\n\nThis is content.'
    wrapper.vm.setValue(content)
    await nextTick()

    wrapper.vm.handleAutoFormat()
    await nextTick()

    const dialog = wrapper.find('.format-preview-dialog-stub')
    expect(dialog.attributes('data-open')).toBe('1')
    expect(dialog.attributes('data-original')).toBe(content)
  })

  it('applies formatted content when dialog emits apply', async () => {
    wrapper.vm.setValue('# Input')
    wrapper.vm.handleAutoFormat()
    await nextTick()

    await wrapper.find('.emit-apply').trigger('click')
    await nextTick()

    const dialog = wrapper.find('.format-preview-dialog-stub')
    expect(wrapper.vm.getValue()).toBe('## formatted result')
    expect(dialog.attributes('data-open')).toBe('0')
    expect(ElMessage.success).toHaveBeenCalled()
  })

  it('closes preview dialog when dialog emits cancel', async () => {
    wrapper.vm.setValue('# Input')
    wrapper.vm.handleAutoFormat()
    await nextTick()

    await wrapper.find('.emit-cancel').trigger('click')
    await nextTick()

    const dialog = wrapper.find('.format-preview-dialog-stub')
    expect(dialog.attributes('data-open')).toBe('0')
  })
})

describe('BlogEditor keyboard shortcuts', () => {
  let wrapper

  beforeEach(async () => {
    vi.clearAllMocks()

    wrapper = mount(BlogEditor, {
      props: {
        modelValue: '# Shortcut seed',
        height: '500px',
      },
      global: {
        stubs: {
          FormatPreviewDialog: FormatPreviewDialogStub,
        },
      },
    })

    await waitEditorReady()
    wrapper.vm.setValue('# Shortcut seed')
    await nextTick()
  })

  afterEach(() => {
    if (wrapper) wrapper.unmount()
  })

  it('handles Ctrl+Shift+F and prevents default', async () => {
    const event = new KeyboardEvent('keydown', {
      key: 'F',
      ctrlKey: true,
      shiftKey: true,
      bubbles: true,
    })
    const preventDefaultSpy = vi.spyOn(event, 'preventDefault')

    document.dispatchEvent(event)
    await nextTick()

    expect(preventDefaultSpy).toHaveBeenCalled()
    expect(wrapper.find('.format-preview-dialog-stub').attributes('data-open')).toBe('1')
  })

  it('handles Cmd+Shift+F and prevents default', async () => {
    const event = new KeyboardEvent('keydown', {
      key: 'F',
      metaKey: true,
      shiftKey: true,
      bubbles: true,
    })
    const preventDefaultSpy = vi.spyOn(event, 'preventDefault')

    document.dispatchEvent(event)
    await nextTick()

    expect(preventDefaultSpy).toHaveBeenCalled()
    expect(wrapper.find('.format-preview-dialog-stub').attributes('data-open')).toBe('1')
  })
})

