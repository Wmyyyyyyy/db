import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useUserStore } from '@/stores/user'

describe('user.js - 用户状态管理', () => {
  let pinia

  beforeEach(() => {
    pinia = createPinia()
    setActivePinia(pinia)
  })

  afterEach(() => {
    pinia = null
  })

  describe('initial state', () => {
    it('应该初始化为空状态', () => {
      const store = useUserStore()

      expect(store.profile).toBeNull()
      expect(store.stats).toEqual({
        post_count: 0,
        follower_count: 0,
        following_count: 0,
      })
    })
  })

  describe('setProfile', () => {
    it('应该设置用户资料', () => {
      const store = useUserStore()
      const profileData = {
        id: 1,
        username: 'testuser',
        email: 'test@example.com',
        avatar: 'avatar.jpg',
      }

      store.setProfile(profileData)

      expect(store.profile).toEqual(profileData)
    })

    it('应该更新现有资料', () => {
      const store = useUserStore()
      store.setProfile({ id: 1, username: 'old' })

      store.setProfile({ id: 1, username: 'new' })

      expect(store.profile.username).toBe('new')
    })
  })

  describe('setStats', () => {
    it('应该设置用户统计信息', () => {
      const store = useUserStore()
      const statsData = {
        post_count: 10,
        follower_count: 5,
        following_count: 3,
      }

      store.setStats(statsData)

      expect(store.stats).toEqual(statsData)
    })

    it('应该更新部分统计信息', () => {
      const store = useUserStore()
      store.setStats({ post_count: 10, follower_count: 5, following_count: 3 })

      store.setStats({ post_count: 20, follower_count: 0, following_count: 0 })

      expect(store.stats.post_count).toBe(20)
      expect(store.stats.follower_count).toBe(0)
      expect(store.stats.following_count).toBe(0)
    })
  })

  describe('clearProfile', () => {
    it('应该清除用户资料和统计信息', () => {
      const store = useUserStore()
      store.setProfile({ id: 1, username: 'test' })
      store.setStats({ post_count: 10, follower_count: 5, following_count: 3 })

      store.clearProfile()

      expect(store.profile).toBeNull()
      expect(store.stats).toEqual({
        post_count: 0,
        follower_count: 0,
        following_count: 0,
      })
    })
  })
})
