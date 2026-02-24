import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import FormatPreviewDialog from '../FormatPreviewDialog.vue'
import { ElMessage } from 'element-plus'

vi.mock('element-plus', () => ({
  ElMessage: {
    success: vi.fn(),
    warning: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}))

vi.mock('marked', () => ({
  marked: {
    parse: vi.fn(content => `<p>${content}</p>`),
  },
}))

vi.mock('dompurify', () => ({
  default: {
    sanitize: vi.fn(html => html),
  },
}))

const formatSpy = vi.fn(content => `# formatted\n\n${content}`)
const detectContentLossSpy = vi.fn(() => ({ hasLoss: false, lossPercentage: 0 }))
const getFormatStatsSpy = vi.fn(() => ({
  originalLength: 10,
  formattedLength: 20,
  originalLines: 2,
  formattedLines: 4,
}))

vi.mock('@/utils/vditor-formatter', () => ({
  AutoFormatEngine: vi.fn(function AutoFormatEngineMock() {
    this.format = formatSpy
    this.detectContentLoss = detectContentLossSpy
    this.getFormatStats = getFormatStatsSpy
  }),
}))

vi.mock('@/config/format-templates', () => ({
  getAllTemplates: vi.fn(() => [
    { name: '简约', icon: 'A', config: {} },
    { name: '商务', icon: 'B', config: {} },
    { name: '文艺', icon: 'C', config: {} },
  ]),
}))

const ElDialogStub = {
  name: 'ElDialog',
  props: ['modelValue'],
  emits: ['update:modelValue', 'close', 'opened'],
  template: '<div class="format-preview-dialog"><slot /><slot name="footer" /></div>',
}

const ElButtonStub = {
  name: 'ElButton',
  emits: ['click'],
  template: '<button class="el-button-stub" @click="$emit(\'click\')"><slot /></button>',
}

const ElCheckboxStub = {
  name: 'ElCheckbox',
  props: ['modelValue'],
  emits: ['update:modelValue'],
  template:
    '<label class="el-checkbox-stub"><input type="checkbox" :checked="modelValue" @change="$emit(\'update:modelValue\', $event.target.checked)" /><slot /></label>',
}

const ElSelectStub = {
  name: 'ElSelect',
  props: ['modelValue'],
  emits: ['update:modelValue', 'change'],
  template:
    '<select class="el-select-stub" @change="$emit(\'change\', $event.target.value)"><slot /></select>',
}

const ElOptionStub = {
  name: 'ElOption',
  template: '<option class="el-option-stub"><slot /></option>',
}

const ElTagStub = {
  name: 'ElTag',
  template: '<span class="el-tag-stub"><slot /></span>',
}

const ElTooltipStub = {
  name: 'ElTooltip',
  template: '<div class="el-tooltip-stub"><slot /></div>',
}

function unwrapComputed(maybeRef) {
  return maybeRef && typeof maybeRef === 'object' && 'value' in maybeRef ? maybeRef.value : maybeRef
}

describe('FormatPreviewDialog', () => {
  let wrapper

  beforeEach(async () => {
    vi.clearAllMocks()

    wrapper = mount(FormatPreviewDialog, {
      props: {
        modelValue: false,
        originalContent: '# Test Content\n\nThis is a test.',
        defaultTemplate: '简约',
      },
      global: {
        stubs: {
          'el-dialog': ElDialogStub,
          'el-button': ElButtonStub,
          'el-checkbox': ElCheckboxStub,
          'el-select': ElSelectStub,
          'el-option': ElOptionStub,
          'el-tag': ElTagStub,
          'el-tooltip': ElTooltipStub,
        },
      },
    })

    await wrapper.setProps({ modelValue: true })
    await nextTick()
  })

  it('renders dialog with preview panes', () => {
    expect(wrapper.find('.format-preview-dialog').exists()).toBe(true)
    expect(wrapper.find('.original-pane').exists()).toBe(true)
    expect(wrapper.find('.formatted-pane').exists()).toBe(true)
  })

  it('initializes preview formatting after opening', () => {
    expect(formatSpy).toHaveBeenCalledTimes(1)
    expect(formatSpy).toHaveBeenCalledWith('# Test Content\n\nThis is a test.')
  })

  it('renders template selector and stats tags', () => {
    expect(wrapper.find('.el-select-stub').exists()).toBe(true)
    expect(wrapper.findAll('.el-tag-stub').length).toBeGreaterThan(0)
  })

  it('computes original/formatted stats', () => {
    const state = wrapper.vm.$.setupState
    const originalStats = unwrapComputed(state.originalStats)
    const formattedStats = unwrapComputed(state.formattedStats)

    expect(originalStats.length).toBeGreaterThan(0)
    expect(originalStats.lines).toBeGreaterThan(0)
    expect(formattedStats.length).toBeGreaterThan(0)
    expect(formattedStats.lines).toBeGreaterThan(0)
  })

  it('emits apply when handleApply is called', async () => {
    await wrapper.vm.$.setupState.handleApply()
    await nextTick()

    const events = wrapper.emitted('apply')
    expect(events).toBeTruthy()
    expect(events[0][0].formatted).toContain('# formatted')
  })

  it('emits cancel when handleCancel is called', async () => {
    wrapper.vm.$.setupState.handleCancel()
    await nextTick()

    expect(wrapper.emitted('cancel')).toBeTruthy()
  })

  it('supports sync scroll toggle control', () => {
    expect(wrapper.find('.el-checkbox-stub').exists()).toBe(true)
  })

  it('shows info message if apply has no changes', async () => {
    const state = wrapper.vm.$.setupState
    state.hasChanges = false
    await state.handleApply()

    expect(ElMessage.info).toHaveBeenCalled()
  })
})
