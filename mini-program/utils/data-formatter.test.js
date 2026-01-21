/**
 * DataFormatter 工具函数单元测试
 */

const { expect } = require('chai')
const sinon = require('sinon')

// 模拟image工具
const mockImageUtils = {
  getUserAvatarUrl: sinon.stub().returns('/default-avatar.png'),
  getImageUrl: sinon.stub().callsFake((url) => url || '/default-image.png')
}

// 模拟require
const originalRequire = require
require = (path) => {
  if (path === './image') {
    return mockImageUtils
  }
  return originalRequire(path)
}

// 引入工具函数
const formatter = require('./data-formatter.js')

describe('DataFormatter Utils', () => {
  beforeEach(() => {
    // 重置所有 stub
    sinon.resetHistory()
  })

  afterEach(() => {
    sinon.restore()
  })

  describe('formatTime', () => {
    it('应该格式化相对时间', () => {
      const now = new Date()
      const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000)
      
      expect(formatter.formatTime(oneHourAgo.toISOString())).to.equal('1小时前')
    })

    it('应该格式化绝对时间', () => {
      const date = new Date('2024-01-15T10:30:00Z')
      const result = formatter.formatTime(date.toISOString(), 'absolute')
      
      expect(result).to.match(/2024-01-15 \d{2}:\d{2}/)
    })

    it('应该格式化短时间', () => {
      const date = new Date('2024-01-15T10:30:00Z')
      const result = formatter.formatTime(date.toISOString(), 'short')
      
      expect(result).to.match(/1月15日 \d{1,2}:30/)
    })

    it('应该处理空时间', () => {
      expect(formatter.formatTime('')).to.equal('')
      expect(formatter.formatTime(null)).to.equal('')
      expect(formatter.formatTime(undefined)).to.equal('')
    })

    it('应该处理各种时间间隔', () => {
      const now = new Date()
      
      // 刚刚
      const justNow = new Date(now.getTime() - 30 * 1000)
      expect(formatter.formatTime(justNow.toISOString())).to.equal('刚刚')
      
      // 分钟前
      const minutesAgo = new Date(now.getTime() - 5 * 60 * 1000)
      expect(formatter.formatTime(minutesAgo.toISOString())).to.equal('5分钟前')
      
      // 小时前
      const hoursAgo = new Date(now.getTime() - 3 * 60 * 60 * 1000)
      expect(formatter.formatTime(hoursAgo.toISOString())).to.equal('3小时前')
      
      // 天前
      const daysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000)
      expect(formatter.formatTime(daysAgo.toISOString())).to.equal('2天前')
      
      // 月前
      const monthsAgo = new Date(now.getTime() - 2 * 30 * 24 * 60 * 60 * 1000)
      expect(formatter.formatTime(monthsAgo.toISOString())).to.equal('2个月前')
      
      // 年前
      const yearsAgo = new Date(now.getTime() - 2 * 365 * 24 * 60 * 60 * 1000)
      expect(formatter.formatTime(yearsAgo.toISOString())).to.equal('2年前')
    })
  })

  describe('formatNumber', () => {
    it('应该格式化紧凑数字', () => {
      expect(formatter.formatNumber(999)).to.equal('999')
      expect(formatter.formatNumber(1500)).to.equal('1.5k')
      expect(formatter.formatNumber(15000)).to.equal('1.5万')
      expect(formatter.formatNumber(150000)).to.equal('15.0万')
    })

    it('应该格式化完整数字', () => {
      expect(formatter.formatNumber(1500, 'full')).to.equal('1500')
      expect(formatter.formatNumber(15000, 'full')).to.equal('15000')
    })

    it('应该处理无效数字', () => {
      expect(formatter.formatNumber(null)).to.equal('0')
      expect(formatter.formatNumber(undefined)).to.equal('0')
      expect(formatter.formatNumber('invalid')).to.equal('0')
      expect(formatter.formatNumber(NaN)).to.equal('0')
    })
  })

  describe('formatUser', () => {
    it('应该格式化用户信息', () => {
      const user = {
        id: 1,
        username: 'testuser',
        display_name: 'Test User',
        bio: 'Test bio',
        is_verified: true,
        followers_count: 1500,
        following_count: 200
      }
      
      const formatted = formatter.formatUser(user)
      
      expect(formatted.id).to.equal(1)
      expect(formatted.username).to.equal('testuser')
      expect(formatted.displayName).to.equal('Test User')
      expect(formatted.bio).to.equal('Test bio')
      expect(formatted.isVerified).to.be.true
      expect(formatted.followersCount).to.equal('1.5k')
      expect(formatted.followingCount).to.equal('200')
    })

    it('应该处理空用户', () => {
      const formatted = formatter.formatUser(null)
      
      expect(formatted.id).to.be.null
      expect(formatted.username).to.equal('未知用户')
      expect(formatted.displayName).to.equal('未知用户')
      expect(formatted.isVerified).to.be.false
    })

    it('应该使用默认值', () => {
      const user = { id: 1 }
      const formatted = formatter.formatUser(user)
      
      expect(formatted.username).to.equal('未知用户')
      expect(formatted.bio).to.equal('')
      expect(formatted.role).to.equal('user')
    })
  })

  describe('formatBlog', () => {
    it('应该格式化博客数据', () => {
      const blog = {
        id: 1,
        title: 'Test Blog',
        summary: 'Test summary',
        content_html: '<p>Content</p>',
        content_markdown: '# Content',
        cover_image: 'cover.jpg',
        author: {
          id: 1,
          username: 'author'
        },
        tags: ['tag1', 'tag2'],
        view_count: 1500,
        like_count: 100,
        comment_count: 50,
        is_liked: true,
        created_at: '2024-01-15T10:00:00Z',
        status: 'published'
      }
      
      const formatted = formatter.formatBlog(blog)
      
      expect(formatted.id).to.equal(1)
      expect(formatted.title).to.equal('Test Blog')
      expect(formatted.summary).to.equal('Test summary')
      expect(formatted.content).to.equal('<p>Content</p>')
      expect(formatted.contentMarkdown).to.equal('# Content')
      expect(formatted.tags).to.deep.equal(['tag1', 'tag2'])
      expect(formatted.viewCount).to.equal('1.5k')
      expect(formatted.likeCount).to.equal('100')
      expect(formatted.commentCount).to.equal('50')
      expect(formatted.isLiked).to.be.true
      expect(formatted.contentType).to.equal('blog')
      expect(formatted.isPublished).to.be.true
      expect(formatted.uniqueKey).to.match(/^blog_1_\d+$/)
    })

    it('应该处理空博客', () => {
      expect(formatter.formatBlog(null)).to.be.null
    })

    it('应该使用默认值', () => {
      const blog = { id: 1 }
      const formatted = formatter.formatBlog(blog)
      
      expect(formatted.title).to.equal('无标题')
      expect(formatted.summary).to.equal('')
      expect(formatted.viewCount).to.equal('0')
      expect(formatted.status).to.equal('published')
    })
  })

  describe('formatQuestion', () => {
    it('应该格式化问答数据', () => {
      const question = {
        id: 1,
        title: 'Test Question',
        content: 'Question content',
        author: {
          id: 1,
          username: 'questioner'
        },
        tags: ['tag1'],
        view_count: 500,
        like_count: 20,
        answer_count: 5,
        has_accepted_answer: true,
        accepted_answer_id: 10,
        bounty: 50,
        created_at: '2024-01-15T10:00:00Z',
        status: 'active'
      }
      
      const formatted = formatter.formatQuestion(question)
      
      expect(formatted.id).to.equal(1)
      expect(formatted.title).to.equal('Test Question')
      expect(formatted.content).to.equal('Question content')
      expect(formatted.viewCount).to.equal('500')
      expect(formatted.answerCount).to.equal('5')
      expect(formatted.hasAcceptedAnswer).to.be.true
      expect(formatted.acceptedAnswerId).to.equal(10)
      expect(formatted.bounty).to.equal(50)
      expect(formatted.contentType).to.equal('question')
      expect(formatted.isActive).to.be.true
    })

    it('应该处理空问题', () => {
      expect(formatter.formatQuestion(null)).to.be.null
    })

    it('应该处理answers_count字段', () => {
      const question = {
        id: 1,
        answers_count: 10
      }
      
      const formatted = formatter.formatQuestion(question)
      expect(formatted.answerCount).to.equal('10')
    })
  })

  describe('formatColumn', () => {
    it('应该格式化专栏数据', () => {
      const column = {
        id: 1,
        name: 'Test Column',
        description: 'Column description',
        cover_image: 'cover.jpg',
        creator: {
          id: 1,
          username: 'creator'
        },
        subscriber_count: 1000,
        post_count: 50,
        view_count: 5000,
        is_subscribed: true,
        created_at: '2024-01-15T10:00:00Z',
        status: 'active'
      }
      
      const formatted = formatter.formatColumn(column)
      
      expect(formatted.id).to.equal(1)
      expect(formatted.name).to.equal('Test Column')
      expect(formatted.title).to.equal('Test Column')
      expect(formatted.description).to.equal('Column description')
      expect(formatted.subscriberCount).to.equal('1.0k')
      expect(formatted.postCount).to.equal('50')
      expect(formatted.viewCount).to.equal('5.0k')
      expect(formatted.isSubscribed).to.be.true
      expect(formatted.contentType).to.equal('column')
      expect(formatted.isActive).to.be.true
    })

    it('应该处理空专栏', () => {
      expect(formatter.formatColumn(null)).to.be.null
    })

    it('应该处理不同字段名', () => {
      const column = {
        id: 1,
        title: 'Column Title',
        subscribers_count: 100,
        posts_count: 20
      }
      
      const formatted = formatter.formatColumn(column)
      expect(formatted.name).to.equal('Column Title')
      expect(formatted.subscriberCount).to.equal('100')
      expect(formatted.postCount).to.equal('20')
    })
  })

  describe('formatDynamic', () => {
    it('应该格式化动态数据', () => {
      const dynamic = {
        id: 1,
        content: 'Dynamic content',
        images: ['img1.jpg', 'img2.jpg'],
        user: {
          id: 1,
          username: 'user'
        },
        related_object: { id: 10 },
        related_type: 'blog',
        related_id: 10,
        view_count: 200,
        like_count: 30,
        comment_count: 10,
        share_count: 5,
        is_liked: false,
        created_at: '2024-01-15T10:00:00Z',
        status: 'active'
      }
      
      const formatted = formatter.formatDynamic(dynamic)
      
      expect(formatted.id).to.equal(1)
      expect(formatted.content).to.equal('Dynamic content')
      expect(formatted.images).to.deep.equal(['img1.jpg', 'img2.jpg'])
      expect(formatted.relatedObject).to.deep.equal({ id: 10 })
      expect(formatted.relatedType).to.equal('blog')
      expect(formatted.relatedId).to.equal(10)
      expect(formatted.viewCount).to.equal('200')
      expect(formatted.shareCount).to.equal('5')
      expect(formatted.contentType).to.equal('dynamic')
      expect(formatted.isActive).to.be.true
    })

    it('应该处理空动态', () => {
      expect(formatter.formatDynamic(null)).to.be.null
    })
  })

  describe('formatComment', () => {
    it('应该格式化评论数据', () => {
      const comment = {
        id: 1,
        content: 'Comment content',
        user: {
          id: 1,
          username: 'commenter'
        },
        like_count: 10,
        reply_count: 3,
        is_liked: true,
        parent_id: 5,
        created_at: '2024-01-15T10:00:00Z',
        status: 'active'
      }
      
      const formatted = formatter.formatComment(comment)
      
      expect(formatted.id).to.equal(1)
      expect(formatted.content).to.equal('Comment content')
      expect(formatted.likeCount).to.equal('10')
      expect(formatted.replyCount).to.equal('3')
      expect(formatted.isLiked).to.be.true
      expect(formatted.parentId).to.equal(5)
      expect(formatted.isReply).to.be.true
      expect(formatted.contentType).to.equal('comment')
      expect(formatted.isActive).to.be.true
    })

    it('应该处理空评论', () => {
      expect(formatter.formatComment(null)).to.be.null
    })

    it('应该识别顶级评论', () => {
      const comment = {
        id: 1,
        content: 'Top comment'
      }
      
      const formatted = formatter.formatComment(comment)
      expect(formatted.isReply).to.be.false
    })
  })

  describe('formatItem', () => {
    it('应该根据类型自动格式化', () => {
      const blogItem = {
        id: 1,
        title: 'Blog',
        content_markdown: 'Content'
      }
      
      const formatted = formatter.formatItem(blogItem)
      expect(formatted.contentType).to.equal('blog')
    })

    it('应该使用明确的类型字段', () => {
      const item = {
        id: 1,
        content_type: 'question',
        title: 'Question'
      }
      
      const formatted = formatter.formatItem(item)
      expect(formatted.contentType).to.equal('question')
    })

    it('应该推断问答类型', () => {
      const item = {
        id: 1,
        answer_count: 5
      }
      
      const formatted = formatter.formatItem(item)
      expect(formatted.contentType).to.equal('question')
    })

    it('应该推断专栏类型', () => {
      const item = {
        id: 1,
        subscriber_count: 100
      }
      
      const formatted = formatter.formatItem(item)
      expect(formatted.contentType).to.equal('column')
    })

    it('应该推断动态类型', () => {
      const item = {
        id: 1,
        images: ['img.jpg']
      }
      
      const formatted = formatter.formatItem(item)
      expect(formatted.contentType).to.equal('dynamic')
    })

    it('应该推断用户类型', () => {
      const item = {
        id: 1,
        username: 'user'
      }
      
      const formatted = formatter.formatItem(item)
      expect(formatted.username).to.equal('user')
    })

    it('应该推断评论类型', () => {
      const item = {
        id: 1,
        parent_id: 5
      }
      
      const formatted = formatter.formatItem(item)
      expect(formatted.contentType).to.equal('comment')
    })

    it('应该处理空对象', () => {
      expect(formatter.formatItem(null)).to.be.null
    })

    it('应该处理未知类型', () => {
      const item = {
        id: 1,
        unknownField: 'value'
      }
      
      const formatted = formatter.formatItem(item)
      expect(formatted).to.deep.equal(item)
    })
  })

  describe('formatItems', () => {
    it('应该批量格式化数据', () => {
      const items = [
        { id: 1, title: 'Blog 1', content_markdown: 'Content' },
        { id: 2, title: 'Blog 2', content_markdown: 'Content' }
      ]
      
      const formatted = formatter.formatItems(items, 'blog')
      
      expect(formatted).to.have.length(2)
      expect(formatted[0].contentType).to.equal('blog')
      expect(formatted[1].contentType).to.equal('blog')
    })

    it('应该处理空数组', () => {
      expect(formatter.formatItems([])).to.deep.equal([])
    })

    it('应该处理非数组', () => {
      expect(formatter.formatItems(null)).to.deep.equal([])
      expect(formatter.formatItems('not array')).to.deep.equal([])
    })

    it('应该过滤空值', () => {
      const items = [
        { id: 1, title: 'Blog' },
        null,
        { id: 2, title: 'Blog 2' }
      ]
      
      const formatted = formatter.formatItems(items)
      expect(formatted).to.have.length(2)
    })
  })

  describe('formatPaginatedResponse', () => {
    it('应该格式化分页响应', () => {
      const response = {
        data: {
          items: [
            { id: 1, title: 'Item 1' },
            { id: 2, title: 'Item 2' }
          ],
          total: 100,
          page: 1,
          page_size: 20,
          total_pages: 5
        }
      }
      
      const formatted = formatter.formatPaginatedResponse(response, 'blog')
      
      expect(formatted.items).to.have.length(2)
      expect(formatted.total).to.equal(100)
      expect(formatted.page).to.equal(1)
      expect(formatted.pageSize).to.equal(20)
      expect(formatted.totalPages).to.equal(5)
      expect(formatted.hasMore).to.be.true
    })

    it('应该处理数组响应', () => {
      const response = {
        data: [
          { id: 1, title: 'Item 1' },
          { id: 2, title: 'Item 2' }
        ]
      }
      
      const formatted = formatter.formatPaginatedResponse(response)
      
      expect(formatted.items).to.have.length(2)
      expect(formatted.total).to.equal(2)
      expect(formatted.page).to.equal(1)
      expect(formatted.pageSize).to.equal(20)
    })

    it('应该处理空响应', () => {
      const formatted = formatter.formatPaginatedResponse(null)
      
      expect(formatted.items).to.deep.equal([])
      expect(formatted.total).to.equal(0)
      expect(formatted.hasMore).to.be.false
    })
  })

  describe('formatStats', () => {
    it('应该格式化统计数据', () => {
      const stats = {
        viewCount: 1500,
        likeCount: 100,
        title: 'Test Title'
      }
      
      const formatted = formatter.formatStats(stats)
      
      expect(formatted.viewCount).to.equal('1.5k')
      expect(formatted.viewCountRaw).to.equal(1500)
      expect(formatted.likeCount).to.equal('100')
      expect(formatted.likeCountRaw).to.equal(100)
      expect(formatted.title).to.equal('Test Title')
    })

    it('应该处理空统计', () => {
      expect(formatter.formatStats(null)).to.deep.equal({})
    })
  })
})

// 恢复原始require
require = originalRequire