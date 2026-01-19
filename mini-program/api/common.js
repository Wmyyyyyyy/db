/**
 * 公共API接口
 */

const { request } = require('../utils/request')

/**
 * 获取首页内容流（聚合内容）
 * @param {Object} params - 查询参数
 * @param {String} params.tab - Tab类型: 'recommend'推荐, 'following'关注, 'latest'最新
 * @param {Number} params.page - 页码
 * @param {Number} params.page_size - 每页数量
 * @returns {Promise} API响应
 */
function getHomeFeed(params) {
  return request({
    url: '/home/feed/',
    method: 'GET',
    data: params
  })
}

/**
 * 全局搜索
 * @param {Object} params - 查询参数
 * @param {String} params.q - 搜索关键词
 * @param {String} params.type - 搜索类型（可选）
 * @returns {Promise} API响应
 */
function search(params) {
  return request({
    url: '/search/',
    method: 'GET',
    data: params
  })
}

/**
 * 获取搜索建议
 * @param {Object} params - 查询参数
 * @param {String} params.q - 搜索关键词前缀
 * @returns {Promise} API响应
 */
function getSuggestions(params) {
  return request({
    url: '/search/suggestions/',
    method: 'GET',
    data: params
  })
}

/**
 * 获取热门搜索词
 * @returns {Promise} API响应
 */
function getHotKeywords() {
  return request({
    url: '/search/hot-keywords/',
    method: 'GET'
  })
}

module.exports = {
  getHomeFeed,
  search,
  getSuggestions,
  getHotKeywords
}
