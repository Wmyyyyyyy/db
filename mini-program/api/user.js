/**
 * 用户API接口
 */

const { request } = require('../utils/request')

/**
 * 获取用户信息
 * @param {Number} userId - 用户ID
 * @returns {Promise} API响应
 */
function getUserInfo(userId) {
  return request({
    url: `/users/${userId}/`,
    method: 'GET'
  })
}

/**
 * 获取用户个人资料（包含统计信息）
 * @param {Number} userId - 用户ID
 * @returns {Promise} API响应
 */
function getUserProfile(userId) {
  return request({
    url: `/users/${userId}/`,
    method: 'GET'
  })
}

/**
 * 获取当前用户信息
 * @returns {Promise} API响应
 */
function getCurrentUserInfo() {
  return request({
    url: '/users/me/',
    method: 'GET'
  })
}

/**
 * 更新用户信息
 * @param {Object} data - 用户数据
 * @param {String} data.nickname - 昵称
 * @param {String} data.bio - 个人简介
 * @returns {Promise} API响应
 */
function updateUserInfo(data) {
  return request({
    url: '/users/me/',
    method: 'PUT',
    data: data
  })
}

/**
 * 上传头像
 * @param {String} filePath - 本地文件路径
 * @returns {Promise} API响应
 */
async function uploadAvatar(filePath) {
  try {
    // 导入图片处理工具
    const { ImageCompressor, ImageUploader } = require('../utils/image')
    
    // 先压缩图片（头像使用较小尺寸）
    const compressedPath = await ImageCompressor.compressImage(filePath, {
      quality: 80,
      compressedWidth: 300,   // 头像最大宽度
      compressedHeight: 300   // 头像最大高度
    })
    
    // 上传压缩后的图片
    const result = await ImageUploader.uploadImage(compressedPath, {
      type: 'avatar',         // 头像类型
      quality: 80,            // 固定80%
      generate_sizes: true    // 生成多尺寸
    })
    
    // 返回标准响应格式
    return {
      code: 200,
      message: 'success',
      data: {
        url: result.compressed_url || result.original_url,
        compressed_url: result.compressed_url,
        original_url: result.original_url,
        size_variants: result.size_variants
      }
    }
  } catch (error) {
    console.error('上传头像失败:', error)
    throw error
  }
}

/**
 * 获取用户的博客列表
 * @param {Number} userId - 用户ID
 * @param {Object} params - 查询参数
 * @returns {Promise} API响应
 */
function getUserBlogs(userId, params) {
  return request({
    url: `/users/${userId}/blogs/`,
    method: 'GET',
    data: params
  })
}

/**
 * 获取用户的问答列表
 * @param {Number} userId - 用户ID
 * @param {Object} params - 查询参数
 * @returns {Promise} API响应
 */
function getUserQuestions(userId, params) {
  return request({
    url: `/users/${userId}/questions/`,
    method: 'GET',
    data: params
  })
}

/**
 * 获取用户的动态列表
 * @param {Number} userId - 用户ID
 * @param {Object} params - 查询参数
 * @returns {Promise} API响应
 */
function getUserDynamics(userId, params) {
  return request({
    url: `/users/${userId}/dynamics/`,
    method: 'GET',
    data: params
  })
}

/**
 * 关注/取消关注用户（切换关注状态）
 * @param {Number} userId - 用户ID
 * @returns {Promise} API响应
 */
function followUser(userId) {
  return request({
    url: `/users/${userId}/follow/`,
    method: 'POST'
  })
}

/**
 * 取消关注用户（实际上调用同一个接口，后端会自动切换状态）
 * @param {Number} userId - 用户ID
 * @returns {Promise} API响应
 */
function unfollowUser(userId) {
  return request({
    url: `/users/${userId}/follow/`,
    method: 'POST'
  })
}

/**
 * 获取关注列表
 * @param {Number} userId - 用户ID
 * @param {Object} params - 查询参数
 * @returns {Promise} API响应
 */
function getFollowingList(userId, params) {
  return request({
    url: `/users/${userId}/following/`,
    method: 'GET',
    data: params
  })
}

/**
 * 获取粉丝列表
 * @param {Number} userId - 用户ID
 * @param {Object} params - 查询参数
 * @returns {Promise} API响应
 */
function getFollowersList(userId, params) {
  return request({
    url: `/users/${userId}/followers/`,
    method: 'GET',
    data: params
  })
}

/**
 * 获取用户会话列表
 * @returns {Promise} API响应
 */
function getUserSessions() {
  return request({
    url: '/users/sessions/',
    method: 'GET'
  })
}

/**
 * 撤销指定会话
 * @param {Number} sessionId - 会话ID
 * @returns {Promise} API响应
 */
function revokeSession(sessionId) {
  return request({
    url: `/users/sessions/${sessionId}/`,
    method: 'DELETE'
  })
}

/**
 * 撤销所有其他会话
 * @returns {Promise} API响应
 */
function revokeAllSessions() {
  return request({
    url: '/users/sessions/revoke-all/',
    method: 'DELETE'
  })
}

module.exports = {
  getUserInfo,
  getUserProfile,
  getCurrentUserInfo,
  updateUserInfo,
  uploadAvatar,
  getUserBlogs,
  getUserQuestions,
  getUserDynamics,
  followUser,
  unfollowUser,
  getFollowingList,
  getFollowersList,
  getUserSessions,
  revokeSession,
  revokeAllSessions
}
