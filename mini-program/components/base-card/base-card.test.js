/**
 * BaseCard 组件单元测试
 */

const { expect } = require('chai')
const sinon = require('sinon')

// 模拟微信小程序环境
global.wx = {
  navigateTo: sinon.stub(),
  setClipboardData: sinon.stub(),
  showToast: sinon.stub()
}

// 模拟组件环境
global.Component = (options) => {
  return {
    properties: options.properties,
    data: options.data,
    methods: options.methods,
    lifetimes: options.lifetimes,
    setData: sinon.stub(),
    triggerEvent: sinon.stub()
  }
}

// 模拟工具函数
const mockNavigation = {
  navigateToItemDetail: sinon.stub(),
  navigateToUserProfile: sinon.stub(),
  generateShareConfig: sinon.stub().returns({
    title: 'Test Title',
    path: '/test/path'
  })
}

const mockFormatter = {
  formatItem: sinon.stub().returns({
    id: 1,
    title: 'Test Title',
    contentType: 'blog',
    author: {
      id: 1,
      username: 'testuser'
    },
    likeCount: 10,
    commentCount: 5,
    isLiked: false
  })
}

// 模拟require
const originalRequire = require
require = (path) => {
  if (path === '../../utils/navigation') {
    return mockNavigation
  }
  if (path === '../../utils/data-formatter') {
    return mockFormatter
  }
  return originalRequire(path)
}

// 引入组件
const BaseCardComponent = require('./base-card.js')

describe('BaseCard Component', () => {
  let component
  let mockSetData
  let mockTriggerEvent

  beforeEach(() => {
    // 重置所有 stub
    sinon.resetHistory()
    
    // 创建组件实例
    component = BaseCardComponent
    mockSetData = sinon.stub()
    mockTriggerEvent = sinon.stub()
    
    // 模拟组件方法
    component.setData = mockSetData
    component.triggerEvent = mockTriggerEvent
    component.properties = {
      item: {
        id: 1,
        title: 'Test Blog',
        content: 'Test content',
        author: {
          id: 1,
          username: 'testuser'
        }
      },
      cardClass: '',
      showHeader: true,
      showFooter: true,
      showMenu: false,
      showCover: true,
      showTags: true,
      showActions: true,
      showTypeLabel: false,
      showLikeButton: true,
      showCommentButton: true,
      showShareButton: true,
      avatarSize: '80rpx',
      coverHeight: '300rpx',
      maxImages: 3,
      maxTags: 3,
      clickable: true
    }
    component.data = {
      formattedItem: {},
      typeDisplayName: ''
    }
  })

  afterEach(() => {
    sinon.restore()
  })

  describe('初始化', () => {
    it('应该正确处理数据项', () => {
      const testItem = {
        id: 1,
        title: 'Test Blog',
        content: 'Test content'
      }
      
      component.properties.item = testItem
      component.methods.processItem.call(component)
      
      // 验证调用了格式化函数
      expect(mockFormatter.formatItem.calledWith(testItem)).to.be.true
      
      // 验证设置了数据
      expect(mockSetData.calledOnce).to.be.true
    })

    it('应该处理空数据项', () => {
      component.properties.item = null
      component.methods.processItem.call(component)
      
      // 不应该调用格式化函数
      expect(mockFormatter.formatItem.called).to.be.false
      
      // 不应该设置数据
      expect(mockSetData.called).to.be.false
    })

    it('应该处理没有ID的数据项', () => {
      component.properties.item = { title: 'Test' }
      component.methods.processItem.call(component)
      
      // 不应该调用格式化函数
      expect(mockFormatter.formatItem.called).to.be.false
    })
  })

  describe('类型显示名称', () => {
    it('应该返回正确的类型显示名称', () => {
      expect(component.methods.getTypeDisplayName.call(component, 'blog')).to.equal('博客')
      expect(component.methods.getTypeDisplayName.call(component, 'question')).to.equal('问题')
      expect(component.methods.getTypeDisplayName.call(component, 'column')).to.equal('专栏')
      expect(component.methods.getTypeDisplayName.call(component, 'dynamic')).to.equal('动态')
      expect(component.methods.getTypeDisplayName.call(component, 'user')).to.equal('用户')
      expect(component.methods.getTypeDisplayName.call(component, 'unknown')).to.equal('内容')
    })
  })

  describe('点击事件', () => {
    beforeEach(() => {
      component.data.formattedItem = {
        id: 1,
        title: 'Test Item',
        contentType: 'blog'
      }
    })

    it('应该处理卡片点击事件', () => {
      const mockEvent = {
        stopPropagation: sinon.stub()
      }
      
      component.methods.onCardTap.call(component, mockEvent)
      
      // 验证阻止事件冒泡
      expect(mockEvent.stopPropagation.calledOnce).to.be.true
      
      // 验证调用导航函数
      expect(mockNavigation.navigateToItemDetail.calledOnce).to.be.true
      
      // 验证触发自定义事件
      expect(mockTriggerEvent.calledWith('cardtap')).to.be.true
    })

    it('应该在不可点击时忽略点击', () => {
      component.properties.clickable = false
      const mockEvent = {
        stopPropagation: sinon.stub()
      }
      
      component.methods.onCardTap.call(component, mockEvent)
      
      // 不应该调用导航函数
      expect(mockNavigation.navigateToItemDetail.called).to.be.false
    })

    it('应该处理用户头像点击事件', () => {
      const mockEvent = {
        stopPropagation: sinon.stub(),
        currentTarget: {
          dataset: {
            userId: '123'
          }
        }
      }
      
      component.methods.onUserTap.call(component, mockEvent)
      
      // 验证阻止事件冒泡
      expect(mockEvent.stopPropagation.calledOnce).to.be.true
      
      // 验证调用用户导航函数
      expect(mockNavigation.navigateToUserProfile.calledWith('123')).to.be.true
      
      // 验证触发自定义事件
      expect(mockTriggerEvent.calledWith('usertap')).to.be.true
    })

    it('应该处理菜单点击事件', () => {
      const mockEvent = {
        stopPropagation: sinon.stub()
      }
      
      component.methods.onMenuTap.call(component, mockEvent)
      
      // 验证阻止事件冒泡
      expect(mockEvent.stopPropagation.calledOnce).to.be.true
      
      // 验证触发自定义事件
      expect(mockTriggerEvent.calledWith('menutap')).to.be.true
    })
  })

  describe('交互按钮事件', () => {
    beforeEach(() => {
      component.data.formattedItem = {
        id: 1,
        contentType: 'blog',
        isLiked: false
      }
    })

    it('应该处理点赞按钮点击', () => {
      const mockEvent = {
        stopPropagation: sinon.stub(),
        currentTarget: {
          dataset: {
            id: '1',
            type: 'blog'
          }
        }
      }
      
      component.methods.onLikeTap.call(component, mockEvent)
      
      // 验证阻止事件冒泡
      expect(mockEvent.stopPropagation.calledOnce).to.be.true
      
      // 验证触发自定义事件
      expect(mockTriggerEvent.calledWith('like')).to.be.true
      const eventData = mockTriggerEvent.getCall(0).args[1]
      expect(eventData.id).to.equal('1')
      expect(eventData.type).to.equal('blog')
      expect(eventData.isLiked).to.be.false
    })

    it('应该处理评论按钮点击', () => {
      const mockEvent = {
        stopPropagation: sinon.stub(),
        currentTarget: {
          dataset: {
            id: '1',
            type: 'blog'
          }
        }
      }
      
      component.methods.onCommentTap.call(component, mockEvent)
      
      // 验证触发自定义事件
      expect(mockTriggerEvent.calledWith('comment')).to.be.true
    })

    it('应该处理分享按钮点击', () => {
      const mockEvent = {
        stopPropagation: sinon.stub(),
        currentTarget: {
          dataset: {
            id: '1',
            type: 'blog'
          }
        }
      }
      
      component.methods.onShareTap.call(component, mockEvent)
      
      // 验证调用分享配置生成
      expect(mockNavigation.generateShareConfig.calledOnce).to.be.true
      
      // 验证复制到剪贴板
      expect(wx.setClipboardData.calledOnce).to.be.true
      
      // 验证触发自定义事件
      expect(mockTriggerEvent.calledWith('share')).to.be.true
    })
  })

  describe('状态更新', () => {
    beforeEach(() => {
      component.data.formattedItem = {
        id: 1,
        isLiked: false,
        likeCount: 10
      }
    })

    it('应该更新点赞状态', () => {
      component.methods.updateLikeStatus.call(component, true, 11)
      
      expect(mockSetData.calledOnce).to.be.true
      const setDataArgs = mockSetData.getCall(0).args[0]
      expect(setDataArgs.formattedItem.isLiked).to.be.true
      expect(setDataArgs.formattedItem.likeCount).to.equal(11)
    })

    it('应该更新统计数据', () => {
      const stats = {
        viewCount: 100,
        commentCount: 20
      }
      
      component.methods.updateStats.call(component, stats)
      
      expect(mockSetData.calledOnce).to.be.true
      const setDataArgs = mockSetData.getCall(0).args[0]
      expect(setDataArgs.formattedItem.viewCount).to.equal(100)
      expect(setDataArgs.formattedItem.commentCount).to.equal(20)
    })
  })

  describe('属性观察器', () => {
    it('应该响应item属性变化', () => {
      const processItemSpy = sinon.spy(component.methods, 'processItem')
      
      // 模拟属性变化
      component.methods.onItemChange.call(component)
      
      expect(processItemSpy.calledOnce).to.be.true
    })
  })

  describe('生命周期', () => {
    it('应该在attached时处理数据项', () => {
      const processItemSpy = sinon.spy(component.methods, 'processItem')
      
      // 模拟attached生命周期
      component.lifetimes.attached.call(component)
      
      expect(processItemSpy.calledOnce).to.be.true
    })
  })

  describe('错误处理', () => {
    it('应该处理格式化函数异常', () => {
      mockFormatter.formatItem.throws(new Error('Format error'))
      
      // 不应该抛出异常
      expect(() => {
        component.methods.processItem.call(component)
      }).to.not.throw()
    })

    it('应该处理导航函数异常', () => {
      mockNavigation.navigateToItemDetail.throws(new Error('Navigation error'))
      
      const mockEvent = {
        stopPropagation: sinon.stub()
      }
      
      component.data.formattedItem = { id: 1, contentType: 'blog' }
      
      // 不应该抛出异常
      expect(() => {
        component.methods.onCardTap.call(component, mockEvent)
      }).to.not.throw()
    })
  })
})

// 恢复原始require
require = originalRequire