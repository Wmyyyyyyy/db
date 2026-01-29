// pages/index/index.js
const { getFeed } = require('../../api/common')
const { getBlogList } = require('../../api/blog')
const { getQuestionList } = require('../../api/question')
const { getColumnList } = require('../../api/column')
const { getDynamicFeed } = require('../../api/dynamic')
const { isSuccess, getData, getErrorMessage } = require('../../utils/response')
const { createVirtualListTester } = require('../../utils/virtual-list-tester')

Page({
  data: {
    // 标签数据（静态数据，预加载）
    tags: [
      { id: 'recommend', name: '推荐' },
      { id: 'blog', name: '博客' },
      { id: 'question', name: '问答' },
      { id: 'column', name: '专栏' },
      { id: 'dynamic', name: '动态' },
      { id: 'following', name: '关注' }
    ],
    
    // 当前选中的标签
    activeTag: 'recommend',
    
    // 内容列表
    items: [],
    
    // 分页
    page: 1,
    pageSize: 20,
    total: 0,
    hasMore: true,
    
    // 加载状态
    loading: false,
    refreshing: false,
    
    // 空状态
    emptyText: '暂无内容',
    showRetry: false,
    
    // 首屏加载标记
    isFirstLoad: true,
    
    // 性能优化：限制渲染数量
    maxRenderItems: 50,
    
    // 虚拟列表开关（可通过配置控制）
    useVirtualList: true,
    
    // 虚拟列表配置
    virtualListConfig: {
      estimatedItemHeight: 200, // 估计的卡片高度
      bufferSize: 3 // 缓冲区大小
    }
  },

  onLoad(options) {
    console.log('首页onLoad被调用')
    console.log('初始标签数据:', this.data.tags)
    console.log('当前选中标签:', this.data.activeTag)
    
    // 记录首屏加载开始时间
    this.firstLoadStartTime = Date.now()
    
    // 初始化定时器引用
    this.timers = []
    this.eventHandlers = []
    
    // 初始化测试器
    this.virtualListTester = createVirtualListTester(this)
    
    // 检查页面数据完整性
    console.log('页面完整数据:', this.data)
    
    // 尝试从缓存加载首屏数据
    this.loadCachedData()
    
    // 异步加载最新内容
    this.loadContent()
  },

  /**
   * 页面卸载时清理资源
   */
  onUnload() {
    console.log('首页onUnload - 清理资源')
    
    // 清理所有定时器
    if (this.timers && this.timers.length > 0) {
      this.timers.forEach(timer => {
        clearTimeout(timer)
        clearInterval(timer)
      })
      this.timers = []
      console.log('已清理定时器')
    }
    
    // 移除所有事件监听器
    if (this.eventHandlers && this.eventHandlers.length > 0) {
      this.eventHandlers.forEach(handler => {
        if (handler.off) {
          handler.off()
        }
      })
      this.eventHandlers = []
      console.log('已移除事件监听器')
    }
    
    // 清理首屏加载计时器
    if (this.firstLoadStartTime) {
      this.firstLoadStartTime = null
    }
    
    // 清理缓存的数据引用
    this.setData({
      items: [],
      tags: []
    })
    
    console.log('首页资源清理完成')
  },

  /**
   * 加载缓存数据（优化首屏加载）
   */
  loadCachedData() {
    try {
      const cachedData = wx.getStorageSync('index_recommend_cache')
      if (cachedData && cachedData.items && cachedData.items.length > 0) {
        // 检查缓存是否过期（5分钟）
        const cacheTime = cachedData.timestamp || 0
        const now = Date.now()
        const cacheAge = now - cacheTime
        
        if (cacheAge < 5 * 60 * 1000) {
          this.setData({
            items: cachedData.items,
            total: cachedData.total || cachedData.items.length,
            hasMore: cachedData.hasMore !== false
          })
        }
      }
    } catch (error) {
      console.error('加载缓存失败:', error)
    }
  },

  /**
   * 缓存首屏数据
   */
  cacheFirstScreenData() {
    try {
      if (this.data.activeTag === 'recommend' && this.data.items.length > 0) {
        wx.setStorageSync('index_recommend_cache', {
          items: this.data.items.slice(0, 10), // 只缓存前10条
          total: this.data.total,
          hasMore: this.data.hasMore,
          timestamp: Date.now()
        })
      }
    } catch (error) {
      console.error('缓存数据失败:', error)
    }
  },

  onShow() {
    // 页面显示时刷新（如果需要）
    console.log('首页onShow被调用')
    console.log('onShow时的页面数据:', {
      tags: this.data.tags,
      activeTag: this.data.activeTag,
      itemsCount: this.data.items.length
    })
  },

  onReady() {
    console.log('首页onReady被调用 - 页面初次渲染完成')
    console.log('页面渲染完成时的数据:', this.data)
  },

  /**
   * 测试方法：直接调用标签切换
   */
  testTagSwitch() {
    console.log('测试标签切换到blog')
    this.handleTagChange({
      detail: { tag: 'blog' }
    })
  },

  /**
   * 测试方法：测试组件事件系统
   */
  testComponentEvent() {
    console.log('测试组件事件系统')
    // 尝试获取组件实例
    const tagScrollerComponent = this.selectComponent('#tag-scroller')
    if (tagScrollerComponent) {
      console.log('找到tag-scroller组件实例')
      // 直接调用组件的测试方法
      if (tagScrollerComponent.testTriggerEvent) {
        tagScrollerComponent.testTriggerEvent()
      } else {
        console.log('组件没有testTriggerEvent方法')
      }
    } else {
      console.log('未找到tag-scroller组件实例')
    }
  },

  /**
   * 测试方法：直接调用API
   */
  async testDirectCall() {
    console.log('直接测试API调用')
    try {
      const { getBlogList } = require('../../api/blog')
      const response = await getBlogList({ page: 1, page_size: 5 })
      console.log('直接API调用结果:', response)
    } catch (error) {
      console.error('直接API调用失败:', error)
    }
  },

  /**
   * 跳转到测试页面
   */
  goToTestPage() {
    console.log('跳转到测试页面')
    wx.navigateTo({
      url: '/pages/test-events/test-events'
    })
  },

  /**
   * 运行图片处理测试
   */
  runImageTests() {
    console.log('开始运行图片处理测试...')
    
    // 显示提示
    wx.showModal({
      title: '图片处理测试',
      content: '即将开始测试，请按照提示操作：\n1. 第一次提示：选择一张测试图片\n2. 第二次提示：点击"取消"\n\n测试完成后会显示结果。',
      confirmText: '开始测试',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          try {
            // 方式1: 通过 getApp() 获取
            const app = getApp()
            if (app && app.testRunner) {
              console.log('通过 getApp() 找到 testRunner')
              app.testRunner.runAll()
              return
            }
            
            // 方式2: 通过 wx 全局对象获取
            if (typeof wx !== 'undefined' && wx.testRunner) {
              console.log('通过 wx 全局对象找到 testRunner')
              wx.testRunner.runAll()
              return
            }
            
            // 方式3: 直接引入
            console.log('尝试直接引入 testRunner')
            const testRunner = require('../../utils/test-runner')
            if (testRunner) {
              testRunner.runAll()
              return
            }
            
            // 如果都失败了
            throw new Error('无法找到 testRunner')
          } catch (error) {
            console.error('运行测试失败:', error)
            wx.showToast({
              title: '测试工具未加载',
              icon: 'none',
              duration: 2000
            })
            
            // 显示详细错误信息
            setTimeout(() => {
              wx.showModal({
                title: '错误详情',
                content: `错误: ${error.message}\n\n请尝试：\n1. 重新编译小程序\n2. 使用控制台命令: testRunner.runAll()`,
                showCancel: false
              })
            }, 2000)
          }
        }
      }
    })
  },

  /**
   * 处理标签切换
   */
  handleTagChange(e) {
    console.log('=== handleTagChange开始 ===')
    console.log('handleTagChange被调用，事件数据:', e)
    console.log('事件类型:', typeof e)
    console.log('事件detail:', e.detail)
    
    if (!e || !e.detail) {
      console.error('事件数据无效:', e)
      return
    }
    
    const tag = e.detail.tag
    console.log('切换到标签:', tag, '当前标签:', this.data.activeTag)
    
    // 如果点击的是当前标签，不做处理
    if (tag === this.data.activeTag) {
      console.log('点击的是当前标签，不做处理')
      return
    }
    
    console.log('开始切换标签逻辑')
    
    // 使用setTimeout确保动画流畅
    setTimeout(() => {
      console.log('执行标签切换逻辑')
      // 更新activeTag状态
      // 清空当前内容列表
      // 重置分页参数（page=1）
      this.setData({
        activeTag: tag,
        items: [],
        page: 1,
        hasMore: true,
        showRetry: false,
        loading: false  // 重置loading状态
      })
      
      console.log('调用loadContent加载新内容')
      // 加载新标签的内容
      this.loadContent()
    }, 50) // 50ms延迟确保动画流畅
    
    console.log('=== handleTagChange结束 ===')
  },

  /**
   * 加载内容
   */
  async loadContent() {
    // 注意：不检查loading状态，因为在标签切换时我们需要强制加载
    // 只检查hasMore状态，但在标签切换时hasMore会被重置为true
    console.log('开始加载内容，当前标签:', this.data.activeTag)
    console.log('当前状态 - loading:', this.data.loading, 'hasMore:', this.data.hasMore, 'page:', this.data.page)
    
    // 如果不是第一页且没有更多数据，则不加载
    if (this.data.page > 1 && !this.data.hasMore) {
      console.log('没有更多数据，停止加载')
      return
    }
    
    this.setData({ loading: true })

    try {
      let response
      const activeTag = this.data.activeTag
      const params = {
        page: this.data.page,
        page_size: this.data.pageSize
      }

      console.log('请求参数:', params)

      // 根据标签加载对应内容
      switch (activeTag) {
        case 'recommend':
          console.log('调用getFeed API')
          response = await getFeed(params)
          break
        
        case 'blog':
          console.log('调用getBlogList API')
          response = await getBlogList(params)
          break
        
        case 'question':
          console.log('调用getQuestionList API')
          response = await getQuestionList(params)
          break
        
        case 'column':
          console.log('调用getColumnList API')
          response = await getColumnList(params)
          break
        
        case 'dynamic':
          console.log('调用getDynamicFeed API')
          response = await getDynamicFeed({
            ...params,
            filter: 'all',
            sort: 'time'
          })
          break
        
        case 'following':
          console.log('调用getFeed API (following)')
          response = await getFeed({
            ...params,
            tab: 'following'
          })
          break
        
        default:
          console.log('调用getFeed API (default)')
          response = await getFeed(params)
      }

      console.log('API响应:', response)

      if (isSuccess(response)) {
        const data = getData(response)
        
        // 处理不同类型的响应数据
        let items = []
        
        if (data.items) {
          // 标准分页响应格式
          items = data.items
        } else if (Array.isArray(data)) {
          // 直接返回数组的情况
          items = data
        }
        
        // 为每个项添加唯一key和内容类型
        const itemsWithKey = items.map(item => {
          // 确定内容类型
          let contentType = activeTag
          if (item.content_type) {
            contentType = item.content_type
          } else if (activeTag === 'recommend' || activeTag === 'following') {
            // 聚合内容需要从item中判断类型
            contentType = item.type || 'blog'
          }
          
          return {
            ...item,
            content_type: contentType,
            uniqueKey: `${contentType}_${item.id}_${Date.now()}`
          }
        })
        
        // 合并数据并去重（基于uniqueKey）
        let newItems
        if (this.data.page === 1) {
          newItems = itemsWithKey
        } else {
          // 创建已存在项的映射
          const existingMap = new Map()
          this.data.items.forEach(item => {
            existingMap.set(item.uniqueKey, true)
          })
          
          // 过滤掉重复项
          const uniqueNewItems = itemsWithKey.filter(item => {
            return !existingMap.has(item.uniqueKey)
          })
          
          newItems = [...this.data.items, ...uniqueNewItems]
        }
        
        // 性能优化：限制渲染数量，避免长列表性能问题
        if (newItems.length > this.data.maxRenderItems) {
          newItems = newItems.slice(-this.data.maxRenderItems)
        }
        
        // 计算总数
        const total = data.total || items.length
        
        this.setData({
          items: newItems,
          total: total,
          hasMore: newItems.length < total,
          emptyText: '暂无内容',
          showRetry: false
        })
        
        // 首屏加载完成，缓存数据
        if (this.data.isFirstLoad && this.data.page === 1) {
          this.setData({ isFirstLoad: false })
          this.cacheFirstScreenData()
        }
      } else {
        // 请求失败
        console.error('API请求失败:', response)
        if (this.data.items.length === 0) {
          this.setData({
            emptyText: getErrorMessage(response),
            showRetry: true
          })
        } else {
          wx.showToast({
            title: getErrorMessage(response),
            icon: 'none'
          })
        }
      }
    } catch (error) {
      console.error('加载内容失败:', error)
      console.error('错误详情:', JSON.stringify(error))
      
      if (this.data.items.length === 0) {
        this.setData({
          emptyText: '网络请求失败',
          showRetry: true
        })
      } else {
        wx.showToast({
          title: '网络请求失败',
          icon: 'none'
        })
      }
    } finally {
      this.setData({ 
        loading: false,
        refreshing: false
      })
    }
  },

  /**
   * 下拉刷新
   */
  onPullDownRefresh() {
    // 重置状态
    this.setData({
      page: 1,
      items: [],
      hasMore: true,
      refreshing: true,
      showRetry: false
    })
    
    // 加载内容
    this.loadContent()
  },

  /**
   * 上拉加载更多
   */
  onReachBottom() {
    // 如果还有更多数据且当前没有在加载中
    if (this.data.hasMore && !this.data.loading) {
      this.setData({
        page: this.data.page + 1
      })
      this.loadContent()
    }
  },

  /**
   * 重试
   */
  handleRetry() {
    this.setData({
      page: 1,
      items: [],
      hasMore: true,
      showRetry: false
    })
    this.loadContent()
  },

  /**
   * 虚拟列表加载更多
   */
  handleVirtualListLoadMore() {
    // 虚拟列表触发的加载更多
    this.onReachBottom()
  },

  /**
   * 运行虚拟列表自动化测试
   */
  async runVirtualListTests() {
    console.log('开始运行虚拟列表自动化测试')
    
    if (!this.virtualListTester) {
      wx.showToast({
        title: '测试器未初始化',
        icon: 'none'
      })
      return
    }
    
    // 确认开始测试
    wx.showModal({
      title: '虚拟列表自动化测试',
      content: '即将开始测试，包括：\n1. 功能测试（7项）\n2. 性能测试（4项）\n3. 对比测试（1项）\n\n测试需要约30秒，期间请勿操作。',
      confirmText: '开始测试',
      cancelText: '取消',
      success: async (res) => {
        if (res.confirm) {
          try {
            await this.virtualListTester.runAllTests()
          } catch (error) {
            console.error('测试执行失败:', error)
            wx.showToast({
              title: '测试执行失败',
              icon: 'none'
            })
          }
        }
      }
    })
  },

  /**
   * 快速性能测试
   */
  async quickPerformanceTest() {
    console.log('开始快速性能测试')
    
    wx.showLoading({ title: '测试中...', mask: true })
    
    try {
      const results = []
      
      // 1. 测试首屏渲染
      const renderStart = Date.now()
      this.setData({ items: [] })
      await this.wait(100)
      await this.loadContent()
      const renderTime = Date.now() - renderStart
      results.push(`首屏渲染: ${renderTime}ms`)
      
      // 2. 测试DOM节点数
      const query = wx.createSelectorQuery().in(this)
      query.selectAll('.virtual-list-item').boundingClientRect()
      const nodeCount = await new Promise(resolve => {
        query.exec((res) => {
          resolve(res[0] ? res[0].length : 0)
        })
      })
      results.push(`DOM节点: ${nodeCount}个`)
      
      // 3. 测试数据量
      results.push(`数据量: ${this.data.items.length}项`)
      
      wx.hideLoading()
      
      wx.showModal({
        title: '快速性能测试',
        content: results.join('\n'),
        showCancel: false
      })
    } catch (error) {
      wx.hideLoading()
      wx.showToast({
        title: '测试失败',
        icon: 'none'
      })
    }
  },

  /**
   * 等待辅助函数
   */
  wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
})
