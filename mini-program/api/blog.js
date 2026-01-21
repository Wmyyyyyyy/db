/**
 * 博客API接口
 */

const { request } = require('../utils/request')

/**
 * 获取博客列表
 * @param {Object} params - 查询参数
 * @param {Number} params.page - 页码
 * @param {Number} params.page_size - 每页数量
 * @returns {Promise} API响应
 */
function getBlogList(params) {
  return request({
    url: '/blogs/',
    method: 'GET',
    data: params
  })
}

/**
 * 获取博客详情
 * @param {Number} blogId - 博客ID
 * @returns {Promise} API响应
 */
function getBlogDetail(blogId) {
  console.log('=== getBlogDetail API 调用 ===')
  console.log('博客ID:', blogId)
  console.log('请求URL:', `/blogs/${blogId}/`)
  
  return request({
    url: `/blogs/${blogId}/`,
    method: 'GET'
  })
}

/**
 * 创建博客
 * @param {Object} data - 博客数据
 * @param {String} data.title - 标题
 * @param {String} data.content_markdown - Markdown内容
 * @param {String} data.summary - 摘要
 * @param {Array} data.tags - 标签ID数组
 * @returns {Promise} API响应
 */
function createBlog(data) {
  return request({
    url: '/blogs/',
    method: 'POST',
    data: data
  })
}

/**
 * 更新博客
 * @param {Number} blogId - 博客ID
 * @param {Object} data - 博客数据
 * @returns {Promise} API响应
 */
function updateBlog(blogId, data) {
  return request({
    url: `/blogs/${blogId}/`,
    method: 'PUT',
    data: data
  })
}

/**
 * 删除博客
 * @param {Number} blogId - 博客ID
 * @returns {Promise} API响应
 */
function deleteBlog(blogId) {
  return request({
    url: `/blogs/${blogId}/`,
    method: 'DELETE'
  })
}

/**
 * 点赞博客
 * @param {Number} blogId - 博客ID
 * @returns {Promise} API响应
 */
function likeBlog(blogId) {
  return request({
    url: `/blogs/${blogId}/like/`,
    method: 'POST'
  })
}

/**
 * 收藏博客
 * @param {Number} blogId - 博客ID
 * @returns {Promise} API响应
 */
function collectBlog(blogId) {
  return request({
    url: `/blogs/${blogId}/collect/`,
    method: 'POST'
  })
}

module.exports = {
  getBlogList,
  getBlogDetail,
  createBlog,
  updateBlog,
  deleteBlog,
  likeBlog,
  collectBlog
}
