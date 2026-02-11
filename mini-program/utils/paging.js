/**
 * Paging - 分页管理类
 * 
 * 移植自July Client，优化后适配mini-program项目
 * 
 * 功能特性：
 * 1. 防重复请求（locker机制）
 * 2. 数据累加器（accumulator）
 * 3. 自动判断是否还有更多数据
 * 4. 支持参数动态更新
 * 5. 支持重置和刷新
 * 
 * 使用示例：
 * ```javascript
 * const { Paging } = require('../../utils/paging')
 * 
 * Page({
 *   onLoad() {
 *     this.blogPaging = new Paging('/blogs/', {}, 1, 20)
 *     this.loadBlogs()
 *   },
 * 
 *   async loadBlogs() {
 *     const result = await this.blogPaging.getMore()
 *     if (result) {
 *       this.setData({
 *         blogs: result.accumulator,
 *         hasMore: result.hasMore
 *       })
 *     }
 *   },
 * 
 *   onReachBottom() {
 *     if (this.data.hasMore) {
 *       this.loadBlogs()
 *     }
 *   },
 * 
 *   onPullDownRefresh() {
 *     this.blogPaging.reset()
 *     this.setData({ blogs: [] })
 *     this.loadBlogs().then(() => {
 *       wx.stopPullDownRefresh()
 *     })
 *   }
 * })
 * ```
 */

const { get } = require('./request')
const { isSuccess, getData } = require('./response')

class Paging {
  /**
   * 构造函数
   * @param {string} url - API接口地址（相对路径，如 '/blogs/'）
   * @param {object} params - 请求参数（不包含page和page_size）
   * @param {number} page - 起始页码（默认1）
   * @param {number} size - 每页数量（默认20）
   */
  constructor(url, params = {}, page = 1, size = 20) {
    this.url = url
    this.params = params
    this.page = page
    this.size = size
    this.hasMore = true
    this.locker = false
    this.accumulator = []
  }

  /**
   * 获取更多数据
   * @returns {Promise<object|null>} 返回数据对象或null
   * 
   * 返回对象结构：
   * {
   *   hasMore: boolean,      // 是否还有更多数据
   *   items: array,          // 当前页数据
   *   accumulator: array,    // 累积的所有数据
   *   total: number,         // 总记录数
   *   page: number,          // 当前页码
   *   totalPages: number     // 总页数
   * }
   */
  async getMore() {
    // 如果没有更多数据或正在加载，直接返回
    if (!this.hasMore || !this._getLocker()) {
      return null
    }

    try {
      const data = await this._getData()
      return data
    } catch (error) {
      console.error('[Paging] 获取数据失败:', error)
      return null
    } finally {
      this._releaseLocker()
    }
  }

  /**
   * 获取数据（内部方法）
   * @private
   */
  async _getData() {
    // 构建请求参数
    const params = {
      ...this.params,
      page: this.page,
      page_size: this.size
    }

    // 发起请求
    const response = await get(this.url, params)

    // 检查响应是否成功
    if (!isSuccess(response)) {
      console.error('[Paging] API响应失败:', response.message || '未知错误')
      return null
    }

    // 获取响应数据
    const data = getData(response)

    // 检查数据格式
    if (!data || !data.items) {
      console.warn('[Paging] 响应数据格式不正确，缺少items字段')
      this.hasMore = false
      return null
    }

    // 判断是否还有更多数据
    if (data.items.length === 0) {
      // 当前页没有数据，说明没有更多了
      this.hasMore = false
    } else if (data.items.length < this.size) {
      // 当前页数据少于每页数量，说明是最后一页
      this.hasMore = false
    } else if (data.total && this.accumulator.length + data.items.length >= data.total) {
      // 如果有total字段，检查累积数据是否已达到总数
      this.hasMore = false
    }

    // 累加数据
    this.accumulator = this.accumulator.concat(data.items)

    // 页码自增
    this.page++

    // 返回结果
    return {
      hasMore: this.hasMore,
      items: data.items,
      accumulator: this.accumulator,
      total: data.total || 0,
      page: this.page - 1,  // 返回当前已加载的页码
      totalPages: data.total_pages || 0
    }
  }

  /**
   * 获取锁（防止重复请求）
   * @private
   * @returns {boolean} 是否成功获取锁
   */
  _getLocker() {
    if (this.locker) {
      console.log('[Paging] 正在加载中，请勿重复请求')
      return false
    }
    this.locker = true
    return true
  }

  /**
   * 释放锁
   * @private
   */
  _releaseLocker() {
    this.locker = false
  }

  /**
   * 重置分页器
   * 用于下拉刷新或重新加载数据
   */
  reset() {
    this.page = 1
    this.hasMore = true
    this.accumulator = []
    this.locker = false
    console.log('[Paging] 分页器已重置')
  }

  /**
   * 更新请求参数
   * 更新参数后会自动重置分页器
   * @param {object} params - 新的请求参数
   */
  updateParams(params) {
    this.params = { ...this.params, ...params }
    this.reset()
    console.log('[Paging] 参数已更新:', this.params)
  }

  /**
   * 设置每页数量
   * @param {number} size - 每页数量
   */
  setPageSize(size) {
    this.size = size
    this.reset()
    console.log('[Paging] 每页数量已更新:', size)
  }

  /**
   * 获取当前状态
   * @returns {object} 当前状态对象
   */
  getState() {
    return {
      url: this.url,
      params: this.params,
      page: this.page,
      size: this.size,
      hasMore: this.hasMore,
      isLoading: this.locker,
      totalItems: this.accumulator.length
    }
  }

  /**
   * 清空累积数据（不重置页码）
   * 用于特殊场景，如筛选条件变化但不想重新从第一页加载
   */
  clearAccumulator() {
    this.accumulator = []
    console.log('[Paging] 累积数据已清空')
  }
}

module.exports = { Paging }
