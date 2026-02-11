// pages/tag/list/list.js
const { getTags } = require('../../../api/common')
const { isSuccess, getData, getErrorMessage } = require('../../../utils/response')

Page({
  data: {
    tags: [],
    loading: false,
    searchKeyword: ''
  },

  onLoad() {
    this.loadTags()
  },

  /**
   * 加载标签列表
   */
  async loadTags() {
    if (this.data.loading) return

    this.setData({ loading: true })

    try {
      const params = {}
      if (this.data.searchKeyword) {
        params.q = this.data.searchKeyword
      }

      const response = await getTags(params)

      if (isSuccess(response)) {
        const data = getData(response)
        let tags = []
        
        // 处理响应数据格式
        if (data && data.items) {
          tags = data.items
        } else if (Array.isArray(data)) {
          tags = data
        }
        
        this.setData({
          tags: tags
        })
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('加载标签失败:', error)
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
    } finally {
      this.setData({ loading: false })
    }
  },

  /**
   * 搜索标签
   */
  onSearchInput(e) {
    const keyword = e.detail.value
    this.setData({ searchKeyword: keyword })
    
    // 防抖搜索
    clearTimeout(this.searchTimer)
    this.searchTimer = setTimeout(() => {
      this.loadTags()
    }, 300)
  },

  /**
   * 标签点击
   */
  handleTagTap(e) {
    const tag = e.currentTarget.dataset.tag
    wx.navigateTo({
      url: `/pages/search/search?tag=${tag.name}`
    })
  },

  /**
   * 下拉刷新
   */
  onPullDownRefresh() {
    this.loadTags().then(() => {
      wx.stopPullDownRefresh()
    })
  }
})
