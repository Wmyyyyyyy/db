// pages/user/collections/collections.js
const { request } = require('../../../utils/request')
const { isSuccess, getData, getErrorMessage } = require('../../../utils/response')
const { globalCache } = require('../../../utils/helpers')

Page({
  data: {
    // 当前标签页
    activeTab: 'all', // all, blog, question, dynamic
    
    // 收藏列表
    collections: [],
    
    // 分页
    page: 1,
    pageSize: 20,
    total: 0,
    hasMore: true,
    
    // 加载状态
    loading: false,
    showSkeleton: true,
    
    // 编辑模式
    editMode: false,
    selectedIds: [],
    
    // 分类筛选
    categories: [],
    selectedCategory: null,
    
    // 标签筛选
    tags: [],
    selectedTags: [],
    
    // 排序方式
    sortType: 'time', // time: 时间, title: 标题
    sortOrder: 'desc' // desc: 降序, asc: 升序
  },

  onLoad(options) {
    // 从参数获取初始标签页
    if (options.tab) {
      this.setData({ activeTab: options.tab })
    }
    
    // 加载收藏列表
    this.loadCollections()
    
    // 加载分类和标签
    this.loadCategories()
    this.loadTags()
  },

  /**
   * 加载收藏列表
   */
  async loadCollections(loadMore = false) {
    if (this.data.loading || (!loadMore && !this.data.hasMore && this.data.page > 1)) {
      return
    }

    this.setData({ loading: true })
    
    // 显示进度条
    const progressBar = this.selectComponent('#progressBar')
    if (progressBar && !loadMore) {
      progressBar.start()
    }

    try {
      const page = loadMore ? this.data.page + 1 : 1
      
      const params = {
        page: page,
        page_size: this.data.pageSize,
        sort: this.data.sortType,
        order: this.data.sortOrder
      }
      
      // 添加类型筛选
      if (this.data.activeTab !== 'all') {
        params.content_type = this.data.activeTab
      }
      
      // 添加分类筛选
      if (this.data.selectedCategory) {
        params.category = this.data.selectedCategory
      }
      
      // 添加标签筛选
      if (this.data.selectedTags.length > 0) {
        params.tags = this.data.selectedTags.join(',')
      }
      
      const response = await request({
        url: '/users/me/collections/',
        method: 'GET',
        data: params
      })

      if (isSuccess(response)) {
        const data = getData(response)
        let collections = data.items || []
        
        // 合并数据
        const newCollections = loadMore 
          ? [...this.data.collections, ...collections] 
          : collections
        
        this.setData({
          collections: newCollections,
          page: page,
          total: data.total || 0,
          hasMore: newCollections.length < (data.total || 0),
          showSkeleton: false
        })
        
        // 缓存数据（仅第一页）
        if (!loadMore) {
          const cacheKey = `collections_${this.data.activeTab}`
          globalCache.set(cacheKey, newCollections, 5 * 60 * 1000)
        }
        
        // 完成进度条
        if (progressBar && !loadMore) {
          progressBar.finish()
        }
      } else {
        if (progressBar && !loadMore) {
          progressBar.hide()
        }
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('加载收藏列表失败:', error)
      if (progressBar && !loadMore) {
        progressBar.hide()
      }
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
    } finally {
      this.setData({ loading: false })
    }
  },

  /**
   * 加载分类列表
   */
  async loadCategories() {
    try {
      const response = await request({
        url: '/users/me/collection-categories/',
        method: 'GET'
      })

      if (isSuccess(response)) {
        const data = getData(response)
        this.setData({
          categories: data.items || []
        })
      }
    } catch (error) {
      console.error('加载分类失败:', error)
    }
  },

  /**
   * 加载标签列表
   */
  async loadTags() {
    try {
      const response = await request({
        url: '/users/me/collection-tags/',
        method: 'GET'
      })

      if (isSuccess(response)) {
        const data = getData(response)
        this.setData({
          tags: data.items || []
        })
      }
    } catch (error) {
      console.error('加载标签失败:', error)
    }
  },

  /**
   * 切换标签页
   */
  switchTab(e) {
    const tab = e.currentTarget.dataset.tab
    
    if (tab === this.data.activeTab) {
      return
    }
    
    this.setData({
      activeTab: tab,
      collections: [],
      page: 1,
      hasMore: true,
      showSkeleton: true
    })
    
    this.loadCollections()
  },

  /**
   * 切换编辑模式
   */
  toggleEditMode() {
    this.setData({
      editMode: !this.data.editMode,
      selectedIds: []
    })
  },

  /**
   * 选择/取消选择收藏项
   */
  toggleSelect(e) {
    const id = e.currentTarget.dataset.id
    const selectedIds = [...this.data.selectedIds]
    const index = selectedIds.indexOf(id)
    
    if (index > -1) {
      selectedIds.splice(index, 1)
    } else {
      selectedIds.push(id)
    }
    
    this.setData({ selectedIds })
  },

  /**
   * 全选/取消全选
   */
  toggleSelectAll() {
    if (this.data.selectedIds.length === this.data.collections.length) {
      this.setData({ selectedIds: [] })
    } else {
      const allIds = this.data.collections.map(item => item.id)
      this.setData({ selectedIds: allIds })
    }
  },

  /**
   * 批量删除收藏
   */
  async batchDelete() {
    if (this.data.selectedIds.length === 0) {
      wx.showToast({
        title: '请选择要删除的收藏',
        icon: 'none'
      })
      return
    }

    wx.showModal({
      title: '确认删除',
      content: `确定要删除选中的 ${this.data.selectedIds.length} 个收藏吗？`,
      confirmText: '删除',
      confirmColor: '#d97a6a',
      success: async (res) => {
        if (res.confirm) {
          await this.performBatchDelete()
        }
      }
    })
  },

  /**
   * 执行批量删除
   */
  async performBatchDelete() {
    wx.showLoading({ title: '删除中...' })

    try {
      const response = await request({
        url: '/users/me/collections/batch-delete/',
        method: 'POST',
        data: {
          ids: this.data.selectedIds
        }
      })

      if (isSuccess(response)) {
        wx.showToast({
          title: '删除成功',
          icon: 'success'
        })
        
        // 退出编辑模式
        this.setData({
          editMode: false,
          selectedIds: []
        })
        
        // 重新加载列表
        this.loadCollections()
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('批量删除失败:', error)
      wx.showToast({
        title: '删除失败',
        icon: 'none'
      })
    } finally {
      wx.hideLoading()
    }
  },

  /**
   * 批量移动到分类
   */
  async batchMoveToCategory() {
    if (this.data.selectedIds.length === 0) {
      wx.showToast({
        title: '请选择要移动的收藏',
        icon: 'none'
      })
      return
    }

    // 显示分类选择器
    const categories = this.data.categories.map(cat => cat.name)
    
    wx.showActionSheet({
      itemList: categories,
      success: async (res) => {
        const category = this.data.categories[res.tapIndex]
        await this.performBatchMove(category.id)
      }
    })
  },

  /**
   * 执行批量移动
   */
  async performBatchMove(categoryId) {
    wx.showLoading({ title: '移动中...' })

    try {
      const response = await request({
        url: '/users/me/collections/batch-move/',
        method: 'POST',
        data: {
          ids: this.data.selectedIds,
          category_id: categoryId
        }
      })

      if (isSuccess(response)) {
        wx.showToast({
          title: '移动成功',
          icon: 'success'
        })
        
        // 退出编辑模式
        this.setData({
          editMode: false,
          selectedIds: []
        })
        
        // 重新加载列表
        this.loadCollections()
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('批量移动失败:', error)
      wx.showToast({
        title: '移动失败',
        icon: 'none'
      })
    } finally {
      wx.hideLoading()
    }
  },

  /**
   * 批量添加标签
   */
  async batchAddTags() {
    if (this.data.selectedIds.length === 0) {
      wx.showToast({
        title: '请选择要添加标签的收藏',
        icon: 'none'
      })
      return
    }

    // 显示标签选择器
    const tags = this.data.tags.map(tag => tag.name)
    
    wx.showActionSheet({
      itemList: tags,
      success: async (res) => {
        const tag = this.data.tags[res.tapIndex]
        await this.performBatchAddTag(tag.id)
      }
    })
  },

  /**
   * 执行批量添加标签
   */
  async performBatchAddTag(tagId) {
    wx.showLoading({ title: '添加中...' })

    try {
      const response = await request({
        url: '/users/me/collections/batch-add-tag/',
        method: 'POST',
        data: {
          ids: this.data.selectedIds,
          tag_id: tagId
        }
      })

      if (isSuccess(response)) {
        wx.showToast({
          title: '添加成功',
          icon: 'success'
        })
        
        // 重新加载列表
        this.loadCollections()
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('批量添加标签失败:', error)
      wx.showToast({
        title: '添加失败',
        icon: 'none'
      })
    } finally {
      wx.hideLoading()
    }
  },

  /**
   * 切换排序方式
   */
  changeSortType(e) {
    const type = e.currentTarget.dataset.type
    
    if (type === this.data.sortType) {
      // 切换排序顺序
      this.setData({
        sortOrder: this.data.sortOrder === 'desc' ? 'asc' : 'desc'
      })
    } else {
      // 切换排序类型
      this.setData({
        sortType: type,
        sortOrder: 'desc'
      })
    }
    
    // 重新加载
    this.setData({
      collections: [],
      page: 1,
      hasMore: true
    })
    this.loadCollections()
  },

  /**
   * 跳转到分类管理
   */
  goToCategories() {
    wx.navigateTo({
      url: '/pages/user/collection-categories/collection-categories'
    })
  },

  /**
   * 跳转到标签管理
   */
  goToTags() {
    wx.navigateTo({
      url: '/pages/user/collection-tags/collection-tags'
    })
  },

  /**
   * 跳转到详情页
   */
  goToDetail(e) {
    if (this.data.editMode) {
      return
    }
    
    const item = e.currentTarget.dataset.item
    const urlMap = {
      'blog': `/subpages/blog/detail/detail?id=${item.content_id}`,
      'question': `/subpages/question/detail/detail?id=${item.content_id}`,
      'dynamic': `/subpages/dynamic/detail/detail?id=${item.content_id}`
    }
    
    const url = urlMap[item.content_type]
    if (url) {
      wx.navigateTo({ url })
    }
  },

  /**
   * 触底加载更多
   */
  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.loadCollections(true)
    }
  },

  /**
   * 下拉刷新
   */
  onPullDownRefresh() {
    // 清除缓存
    const cacheKey = `collections_${this.data.activeTab}`
    globalCache.remove(cacheKey)
    
    this.setData({
      collections: [],
      page: 1,
      hasMore: true,
      showSkeleton: true
    })
    
    this.loadCollections().then(() => {
      wx.stopPullDownRefresh()
    })
  },

  /**
   * 页面显示时更新TabBar
   */
  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({
        selected: 3
      })
    }
  }
})
