// pages/index/index.js
const { getFeed } = require('../../api/common')
const { getBlogList } = require('../../api/blog')
const { getQuestionList } = require('../../api/question')
const { getColumnList } = require('../../api/column')
const { getDynamicFeed } = require('../../api/dynamic')
const { isSuccess, getData, getErrorMessage } = require('../../utils/response')

Page({
  data: {
    // 标签数据（静态数据，预加载）
    tags: [
      { id: 'recommend', name: '推荐' },
      { id: 'blog', name: '博客' },
      { id: 'question', name: '问答' },
      { id: 'column', name: '专栏' },
      { id: 'dynamic', name: '动态' },
      { id: 'hot', name: '热门' },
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
    maxRenderItems: 50
  },

  onLoad(options) {
    console.log('首页onLoad被调用')
    console.log('初始标签数据:', this.data.tags)
    console.log('当前选中标签:', this.data.activeTag)
    
    // 记录首屏加载开始时间
    this.firstLoadStartTime = Date.now()
    
    // 检查页面数据完整性
    console.log('页面完整数据:', this.data)
    
    // 尝试从缓存加载首屏数据
    this.loadCachedData()
    
    // 异步加载最新内容
    this.loadContent()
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
        
        case 'hot':
          console.log('调用getFeed API (hot)')
          response = await getFeed({
            ...params,
            sort: 'hot'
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
          } else if (activeTag === 'recommend' || activeTag === 'hot' || activeTag === 'following') {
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
  }
})
