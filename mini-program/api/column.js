/**
 * 专栏相关API
 */

const { request } = require('../utils/request')

/**
 * 获取专栏列表
 * @param {Object} params - 查询参数
 * @param {number} params.page - 页码
 * @param {number} params.page_size - 每页数量
 * @param {string} params.ordering - 排序方式 (subscribers, -subscribers, created_at, -created_at)
 * @returns {Promise}
 */
function getColumnList(params = {}) {
  return request({
    url: '/columns/',
    method: 'GET',
    data: params
  })
}

/**
 * 获取专栏详情
 * @param {number} columnId - 专栏ID
 * @returns {Promise}
 */
function getColumnDetail(columnId) {
  return request({
    url: `/columns/${columnId}/`,
    method: 'GET'
  })
}

/**
 * 获取专栏文章列表
 * @param {number} columnId - 专栏ID
 * @param {Object} params - 查询参数
 * @param {number} params.page - 页码
 * @param {number} params.page_size - 每页数量
 * @returns {Promise}
 */
function getColumnPosts(columnId, params = {}) {
  return request({
    url: `/columns/${columnId}/posts/`,
    method: 'GET',
    data: params
  })
}

/**
 * 订阅专栏
 * @param {number} columnId - 专栏ID
 * @returns {Promise}
 */
function subscribeColumn(columnId) {
  return request({
    url: `/columns/${columnId}/subscribe/`,
    method: 'POST'
  })
}

/**
 * 取消订阅专栏
 * @param {number} columnId - 专栏ID
 * @returns {Promise}
 */
function unsubscribeColumn(columnId) {
  return request({
    url: `/columns/${columnId}/unsubscribe/`,
    method: 'POST'
  })
}

/**
 * 获取我订阅的专栏列表
 * @param {Object} params - 查询参数
 * @returns {Promise}
 */
function getMySubscriptions(params = {}) {
  return request({
    url: '/columns/my-subscriptions/',
    method: 'GET',
    data: params
  })
}

/**
 * 创建专栏
 * @param {Object} data - 专栏数据
 * @returns {Promise} API响应
 */
function createColumn(data) {
  return request({
    url: '/columns/',
    method: 'POST',
    data
  })
}

module.exports = {
  getColumnList,
  getColumnDetail,
  createColumn,
  getColumnPosts,
  subscribeColumn,
  unsubscribeColumn,
  getMySubscriptions
}
