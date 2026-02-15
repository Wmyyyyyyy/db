import { config } from '@vue/test-utils'
import { vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

config.global.stubs = {
  'el-button': true,
  'el-badge': true,
  'el-drawer': true,
  'el-tabs': true,
  'el-tab-pane': true,
  'el-checkbox': true,
  'el-checkbox-group': true,
  'el-tag': true,
  'el-icon': true,
  'el-skeleton': true,
  'el-empty': true,
  'el-message': true,
  'el-message-box': true,
  'el-notification': true,
  'el-tooltip': true,
  'el-dialog': true,
  'el-form': true,
  'el-form-item': true,
  'el-switch': true,
  'el-radio': true,
  'el-radio-group': true,
  'el-avatar': true,
  'el-pagination': true,
  'el-table': true,
  'el-table-column': true,
  'el-dropdown': true,
  'el-dropdown-menu': true,
  'el-dropdown-item': true,
  'el-menu': true,
  'el-menu-item': true,
  'el-sub-menu': true,
  'el-container': true,
  'el-header': true,
  'el-aside': true,
  'el-main': true,
  'el-card': true,
  'el-row': true,
  'el-col': true,
  'el-statistic': true,
  'el-progress': true,
}

config.global.mocks = {
  $router: {
    push: vi.fn(),
  },
  $route: {
    path: '/',
    params: {},
    query: {},
  },
}

vi.mock('element-plus', () => ({
  ElMessage: {
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
    info: vi.fn(),
  },
  ElMessageBox: {
    confirm: vi.fn().mockResolvedValue(true),
    alert: vi.fn().mockResolvedValue(true),
  },
  ElNotification: {
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
    info: vi.fn(),
  },
}))

vi.mock('@/utils/websocket', () => ({
  default: {
    connect: vi.fn(),
    disconnect: vi.fn(),
    on: vi.fn(),
    off: vi.fn(),
    send: vi.fn(),
    isConnected: vi.fn().mockReturnValue(true),
  },
}))

global.IntersectionObserver = vi.fn().mockImplementation(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
}))

global.localStorage = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
}

global.Notification = vi.fn().mockImplementation(() => ({
  close: vi.fn(),
}))

global.Notification.permission = 'default'
global.Notification.requestPermission = vi.fn().mockResolvedValue('granted')

beforeEach(() => {
  setActivePinia(createPinia())
})
