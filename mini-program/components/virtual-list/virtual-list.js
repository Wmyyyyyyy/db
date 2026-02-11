/**
 * 虚拟列表组件
 * 只渲染可视区域内的列表项，大幅提升长列表性能
 * 
 * 特性：
 * - 支持固定高度和动态高度
 * - 自动计算可见项
 * - 缓冲区机制
 * - 滚动性能优化
 */

const { throttle } = require('../../utils/list-optimizer')

Component({
  /**
   * 组件属性
   */
  properties: {
    // 数据源
    items: {
      type: Array,
      value: [],
      observer: 'onItemsChange'
    },
    
    // 每项的估计高度（用于初始计算）
    estimatedItemHeight: {
      type: Number,
      value: 200
    },
    
    // 缓冲区大小（可见区域外额外渲染的项数）
    bufferSize: {
      type: Number,
      value: 3
    },
    
    // 是否启用动态高度测量
    enableDynamicHeight: {
      type: Boolean,
      value: true
    }
  },

  /**
   * 组件数据
   */
  data: {
    // 可见项列表
    visibleItems: [],
    
    // 可见范围
    startIndex: 0,
    endIndex: 0,
    
    // 容器高度
    containerHeight: 0,
    
    // 总高度（用于占位）
    totalHeight: 0,
    
    // 上方占位高度
    topPlaceholderHeight: 0,
    
    // 下方占位高度
    bottomPlaceholderHeight: 0,
    
    // 当前滚动位置
    scrollTop: 0
  },

  /**
   * 组件生命周期
   */
  lifetimes: {
    attached() {
      // 初始化资源引用
      this.timers = []
      this.itemHeights = {} // 存储每项的实际高度
      this.measureQueue = [] // 待测量的项队列
      
      // 延迟获取容器高度，确保DOM已渲染
      setTimeout(() => {
        this.getContainerHeight()
      }, 100)
      
      // 初始化可见项
      if (this.properties.items.length > 0) {
        this.calculateVisibleItems(0)
      }
    },
    
    detached() {
      console.log('虚拟列表组件detached - 清理资源')
      
      // 清理定时器
      if (this.timers && this.timers.length > 0) {
        this.timers.forEach(timer => {
          clearTimeout(timer)
          clearInterval(timer)
        })
        this.timers = []
      }
      
      // 清理数据引用
      this.itemHeights = null
      this.measureQueue = null
      
      console.log('虚拟列表组件资源清理完成')
    }
  },

  /**
   * 组件方法
   */
  methods: {
    /**
     * 获取容器高度
     */
    getContainerHeight() {
      const query = wx.createSelectorQuery().in(this)
      query.select('.virtual-list-container').boundingClientRect()
      query.exec((res) => {
        if (res[0]) {
          const height = res[0].height
          console.log('虚拟列表容器高度:', height)
          
          this.setData({
            containerHeight: height
          })
          
          // 容器高度获取后，重新计算可见项
          if (this.properties.items.length > 0) {
            this.calculateVisibleItems(this.data.scrollTop)
          }
        } else {
          console.warn('无法获取虚拟列表容器高度，使用默认值')
          // 使用默认高度
          this.setData({
            containerHeight: 600
          })
          
          if (this.properties.items.length > 0) {
            this.calculateVisibleItems(this.data.scrollTop)
          }
        }
      })
    },

    /**
     * 数据变化时的处理
     */
    onItemsChange(newItems, oldItems) {
      console.log('虚拟列表数据变化:', {
        newCount: newItems ? newItems.length : 0,
        oldCount: oldItems ? oldItems.length : 0
      })
      
      // 如果是新数据，重置高度缓存
      if (!oldItems || oldItems.length === 0) {
        this.itemHeights = {}
        console.log('重置高度缓存')
      }
      
      // 重新计算总高度
      this.updateTotalHeight()
      
      // 重新计算可见项
      this.calculateVisibleItems(this.data.scrollTop)
    },

    /**
     * 计算可见项
     */
    calculateVisibleItems(scrollTop) {
      const { items, estimatedItemHeight, bufferSize } = this.properties
      const { containerHeight } = this.data
      
      console.log('计算可见项:', {
        itemsCount: items ? items.length : 0,
        containerHeight,
        scrollTop,
        estimatedItemHeight,
        bufferSize
      })
      
      if (!items || items.length === 0 || containerHeight === 0) {
        console.log('跳过计算：无数据或容器高度为0')
        this.setData({
          visibleItems: [],
          startIndex: 0,
          endIndex: 0,
          topPlaceholderHeight: 0,
          bottomPlaceholderHeight: 0
        })
        return
      }
      
      // 计算开始索引
      let startIndex = 0
      let accumulatedHeight = 0
      
      for (let i = 0; i < items.length; i++) {
        const itemHeight = this.itemHeights[i] || estimatedItemHeight
        
        if (accumulatedHeight + itemHeight > scrollTop) {
          startIndex = i
          break
        }
        
        accumulatedHeight += itemHeight
      }
      
      // 添加缓冲区
      startIndex = Math.max(0, startIndex - bufferSize)
      
      // 计算结束索引
      let endIndex = startIndex
      let visibleHeight = 0
      
      for (let i = startIndex; i < items.length; i++) {
        const itemHeight = this.itemHeights[i] || estimatedItemHeight
        visibleHeight += itemHeight
        
        if (visibleHeight >= containerHeight + (bufferSize * estimatedItemHeight)) {
          endIndex = i + 1
          break
        }
      }
      
      // 确保至少渲染一项
      if (endIndex <= startIndex) {
        endIndex = Math.min(startIndex + 1, items.length)
      }
      
      // 限制结束索引
      endIndex = Math.min(endIndex, items.length)
      
      // 提取可见项
      const visibleItems = items.slice(startIndex, endIndex).map((item, index) => ({
        ...item,
        _index: startIndex + index // 添加原始索引
      }))
      
      console.log('计算结果:', {
        startIndex,
        endIndex,
        visibleCount: visibleItems.length,
        topPlaceholderHeight,
        bottomPlaceholderHeight,
        firstVisibleItem: visibleItems[0] ? {
          id: visibleItems[0].id,
          contentType: visibleItems[0].content_type
        } : null
      })
      
      // 计算占位高度
      const topPlaceholderHeight = this.calculateHeightBeforeIndex(startIndex)
      const bottomPlaceholderHeight = this.calculateHeightAfterIndex(endIndex - 1)
      
      // 更新数据
      this.setData({
        visibleItems,
        startIndex,
        endIndex,
        topPlaceholderHeight,
        bottomPlaceholderHeight,
        scrollTop
      })
      
      // 如果启用动态高度，测量新渲染的项
      if (this.properties.enableDynamicHeight) {
        this.measureVisibleItems(startIndex, endIndex)
      }
    },

    /**
     * 计算指定索引之前的总高度
     */
    calculateHeightBeforeIndex(index) {
      const { estimatedItemHeight } = this.properties
      let height = 0
      
      for (let i = 0; i < index; i++) {
        height += this.itemHeights[i] || estimatedItemHeight
      }
      
      return height
    },

    /**
     * 计算指定索引之后的总高度
     */
    calculateHeightAfterIndex(index) {
      const { items, estimatedItemHeight } = this.properties
      let height = 0
      
      for (let i = index + 1; i < items.length; i++) {
        height += this.itemHeights[i] || estimatedItemHeight
      }
      
      return height
    },

    /**
     * 更新总高度
     */
    updateTotalHeight() {
      const { items, estimatedItemHeight } = this.properties
      let totalHeight = 0
      
      for (let i = 0; i < items.length; i++) {
        totalHeight += this.itemHeights[i] || estimatedItemHeight
      }
      
      this.setData({ totalHeight })
    },

    /**
     * 测量可见项的实际高度
     */
    measureVisibleItems(startIndex, endIndex) {
      // 清空测量队列
      this.measureQueue = []
      
      // 添加需要测量的项
      for (let i = startIndex; i < endIndex; i++) {
        if (!this.itemHeights[i]) {
          this.measureQueue.push(i)
        }
      }
      
      // 开始测量
      if (this.measureQueue.length > 0) {
        this.processMeasureQueue()
      }
    },

    /**
     * 处理测量队列
     */
    processMeasureQueue() {
      if (this.measureQueue.length === 0) return
      
      const index = this.measureQueue.shift()
      
      // 使用 nextTick 确保 DOM 已渲染
      wx.nextTick(() => {
        this.measureItemHeight(index, () => {
          // 继续测量下一项
          if (this.measureQueue.length > 0) {
            this.processMeasureQueue()
          } else {
            // 所有项测量完成，更新总高度和占位高度
            this.updateTotalHeight()
            this.updatePlaceholderHeights()
          }
        })
      })
    },

    /**
     * 测量单项高度
     */
    measureItemHeight(index, callback) {
      const query = wx.createSelectorQuery().in(this)
      query.select(`#item-${index}`).boundingClientRect()
      query.exec((res) => {
        if (res[0] && res[0].height) {
          // 保存实际高度
          this.itemHeights[index] = res[0].height
        }
        
        if (callback) {
          callback()
        }
      })
    },

    /**
     * 更新占位高度
     */
    updatePlaceholderHeights() {
      const { startIndex, endIndex } = this.data
      
      const topPlaceholderHeight = this.calculateHeightBeforeIndex(startIndex)
      const bottomPlaceholderHeight = this.calculateHeightAfterIndex(endIndex - 1)
      
      this.setData({
        topPlaceholderHeight,
        bottomPlaceholderHeight
      })
    },

    /**
     * 滚动事件处理（使用节流优化性能）
     */
    onScroll: throttle(function(e) {
      const scrollTop = e.detail.scrollTop
      this.calculateVisibleItems(scrollTop)
    }, 16), // 60fps

    /**
     * 触底事件
     */
    onScrollToLower() {
      this.triggerEvent('loadmore')
    },

    /**
     * 刷新列表
     */
    refresh() {
      // 重置高度缓存
      this.itemHeights = {}
      
      // 重新计算
      this.updateTotalHeight()
      this.calculateVisibleItems(0)
      
      // 滚动到顶部
      this.setData({ scrollTop: 0 })
    },

    /**
     * 滚动到指定索引
     */
    scrollToIndex(index) {
      const scrollTop = this.calculateHeightBeforeIndex(index)
      this.setData({ scrollTop })
    }
  }
})
