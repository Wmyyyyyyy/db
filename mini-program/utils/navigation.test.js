/**
 * Navigation 工具函数单元测试
 */

const { expect } = require('chai')
const sinon = require('sinon')

// 模拟微信小程序环境
global.wx = {
  navigateTo: sinon.stub(),
  redirectTo: sinon.stub(),
  navigateBack: sinon.stub(),
  switchTab: sinon.stub(),
  preloadPage: sinon.stub(),
  showToast: sinon.stub()
}

// 模拟getCurrentPages
global.getCurrentPages = sinon.stub().returns([
  { route: 'pages/index/index' },
  { route: 'subpages/blog/detail/detail' }
])

// 引入工具函数
const navigation = require('./navigation.js')

describe('Navigation Utils', () => {
  beforeEach(() => {
    // 重置所有 stub
    sinon.resetHistory()
  })

  afterEach(() => {
    sinon.restore()
  })

  describe('navigateToDetail', () => {
    it('应该正确跳转到博客详情页', () => {
      navigation.navigateToDetail('blog', 123)
      
      expect(wx.navigateTo.calledOnce).to.be.true
      const args = wx.navigateTo.getCall(0).args[0]
      expect(args.url).to.include('/subpages/blog/detail/detail')
      expect(args.url).to.include('id=123')
    })

    it('应该正确跳转到问答详情页', () => {
      navigation.navigateToDetail('question', 456)
      
      expect(wx.navigateTo.calledOnce).to.be.true
      const args = wx.navigateTo.getCall(0).args[0]
      expect(args.url).to.include('/subpages/qa/detail/detail')
      expect(args.url).to.include('id=456')
    })

    it('应该正确跳转到专栏详情页', () => {
      navigation.navigateToDetail('column', 789)
      
      expect(wx.navigateTo.calledOnce).to.be.true
      const args = wx.navigateTo.getCall(0).args[0]
      expect(args.url).to.include('/subpages/column/detail/detail')
      expect(args.url).to.include('id=789')
    })

    it('应该正确跳转到动态详情页', () => {
      navigation.navigateToDetail('dynamic', 101)
      
      expect(wx.navigateTo.calledOnce).to.be.true
      const args = wx.navigateTo.getCall(0).args[0]
      expect(args.url).to.include('/subpages/dynamic/detail/detail')
      expect(args.url).to.include('id=101')
    })

    it('应该正确跳转到用户主页', () => {
      navigation.navigateToDetail('user', 202)
      
      expect(wx.navigateTo.calledOnce).to.be.true
      const args = wx.navigateTo.getCall(0).args[0]
      expect(args.url).to.include('/subpages/user/profile/profile')
      expect(args.url).to.include('id=202')
    })

    it('应该处理额外数据参数', () => {
      const extraData = {
        source: 'homepage',
        category: 'tech'
      }
      
      navigation.navigateToDetail('blog', 123, extraData)
      
      const args = wx.navigateTo.getCall(0).args[0]
      expect(args.url).to.include('source=homepage')
      expect(args.url).to.include('category=tech')
    })

    it('应该支持重定向选项', () => {
      const options = { redirect: true }
      
      navigation.navigateToDetail('blog', 123, {}, options)
      
      expect(wx.redirectTo.calledOnce).to.be.true
      expect(wx.navigateTo.called).to.be.false
    })

    it('应该处理无效类型', () => {
      navigation.navigateToDetail('invalid', 123)
      
      expect(wx.navigateTo.called).to.be.false
      expect(wx.redirectTo.called).to.be.false
    })

    it('应该处理空参数', () => {
      navigation.navigateToDetail('', 123)
      navigation.navigateToDetail('blog', '')
      navigation.navigateToDetail('blog', null)
      
      expect(wx.navigateTo.called).to.be.false
    })
  })

  describe('具体类型导航函数', () => {
    it('navigateToBlogDetail 应该调用 navigateToDetail', () => {
      const navigateToDetailSpy = sinon.spy(navigation, 'navigateToDetail')
      
      navigation.navigateToBlogDetail(123)
      
      expect(navigateToDetailSpy.calledWith('blog', 123)).to.be.true
    })

    it('navigateToQuestionDetail 应该调用 navigateToDetail', () => {
      const navigateToDetailSpy = sinon.spy(navigation, 'navigateToDetail')
      
      navigation.navigateToQuestionDetail(456)
      
      expect(navigateToDetailSpy.calledWith('question', 456)).to.be.true
    })

    it('navigateToColumnDetail 应该调用 navigateToDetail', () => {
      const navigateToDetailSpy = sinon.spy(navigation, 'navigateToDetail')
      
      navigation.navigateToColumnDetail(789)
      
      expect(navigateToDetailSpy.calledWith('column', 789)).to.be.true
    })

    it('navigateToDynamicDetail 应该调用 navigateToDetail', () => {
      const navigateToDetailSpy = sinon.spy(navigation, 'navigateToDetail')
      
      navigation.navigateToDynamicDetail(101)
      
      expect(navigateToDetailSpy.calledWith('dynamic', 101)).to.be.true
    })

    it('navigateToUserProfile 应该调用 navigateToDetail', () => {
      const navigateToDetailSpy = sinon.spy(navigation, 'navigateToDetail')
      
      navigation.navigateToUserProfile(202)
      
      expect(navigateToDetailSpy.calledWith('user', 202)).to.be.true
    })
  })

  describe('navigateToItemDetail', () => {
    it('应该根据博客对象自动跳转', () => {
      const blogItem = {
        id: 123,
        title: 'Test Blog',
        content_markdown: 'Content'
      }
      
      navigation.navigateToItemDetail(blogItem)
      
      expect(wx.navigateTo.calledOnce).to.be.true
      const args = wx.navigateTo.getCall(0).args[0]
      expect(args.url).to.include('/subpages/blog/detail/detail')
    })

    it('应该根据问题对象自动跳转', () => {
      const questionItem = {
        id: 456,
        title: 'Test Question',
        answers_count: 5
      }
      
      navigation.navigateToItemDetail(questionItem)
      
      expect(wx.navigateTo.calledOnce).to.be.true
      const args = wx.navigateTo.getCall(0).args[0]
      expect(args.url).to.include('/subpages/qa/detail/detail')
    })

    it('应该根据专栏对象自动跳转', () => {
      const columnItem = {
        id: 789,
        description: 'Test Column',
        posts_count: 10
      }
      
      navigation.navigateToItemDetail(columnItem)
      
      expect(wx.navigateTo.calledOnce).to.be.true
      const args = wx.navigateTo.getCall(0).args[0]
      expect(args.url).to.include('/subpages/column/detail/detail')
    })

    it('应该根据动态对象自动跳转', () => {
      const dynamicItem = {
        id: 101,
        content: 'Test Dynamic',
        images: ['image1.jpg']
      }
      
      navigation.navigateToItemDetail(dynamicItem)
      
      expect(wx.navigateTo.calledOnce).to.be.true
      const args = wx.navigateTo.getCall(0).args[0]
      expect(args.url).to.include('/subpages/dynamic/detail/detail')
    })

    it('应该根据用户对象自动跳转', () => {
      const userItem = {
        id: 202,
        username: 'testuser',
        email: 'test@example.com'
      }
      
      navigation.navigateToItemDetail(userItem)
      
      expect(wx.navigateTo.calledOnce).to.be.true
      const args = wx.navigateTo.getCall(0).args[0]
      expect(args.url).to.include('/subpages/user/profile/profile')
    })

    it('应该使用明确的类型字段', () => {
      const item = {
        id: 123,
        content_type: 'blog',
        title: 'Test'
      }
      
      navigation.navigateToItemDetail(item)
      
      expect(wx.navigateTo.calledOnce).to.be.true
      const args = wx.navigateTo.getCall(0).args[0]
      expect(args.url).to.include('/subpages/blog/detail/detail')
    })

    it('应该处理空对象', () => {
      navigation.navigateToItemDetail(null)
      navigation.navigateToItemDetail({})
      navigation.navigateToItemDetail({ title: 'No ID' })
      
      expect(wx.navigateTo.called).to.be.false
    })

    it('应该处理无法推断类型的对象', () => {
      const unknownItem = {
        id: 123,
        someField: 'value'
      }
      
      navigation.navigateToItemDetail(unknownItem)
      
      expect(wx.navigateTo.called).to.be.false
    })
  })

  describe('其他导航函数', () => {
    it('navigateBack 应该返回上一页', () => {
      navigation.navigateBack()
      
      expect(wx.navigateBack.calledWith({ delta: 1 })).to.be.true
    })

    it('navigateBack 应该支持自定义层数', () => {
      navigation.navigateBack(3)
      
      expect(wx.navigateBack.calledWith({ delta: 3 })).to.be.true
    })

    it('navigateBack 失败时应该跳转到首页', () => {
      wx.navigateBack.callsArgWith(0, { fail: true })
      
      navigation.navigateBack()
      
      expect(wx.switchTab.calledWith({ url: '/pages/index/index' })).to.be.true
    })

    it('navigateToHome 应该跳转到首页', () => {
      navigation.navigateToHome()
      
      expect(wx.switchTab.calledWith({ url: '/pages/index/index' })).to.be.true
    })

    it('navigateToSearch 应该跳转到搜索页', () => {
      navigation.navigateToSearch('keyword', 'blog')
      
      expect(wx.navigateTo.calledOnce).to.be.true
      const args = wx.navigateTo.getCall(0).args[0]
      expect(args.url).to.include('/pages/search/search')
      expect(args.url).to.include('q=keyword')
      expect(args.url).to.include('type=blog')
    })

    it('navigateToLogin 应该跳转到登录页', () => {
      navigation.navigateToLogin()
      
      expect(wx.navigateTo.calledWith({ url: '/pages/auth/login/login' })).to.be.true
    })

    it('navigateToPublish 应该跳转到发布页', () => {
      navigation.navigateToPublish('blog')
      
      expect(wx.navigateTo.calledOnce).to.be.true
      const args = wx.navigateTo.getCall(0).args[0]
      expect(args.url).to.include('/subpages/blog/publish/publish')
    })

    it('navigateToPublish 应该处理无效类型', () => {
      navigation.navigateToPublish('invalid')
      
      expect(wx.navigateTo.called).to.be.false
    })
  })

  describe('工具函数', () => {
    it('preloadPage 应该预加载页面', () => {
      navigation.preloadPage('blog', 123)
      
      expect(wx.preloadPage.calledOnce).to.be.true
      const args = wx.preloadPage.getCall(0).args[0]
      expect(args.url).to.include('/subpages/blog/detail/detail?id=123')
    })

    it('getCurrentPagePath 应该返回当前页面路径', () => {
      const path = navigation.getCurrentPagePath()
      
      expect(path).to.equal('subpages/blog/detail/detail')
    })

    it('isDetailPage 应该检查是否为详情页', () => {
      expect(navigation.isDetailPage()).to.be.true
      
      // 模拟非详情页
      getCurrentPages.returns([{ route: 'pages/index/index' }])
      expect(navigation.isDetailPage()).to.be.false
    })

    it('getDetailPath 应该返回正确的详情页路径', () => {
      expect(navigation.getDetailPath('blog', 123)).to.equal('/subpages/blog/detail/detail?id=123')
      expect(navigation.getDetailPath('question', 456)).to.equal('/subpages/qa/detail/detail?id=456')
      expect(navigation.getDetailPath('invalid', 123)).to.equal('/pages/index/index?id=123')
    })

    it('getTypeDisplayName 应该返回正确的显示名称', () => {
      expect(navigation.getTypeDisplayName('blog')).to.equal('博客')
      expect(navigation.getTypeDisplayName('question')).to.equal('问题')
      expect(navigation.getTypeDisplayName('column')).to.equal('专栏')
      expect(navigation.getTypeDisplayName('dynamic')).to.equal('动态')
      expect(navigation.getTypeDisplayName('user')).to.equal('用户')
      expect(navigation.getTypeDisplayName('unknown')).to.equal('内容')
    })
  })

  describe('分享配置', () => {
    it('generateShareConfig 应该生成正确的分享配置', () => {
      const item = {
        id: 123,
        title: 'Test Blog',
        content_type: 'blog',
        cover_image: 'cover.jpg',
        user: {
          username: 'testuser'
        }
      }
      
      const config = navigation.generateShareConfig(item)
      
      expect(config.title).to.equal('Test Blog')
      expect(config.path).to.include('/subpages/blog/detail/detail?id=123')
      expect(config.imageUrl).to.equal('cover.jpg')
    })

    it('generateShareConfig 应该处理空对象', () => {
      const config = navigation.generateShareConfig(null)
      
      expect(config.title).to.equal('静心启慧 - 传统文化社区')
      expect(config.path).to.equal('/pages/index/index')
    })

    it('generateShareConfig 应该使用用户头像作为默认图片', () => {
      const item = {
        id: 123,
        title: 'Test',
        user: {
          username: 'testuser',
          avatar: 'avatar.jpg'
        }
      }
      
      const config = navigation.generateShareConfig(item)
      
      expect(config.imageUrl).to.equal('avatar.jpg')
    })
  })

  describe('错误处理', () => {
    it('应该处理导航失败', () => {
      wx.navigateTo.callsArgWith(0, { fail: new Error('Navigation failed') })
      
      navigation.navigateToDetail('blog', 123)
      
      expect(wx.showToast.calledOnce).to.be.true
      const args = wx.showToast.getCall(0).args[0]
      expect(args.title).to.equal('页面跳转失败')
      expect(args.icon).to.equal('none')
    })

    it('应该处理自定义失败回调', () => {
      const failCallback = sinon.stub()
      wx.navigateTo.callsArgWith(0, { fail: new Error('Navigation failed') })
      
      navigation.navigateToDetail('blog', 123, {}, { fail: failCallback })
      
      expect(failCallback.calledOnce).to.be.true
      expect(wx.showToast.called).to.be.false
    })

    it('应该处理getCurrentPages异常', () => {
      getCurrentPages.throws(new Error('getCurrentPages failed'))
      
      expect(() => {
        navigation.getCurrentPagePath()
      }).to.not.throw()
      
      expect(navigation.getCurrentPagePath()).to.equal('')
    })
  })
})