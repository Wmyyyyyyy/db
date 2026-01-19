// pages/blog/list/list.js
const { getBlogList } = require('../../../api/blog')
const { isSuccess, getData, getErrorMessage, getPaginationData } = require('../../../utils/response')

Page({
  /**
   * 页面的初始数据
   */
  data: {
    blogs: [],
    page: 1,
    pageSize: 20,
    total: 0,
    totalPages: 0,
    loading: false,
    hasMore: true,
    isEmpty: false
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    this.loadBlogs()
  },

  /**
   * 加载博客列表
   */
  async loadBlogs() {
    if (this.data.loading || !this.data.hasMore) return
    
    this.setData({ loading: true })

    try {
      const response = await getBlogList({
        page: this.data.page,
        page_size: this.data.pageSize
      })

      if (isSuccess(response)) {
        const paginationData = getPaginationData(response)
        const newBlogs = this.data.page === 1 
          ? paginationData.items 
          : [...this.data.blogs, ...paginationData.items]
        
        this.setData({
          blogs: newBlogs,
          total: paginationData.total,
          totalPages: paginationData.totalPages,
          hasMore: newBlogs.length < paginationData.total,
          isEmpty: newBlogs.length === 0
        })
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none',
          duration: 2000
        })
      }
    } catch (error) {
      console.error('加载博客列表失败:', error)
      wx.showToast({
        title: '加载失败，请重试',
        icon: 'none',
        duration: 2000
      })
    } finally {
      this.setData({ loading: false })
      wx.stopPullDownRefresh()
    }
  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh() {
    this.setData({
      page: 1,
      blogs: [],
      hasMore: true,
      isEmpty: false
    })
    this.loadBlogs()
  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.setData({
        page: this.data.page + 1
      })
      this.loadBlogs()
    }
  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage() {
    return {
      title: '静心启慧 - 博客列表',
      path: '/pages/blog/list/list'
    }
  }
})
