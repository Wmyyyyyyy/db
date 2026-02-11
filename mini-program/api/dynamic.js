/**
 * 动态API接口
 */

const { request } = require('../utils/request')

/**
 * 获取动态列表
 * @param {Object} params - 查询参数
 * @param {Number} params.page - 页码
 * @param {Number} params.page_size - 每页数量
 * @param {String} params.sort - 排序方式
 * @returns {Promise} API响应
 */
function getDynamicList(params) {
  return request({
    url: '/dynamics/',
    method: 'GET',
    data: params
  })
}

/**
 * 获取动态详情
 * @param {Number} dynamicId - 动态ID
 * @returns {Promise} API响应
 */
function getDynamicDetail(dynamicId) {
  return request({
    url: `/dynamics/${dynamicId}/`,
    method: 'GET'
  })
}

/**
 * 创建动态
 * @param {Object} data - 动态数据
 * @param {String} data.content - 动态内容
 * @param {Array} data.images - 图片URL数组
 * @param {Number} data.topic_id - 话题ID（可选）
 * @param {Object} data.location - 位置信息（可选）
 * @returns {Promise} API响应
 */
function createDynamic(data) {
  return request({
    url: '/dynamics/',
    method: 'POST',
    data: data
  })
}

/**
 * 删除动态
 * @param {Number} dynamicId - 动态ID
 * @returns {Promise} API响应
 */
function deleteDynamic(dynamicId) {
  return request({
    url: `/dynamics/${dynamicId}/`,
    method: 'DELETE'
  })
}

/**
 * 点赞动态
 * @param {Number} dynamicId - 动态ID
 * @returns {Promise} API响应
 */
function likeDynamic(dynamicId) {
  return request({
    url: `/dynamics/${dynamicId}/like/`,
    method: 'POST'
  })
}

/**
 * 取消点赞动态
 * @param {Number} dynamicId - 动态ID
 * @returns {Promise} API响应
 */
function unlikeDynamic(dynamicId) {
  return request({
    url: `/dynamics/${dynamicId}/unlike/`,
    method: 'POST'
  })
}

module.exports = {
  getDynamicList,
  getDynamicDetail,
  createDynamic,
  deleteDynamic,
  likeDynamic,
  unlikeDynamic
}
