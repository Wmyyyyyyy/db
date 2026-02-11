/**
 * 公共API接口
 */

const { request } = require('../utils/request')

/**
 * 获取首页内容流（聚合内容）
 * @param {Object} params - 查询参数
 * @param {String} params.tab - Tab类型: 'recommend'推荐, 'following'关注
 * @param {String} params.sort - 排序方式: 'hot'热门
 * @param {Number} params.page - 页码
 * @param {Number} params.page_size - 每页数量
 * @returns {Promise} API响应
 */
function getFeed(params) {
  return request({
    url: '/home/feed/',
    method: 'GET',
    data: params
  })
}

/**
 * 获取首页内容流（聚合内容）- 兼容旧接口
 * @deprecated 使用 getFeed 代替
 */
function getHomeFeed(params) {
  return getFeed(params)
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

/**
 * 获取标签列表
 * @param {Object} params - 查询参数
 * @param {String} params.q - 搜索关键词（可选）
 * @param {Number} params.limit - 返回数量限制（可选，默认50）
 * @returns {Promise} API响应
 */
function getTags(params = {}) {
  return request({
    url: '/tags/',
    method: 'GET',
    data: params
  })
}

/**
 * 获取热门标签
 * @param {Object} params - 查询参数
 * @param {Number} params.limit - 返回数量限制（可选，默认20）
 * @returns {Promise} API响应
 */
function getHotTags(params = {}) {
  // 使用现有的 /tags/ 接口，按使用次数排序
  return request({
    url: '/tags/',
    method: 'GET',
    data: {
      sort: 'popular',  // 按使用次数排序
      page_size: params.limit || 20  // 使用 page_size 参数
    }
  })
}

module.exports = {
  getFeed,
  getHomeFeed,
  search,
  getSuggestions,
  getHotKeywords,
  getTags,
  getHotTags
}


/**
 * 获取网站统计概览
 * @returns {Promise} API响应
 */
function getStatisticsOverview() {
  return request({
    url: '/statistics/overview/',
    method: 'GET'
  })
}

module.exports = {
  getFeed,
  getHomeFeed,
  search,
  getSuggestions,
  getHotKeywords,
  getTags,
  getHotTags,
  getStatisticsOverview
}
