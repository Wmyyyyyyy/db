import { describe, it, expect, beforeEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useAdminStore } from '../src/stores/admin'

/**
 * Admin Store 单元测试
 * 覆盖 Token 模式和 Cookie 模式下的认证逻辑
 */
describe('adminStore', () => {
  beforeEach(() => {
    // 每个测试前重置 Pinia 状态
    setActivePinia(createPinia())
    // 清除本地存储
    localStorage.clear()
    // 重置环境变量模拟
    vi.unstubAllEnvs()
  })

  it('应该在默认模式下正确初始化', () => {
    const store = useAdminStore()
    expect(store.token).toBe('')
    expect(store.isAuthenticated).toBe(false)
    expect(store.adminUser).toBeNull()
  })

  it('应该在 token 模式下正确处理登录流', () => {
    // 模拟 VITE_AUTH_MODE 为 token
    vi.stubEnv('VITE_AUTH_MODE', 'token')
    
    // 重新获取 store 以应用新的环境变量
    const store = useAdminStore()
    
    // 测试设置 Token
    const testToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
    store.setToken(testToken)
    
    expect(store.token).toBe(testToken)
    // token 模式下应持久化到 localStorage
    expect(localStorage.getItem('admin_token')).toBe(testToken)
    expect(store.isAuthenticated).toBe(true)
    
    // 测试退出登录
    store.logout()
    expect(store.token).toBe('')
    expect(localStorage.getItem('admin_token')).toBeNull()
    expect(store.isAuthenticated).toBe(false)
  })

  it('应该在 cookie 模式下正确处理认证逻辑', () => {
    // 模拟 VITE_AUTH_MODE 为 cookie
    vi.stubEnv('VITE_AUTH_MODE', 'cookie')
    
    const store = useAdminStore()
    
    // 在 cookie 模式下，setToken 不应起作用（不应持久化到 localStorage）
    const testToken = 'secret-token'
    store.setToken(testToken)
    expect(store.token).toBe('') 
    expect(localStorage.getItem('admin_token')).toBeNull()
    // 且 isAuthenticated 仍为 false（因为尚未设置用户信息）
    expect(store.isAuthenticated).toBe(false)
    
    // 测试设置用户信息
    const testUser = { username: 'admin', role: 'admin' }
    store.setAdminUser(testUser)
    expect(store.adminUser).toEqual(testUser)
    // cookie 模式下，认证状态取决于用户信息是否存在
    expect(store.isAuthenticated).toBe(true)
    
    // 测试退出登录
    store.logout()
    expect(store.adminUser).toBeNull()
    expect(store.isAuthenticated).toBe(false)
  })

  it('应该能正确识别非管理员角色', () => {
    vi.stubEnv('VITE_AUTH_MODE', 'cookie')
    const store = useAdminStore()
    
    // 设置一个普通用户（非 admin 角色）
    store.setAdminUser({ username: 'user', role: 'user' })
    expect(store.isAuthenticated).toBe(true) // 虽认证但非管理员，这部分校验由路由守卫负责
    expect(store.adminUser.role).toBe('user')
  })
})
