/**
 * 智能预加载策略
 * 基于用户行为和网络状况的动态预加载
 */
class SmartPreloader {
  constructor() {
    this.preloadQueue = []
    this.loadedResources = new Set()
    this.networkStatus = 'unknown'
    this.userBehavior = {
      lastVisitedPages: [],
      frequentActions: [],
      peakUsageTimes: []
    }
    
    // 初始化网络监听
    this.initNetworkMonitoring()
    // 初始化用户行为追踪
    this.initUserBehaviorTracking()
  }

  /**
   * 初始化网络监控
   */
  initNetworkMonitoring() {
    // 监听网络状态变化
    wx.onNetworkStatusChange((res) => {
      this.networkStatus = res.networkType
      console.log('网络状态变更:', this.networkStatus)
      
      // 网络状态改善时触发预加载
      if (res.isConnected && (res.networkType === 'wifi' || res.networkType === '4g')) {
        this.processPreloadQueue()
      }
    })

    // 获取当前网络状态
    wx.getNetworkType({
      success: (res) => {
        this.networkStatus = res.networkType
      }
    })
  }

  /**
   * 初始化用户行为追踪
   */
  initUserBehaviorTracking() {
    // 页面访问记录
    const originalPageOnLoad = Page.prototype.onLoad
    Page.prototype.onLoad = function(options) {
      const pagePath = this.route
      smartPreloader.recordPageVisit(pagePath)
      if (originalPageOnLoad) originalPageOnLoad.call(this, options)
    }

    // 用户操作记录
    this.setupActionTracking()
  }

  /**
   * 设置操作追踪
   */
  setupActionTracking() {
    // 滚动行为追踪
    const originalPageOnPageScroll = Page.prototype.onPageScroll
    Page.prototype.onPageScroll = function(scrollInfo) {
      smartPreloader.recordScrollAction(scrollInfo.scrollTop)
      if (originalPageOnPageScroll) originalPageOnPageScroll.call(this, scrollInfo)
    }

    // 点击行为追踪
    const originalComponentTriggerEvent = Component.prototype.triggerEvent
    Component.prototype.triggerEvent = function(name, detail, options) {
      smartPreloader.recordUserAction(name, detail)
      if (originalComponentTriggerEvent) {
        originalComponentTriggerEvent.call(this, name, detail, options)
      }
    }
  }

  /**
   * 记录页面访问
   */
  recordPageVisit(pagePath) {
    this.userBehavior.lastVisitedPages.unshift(pagePath)
    // 保持最近10个页面记录
    if (this.userBehavior.lastVisitedPages.length > 10) {
      this.userBehavior.lastVisitedPages.pop()
    }
    
    // 触发智能预加载
    this.analyzeAndPredictNextPages(pagePath)
  }

  /**
   * 记录滚动行为
   */
  recordScrollAction(scrollTop) {
    // 记录滚动深度，用于预测内容预加载
    if (scrollTop > 500) {
      this.preloadContentResources()
    }
  }

  /**
   * 记录用户操作
   */
  recordUserAction(actionName, detail) {
    this.userBehavior.frequentActions.push({
      action: actionName,
      detail: detail,
      timestamp: Date.now()
    })
    
    // 保持最近100个操作记录
    if (this.userBehavior.frequentActions.length > 100) {
      this.userBehavior.frequentActions.shift()
    }
  }

  /**
   * 分析并预测下一页
   */
  analyzeAndPredictNextPages(currentPage) {
    // 基于访问模式预测
    const predictedPages = this.predictNextPages(currentPage)
    
    // 添加到预加载队列
    predictedPages.forEach(page => {
      this.addToPreloadQueue({
        type: 'page',
        resource: page,
        priority: this.calculatePriority(page),
        condition: this.getPreloadCondition(page)
      })
    })

    // 处理预加载队列
    this.processPreloadQueue()
  }

  /**
   * 预测下一页
   */
  predictNextPages(currentPage) {
    const predictions = []
    
    // 基于历史访问模式
    const nextPagePatterns = {
      'pages/index/index': ['pages/blog/list/list', 'pages/discover/discover'],
      'pages/blog/list/list': ['subpages/blog/detail/detail', 'pages/user/profile/profile'],
      'pages/user/profile/profile': ['subpages/user/following/following', 'pages/notification/list/list'],
      'pages/discover/discover': ['subpages/column/list/list']
    }

    if (nextPagePatterns[currentPage]) {
      predictions.push(...nextPagePatterns[currentPage])
    }

    // 基于时间模式
    const currentHour = new Date().getHours()
    if (currentHour >= 8 && currentHour <= 10) {
      // 早上高峰时段，预加载热门内容
      predictions.push('pages/blog/list/list')
    } else if (currentHour >= 18 && currentHour <= 22) {
      // 晚上时段，预加载娱乐内容
      predictions.push('pages/discover/discover')
    }

    return [...new Set(predictions)] // 去重
  }

  /**
   * 计算预加载优先级
   */
  calculatePriority(resource) {
    let priority = 1
    
    // 基于访问频率
    const visitCount = this.userBehavior.lastVisitedPages.filter(p => p === resource).length
    priority += visitCount * 2
    
    // 基于时间段
    const currentHour = new Date().getHours()
    if (currentHour >= 8 && currentHour <= 22) {
      priority += 1 // 白天优先级更高
    }
    
    // 基于网络状况
    if (this.networkStatus === 'wifi') {
      priority += 2
    } else if (this.networkStatus === '4g') {
      priority += 1
    }
    
    return Math.min(priority, 10) // 最大优先级10
  }

  /**
   * 获取预加载条件
   */
  getPreloadCondition(resource) {
    const conditions = []
    
    // 网络条件
    if (resource.includes('detail')) {
      conditions.push('network:wifi') // 详情页只在WiFi下预加载
    } else {
      conditions.push('network:all') // 其他页面任何网络都可以
    }
    
    // 用户活跃度条件
    conditions.push('userActive:true')
    
    return conditions
  }

  /**
   * 添加到预加载队列
   */
  addToPreloadQueue(item) {
    // 检查是否已加载
    if (this.loadedResources.has(item.resource)) {
      return
    }
    
    // 检查是否已在队列中
    const existingIndex = this.preloadQueue.findIndex(q => q.resource === item.resource)
    if (existingIndex >= 0) {
      // 更新优先级
      if (item.priority > this.preloadQueue[existingIndex].priority) {
        this.preloadQueue[existingIndex].priority = item.priority
        this.preloadQueue.sort((a, b) => b.priority - a.priority)
      }
      return
    }
    
    // 添加到队列
    this.preloadQueue.push(item)
    this.preloadQueue.sort((a, b) => b.priority - a.priority)
    
    console.log(`添加预加载任务: ${item.resource} (优先级: ${item.priority})`)
  }

  /**
   * 处理预加载队列
   */
  processPreloadQueue() {
    // 检查网络条件
    if (!this.canPreload()) {
      return
    }
    
    // 处理队列中的高优先级任务
    const highPriorityItems = this.preloadQueue
      .filter(item => item.priority >= 5)
      .slice(0, 3) // 每次最多处理3个
    
    highPriorityItems.forEach(item => {
      this.executePreload(item)
    })
  }

  /**
   * 检查是否可以预加载
   */
  canPreload() {
    // 检查网络连接
    if (this.networkStatus === 'none') {
      return false
    }
    
    // 检查用户活跃度
    // 这里可以根据实际情况实现更复杂的判断
    
    return true
  }

  /**
   * 执行预加载
   */
  async executePreload(item) {
    try {
      console.log(`开始预加载: ${item.resource}`)
      
      switch (item.type) {
        case 'page':
          await this.preloadPage(item.resource)
          break
        case 'image':
          await this.preloadImage(item.resource)
          break
        case 'data':
          await this.preloadData(item.resource)
          break
      }
      
      // 标记为已加载
      this.loadedResources.add(item.resource)
      
      // 从队列中移除
      const index = this.preloadQueue.findIndex(q => q.resource === item.resource)
      if (index >= 0) {
        this.preloadQueue.splice(index, 1)
      }
      
      console.log(`预加载完成: ${item.resource}`)
    } catch (error) {
      console.error(`预加载失败: ${item.resource}`, error)
    }
  }

  /**
   * 预加载页面
   */
  preloadPage(pagePath) {
    return new Promise((resolve, reject) => {
      // 检查API是否可用
      if (typeof wx.loadSubpackage !== 'function') {
        console.warn('wx.loadSubpackage API 不可用，跳过预加载')
        resolve()
        return
      }
      
      // 获取分包名
      const packageName = this.getPagePackageName(pagePath)
      if (!packageName) {
        console.warn(`无法获取分包名: ${pagePath}`)
        resolve()
        return
      }
      
      // 使用微信小程序的预加载机制
      wx.loadSubpackage({
        name: packageName,
        success: () => {
          console.log(`分包预加载成功: ${packageName}`)
          resolve()
        },
        fail: (err) => {
          console.warn(`分包预加载失败: ${packageName}`, err)
          resolve() // 失败也resolve，不影响其他预加载
        }
      })
    })
  }

  /**
   * 预加载图片
   */
  preloadImage(imageUrl) {
    return new Promise((resolve, reject) => {
      // 检查API是否可用
      if (typeof wx.createImage !== 'function') {
        console.warn('wx.createImage API 不可用，使用降级方案')
        // 使用 wx.getImageInfo 作为降级方案
        wx.getImageInfo({
          src: imageUrl,
          success: () => {
            console.log(`图片预加载成功: ${imageUrl}`)
            resolve()
          },
          fail: (err) => {
            console.warn(`图片预加载失败: ${imageUrl}`, err)
            resolve() // 失败也resolve，不影响其他预加载
          }
        })
        return
      }
      
      const image = wx.createImage()
      image.onload = () => {
        console.log(`图片预加载成功: ${imageUrl}`)
        resolve()
      }
      image.onerror = (err) => {
        console.warn(`图片预加载失败: ${imageUrl}`, err)
        resolve() // 失败也resolve，不影响其他预加载
      }
      image.src = imageUrl
    })
  }

  /**
   * 预加载数据
   */
  preloadData(apiEndpoint) {
    // 这里可以调用实际的数据预加载逻辑
    return Promise.resolve()
  }

  /**
   * 获取页面对应的分包名
   */
  getPagePackageName(pagePath) {
    const packageMap = {
      'subpages/blog/': 'blog',
      'subpages/column/': 'column',
      'subpages/dynamic/': 'dynamic',
      'subpages/user/': 'user',
      'subpages/assets/': 'assets'
    }
    
    for (const [prefix, packageName] of Object.entries(packageMap)) {
      if (pagePath.startsWith(prefix)) {
        return packageName
      }
    }
    
    return null
  }

  /**
   * 预加载内容资源（图片、数据等）
   */
  preloadContentResources() {
    // 预加载常用图标
    const commonIcons = [
      '/subpages/assets/icons/home.png',
      '/subpages/assets/icons/discover.png',
      '/subpages/assets/icons/notification.png',
      '/subpages/assets/icons/user.png'
    ]
    
    commonIcons.forEach(icon => {
      this.addToPreloadQueue({
        type: 'image',
        resource: icon,
        priority: 3,
        condition: ['network:all']
      })
    })
    
    // 处理队列
    this.processPreloadQueue()
  }

  /**
   * 获取预加载统计信息
   */
  getStats() {
    return {
      queueLength: this.preloadQueue.length,
      loadedCount: this.loadedResources.size,
      networkStatus: this.networkStatus,
      recentVisits: this.userBehavior.lastVisitedPages.slice(0, 5)
    }
  }

  /**
   * 清理预加载队列
   */
  clearQueue() {
    this.preloadQueue = []
    console.log('预加载队列已清空')
  }
}

// 创建全局实例
const smartPreloader = new SmartPreloader()

// 导出供其他模块使用
module.exports = {
  smartPreloader,
  SmartPreloader
}