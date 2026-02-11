/**
 * 专栏列表页面
 */

const { getColumnList } = require('../../../api/column')
const { isSuccess, getData, getErrorMessage, getPaginationData } = require('../../../utils/response')
const { formatItems } = require('../../../utils/data-formatter')

Page({
  /**
   * 页面数据
   */
  data: {
    columns: [],
    page: 1,
    pageSize: 20,
    total: 0,
    totalPages: 0,
    loading: false,
    hasMore: true,
    isEmpty: false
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

      console.log('专栏列表API响应:', response)

      if (isSuccess(response)) {
        const paginationData = getPaginationData(response)
        console.log('原始专栏数据:', paginationData.items)
        
        // 格式化专栏数据
        const formattedItems = formatItems(paginationData.items, 'column')
        console.log('格式化后的专栏数据:', formattedItems)
        
        const newColumns = this.data.page === 1 
          ? formattedItems 
          : [...this.data.columns, ...formattedItems]

        this.setData({
          columns: newColumns,
          total: paginationData.total,
          totalPages: paginationData.totalPages,
          hasMore: newColumns.length < paginationData.total,
          isEmpty: newColumns.length === 0
        })
        
        console.log('专栏列表setData完成，当前数量:', this.data.columns.length)
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none',
          duration: 2000
        })
      }
    } catch (error) {
      console.error('加载专栏列表失败:', error)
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
   * 下拉刷新
   */
  onPullDownRefresh() {
    this.setData({
      page: 1,
      columns: [],
      hasMore: true,
      isEmpty: false
    })
    this.loadColumns()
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
