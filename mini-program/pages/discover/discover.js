// pages/discover/discover.js
const { getBlogList } = require('../../api/blog')
const { getTags, getHotTags } = require('../../api/common')
const { isSuccess, getData, getErrorMessage } = require('../../utils/response')

Page({
  data: {
    hotTags: [],
    recommendBlogs: [],
    loading: false
  },

  onLoad() {
    this.loadHotTags()
    this.loadRecommendBlogs()
  },

  onShow() {
    // 每次显示页面时刷新数据
    this.loadRecommendBlogs()
  },

  /**
   * 加载热门标签
   */
  async loadHotTags() {
    try {
      const response = await getHotTags({ limit: 10 })
      if (isSuccess(response)) {
        const data = getData(response)
        // 直接使用返回的数据数组
        this.setData({
          hotTags: data || []
        })
      }
    } catch (error) {
      console.error('加载热门标签失败:', error)
    }
  },

  /**
   * 加载推荐博客
   */
  async loadRecommendBlogs() {
    if (this.data.loading) return

    this.setData({ loading: true })

    try {
      const response = await getBlogList({
        page: 1,
        page_size: 10,
        sort: 'hot' // 按热度排序
      })

      if (isSuccess(response)) {
        const data = getData(response)
        this.setData({
          recommendBlogs: data.items || []
        })
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('加载推荐内容失败:', error)
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
    } finally {
      this.setData({ loading: false })
    }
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
    Promise.all([
      this.loadHotTags(),
      this.loadRecommendBlogs()
    ]).then(() => {
      wx.stopPullDownRefresh()
    })
  }
})
