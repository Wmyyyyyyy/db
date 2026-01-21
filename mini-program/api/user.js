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
function uploadAvatar(filePath) {
  return new Promise((resolve, reject) => {
    const token = wx.getStorageSync('token')
    const app = getApp()
    
    wx.uploadFile({
      url: `${app.globalData.apiBaseUrl}/users/me/avatar/`,
      filePath: filePath,
      name: 'file',  // 后端接收的字段名是 'file'
      header: {
        'Authorization': token ? `Bearer ${token}` : ''
      },
      success: (res) => {
        try {
          const data = JSON.parse(res.data)
          resolve(data)
        } catch (error) {
          console.error('解析响应失败:', error)
          reject(error)
        }
      },
      fail: (err) => {
        console.error('上传失败:', err)
        reject(err)
      }
    })
  })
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
  getFollowersList
}
