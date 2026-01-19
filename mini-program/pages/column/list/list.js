/**
 * 专栏列表页面
 */

const { getColumnList } = require('../../../api/column')
const { isSuccess, getData, getErrorMessage } = require('../../../utils/response')

Page({
  /**
   * 页面数据
   */
  data: {
    columns: [],
    page: 1,
    pageSize: 20,
    total: 0,
    loading: false,
    hasMore: true
  },

  /**
   * 生命周期 - 页面加载
   */
  onLoad(options) {
    this.loadColumns()
  },

  /**
   * 加载专栏列表
   */
  async loadColumns() {
    if (this.data.loading || !this.data.hasMore) {
      return
    }

    this.setData({ loading: true })

    try {
      const response = await getColumnList({
        page: this.data.page,
        page_size: this.data.pageSize
      })

      if (isSuccess(response)) {
        const data = getData(response)
        const newColumns = this.data.page === 1 
          ? data.items 
          : [...this.data.columns, ...data.items]

        this.setData({
          columns: newColumns,
          total: data.total,
          hasMore: newColumns.length < data.total
        })
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('加载专栏列表失败:', error)
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
    } finally {
      this.setData({ loading: false })
    }
  },

  /**
   * 下拉刷新
   */
  onPullDownRefresh() {
    this.setData({
      page: 1,
      columns: [],
      hasMore: true
    })
    
    this.loadColumns().then(() => {
      wx.stopPullDownRefresh()
    })
  },

  /**
   * 上拉加载更多
   */
  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.setData({
        page: this.data.page + 1
      })
      this.loadColumns()
    }
  },

  /**
   * 分享
   */
  onShareAppMessage() {
    return {
      title: '静心启慧 - 专栏',
      path: '/pages/column/list/list'
    }
  }
})
