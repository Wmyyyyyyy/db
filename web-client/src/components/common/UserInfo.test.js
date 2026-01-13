import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import UserInfo from './UserInfo.vue'
import UserAvatar from './UserAvatar.vue'
import UserName from './UserName.vue'

describe('UserInfo', () => {
  const mockUser = {
    id: 1,
    username: 'testuser',
    nickname: '测试用户',
    avatar_url: '/test-avatar.jpg',
    bio: '这是一段简介'
  }

  it('renders user avatar and name', () => {
    const wrapper = mount(UserInfo, {
      props: {
        user: mockUser
      }
    })

    expect(wrapper.findComponent(UserAvatar).exists()).toBe(true)
    expect(wrapper.findComponent(UserName).exists()).toBe(true)
  })

  it('applies correct layout class', () => {
    const wrapper = mount(UserInfo, {
      props: {
        user: mockUser,
        layout: 'vertical'
      }
    })

    expect(wrapper.classes()).toContain('flex-col')
  })

  it('emits click event when clickable', async () => {
    const wrapper = mount(UserInfo, {
      props: {
        user: mockUser,
        clickable: true
      }
    })

    await wrapper.trigger('click')
    expect(wrapper.emitted('click')).toBeTruthy()
    expect(wrapper.emitted('click')[0]).toEqual([mockUser])
  })

  it('renders extra slot content', () => {
    const wrapper = mount(UserInfo, {
      props: {
        user: mockUser
      },
      slots: {
        extra: '<p class="bio">用户简介</p>'
      }
    })

    expect(wrapper.find('.bio').text()).toBe('用户简介')
  })

  it('renders actions slot content', () => {
    const wrapper = mount(UserInfo, {
      props: {
        user: mockUser
      },
      slots: {
        actions: '<button class="follow-btn">关注</button>'
      }
    })

    expect(wrapper.find('.follow-btn').exists()).toBe(true)
  })
})
