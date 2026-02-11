/**
 * BaseModel - 基础Model类
 * 
 * 所有业务Model的基类，提供统一的API调用和分页管理
 * 
 * 功能特性：
 * 1. 统一的HTTP请求封装（GET、POST、PUT、DELETE）
 * 2. 分页器创建和管理
 * 3. 响应数据统一处理
 * 4. 错误处理和日志记录
 * 
 * 使用示例：
 * ```javascript
 * const { BaseModel } = require('./base')
 * 
 * class BlogModel extends BaseModel {
 *   constructor() {
 *     super()
 *     this.baseUrl = '/blogs'
 *   }
 * 
 *   getBlogPaging(params = {}) {
 *     return this.createPaging(this.baseUrl + '/', params)
 *   }
 * 
 *   async getBlogDetail(blogId) {
 *     return await this.get(`/${blogId}/`)
 *   }
 * }
 * 
 * module.exports = new BlogModel()
 * ```
 */

const { Paging } = require('../utils/paging')
const { get, post, put, del } = require('../utils/request')
const { isSuccess, getData, getErrorMessage } = require('../utils/response')

class BaseModel {
  constructor() {
    /**
     * 基础URL路径
     * 子类需要在构造函数中设置
     * 例如：this.baseUrl = '/blogs'
     */
    this.baseUrl = ''
  }

  /**
   * 创建分页器
   * @param {string} url - API接口地址（完整路径或相对于baseUrl的路径）
   * @param {object} params - 请求参数
   * @param {number} page - 起始页码（默认1）
   * @param {number} size - 每页数量（默认20）
   * @returns {Paging} 分页器实例
   */
  createPaging(url, params = {}, page = 1, size = 20) {
    const fullUrl = url.startsWith('/') ? url : this.baseUrl + url
    return new Paging(fullUrl, params, page, size)
  }

  /**
   * GET请求
   * @param {string} url - API接口地址（相对于baseUrl）
   * @param {object} params - 请求参数
   * @returns {Promise<object>} 响应对象
   */
  async get(url, params = {}) {
    const fullUrl = this.baseUrl + url
    try {
      const response = await get(fullUrl, params)
      this._logRequest('GET', fullUrl, params, response)
      return response
    } catch (error) {
      this._logError('GET', fullUrl, error)
      throw error
    }
  }

  /**
   * POST请求
   * @param {string} url - API接口地址（相对于baseUrl）
   * @param {object} data - 请求数据
   * @returns {Promise<object>} 响应对象
   */
  async post(url, data = {}) {
    const fullUrl = this.baseUrl + url
    try {
      const response = await post(fullUrl, data)
      this._logRequest('POST', fullUrl, data, response)
      return response
    } catch (error) {
      this._logError('POST', fullUrl, error)
      throw error
    }
  }

  /**
   * PUT请求
   * @param {string} url - API接口地址（相对于baseUrl）
   * @param {object} data - 请求数据
   * @returns {Promise<object>} 响应对象
   */
  async put(url, data = {}) {
    const fullUrl = this.baseUrl + url
    try {
      const response = await put(fullUrl, data)
      this._logRequest('PUT', fullUrl, data, response)
      return response
    } catch (error) {
      this._logError('PUT', fullUrl, error)
      throw error
    }
  }

  /**
   * DELETE请求
   * @param {string} url - API接口地址（相对于baseUrl）
   * @returns {Promise<object>} 响应对象
   */
  async delete(url) {
    const fullUrl = this.baseUrl + url
    try {
      const response = await del(fullUrl)
      this._logRequest('DELETE', fullUrl, {}, response)
      return response
    } catch (error) {
      this._logError('DELETE', fullUrl, error)
      throw error
    }
  }

  /**
   * 记录请求日志（内部方法）
   * @private
   */
  _logRequest(method, url, data, response) {
    if (isSuccess(response)) {
      console.log(`[Model] ${method} ${url} - 成功`)
    } else {
      console.warn(`[Model] ${method} ${url} - 失败:`, getErrorMessage(response))
    }
  }

  /**
   * 记录错误日志（内部方法）
   * @private
   */
  _logError(method, url, error) {
    console.error(`[Model] ${method} ${url} - 错误:`, error)
  }

  /**
   * 处理响应数据
   * 统一的响应数据提取和错误处理
   * @param {object} response - API响应对象
   * @param {string} errorMessage - 自定义错误提示（可选）
   * @returns {object|null} 数据对象或null
   */
  handleResponse(response, errorMessage = '操作失败') {
    if (isSuccess(response)) {
      return getData(response)
    } else {
      const message = getErrorMessage(response) || errorMessage
      wx.showToast({
        title: message,
        icon: 'none',
        duration: 2000
      })
      return null
    }
  }

  /**
   * 显示加载提示
   * @param {string} title - 提示文字
   */
  showLoading(title = '加载中...') {
    wx.showLoading({
      title: title,
      mask: true
    })
  }

  /**
   * 隐藏加载提示
   */
  hideLoading() {
    wx.hideLoading()
  }

  /**
   * 显示成功提示
   * @param {string} title - 提示文字
   */
  showSuccess(title = '操作成功') {
    wx.showToast({
      title: title,
      icon: 'success',
      duration: 2000
    })
  }

  /**
   * 显示错误提示
   * @param {string} title - 提示文字
   */
  showError(title = '操作失败') {
    wx.showToast({
      title: title,
      icon: 'none',
      duration: 2000
    })
  }
}

module.exports = { BaseModel }
