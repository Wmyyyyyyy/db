import request from '@/utils/request'

/**
 * 用户相关API
 */
export const userApi = {
  /**
   * 获取用户列表
   * @param {Object} params - 查询参数
   */
  getUsers(params) {
    return request({
      url: '/users/',
      method: 'get',
      params,
    })
  },

  /**
   * 获取当前用户信息
   */
  getCurrentUser() {
    return request({
      url: '/users/me/',
      method: 'get',
    })
  },

  /**
   * 更新用户信息
   * @param {Object} data - 用户信息
   * @param {string} data.nickname - 昵称
   * @param {string} data.bio - 个人简介
   */
  updateProfile(data) {
    return request({
      url: '/users/me/',
      method: 'put',
      data,
    })
  },

  /**
   * 上传头像
   * @param {FormData} formData - 包含图片文件的FormData
   */
  uploadAvatar(formData) {
    return request({
      url: '/users/me/avatar/',
      method: 'post',
      data: formData,
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
  },

  /**
   * 获取用户公开信息
   * @param {number} userId - 用户ID
   */
  getUserProfile(userId) {
    return request({
      url: `/users/${userId}/`,
      method: 'get',
    })
  },

  /**
   * 获取用户的博客列表
   * @param {number} userId - 用户ID
   * @param {Object} params - 查询参数
   */
  getUserBlogs(userId, params) {
    return request({
      url: `/users/${userId}/blogs/`,
      method: 'get',
      params,
    })
  },

  /**
   * 获取用户动态
   * @param {number} userId - 用户ID
   * @param {Object} params - 查询参数
   */
  getUserDynamics(userId, params) {
    return request({
      url: `/users/${userId}/dynamics/`,
      method: 'get',
      params,
    })
  },

  /**
   * 获取关注列表
   * @param {number} userId - 用户ID
   * @param {Object} params - 查询参数
   */
  getFollowing(userId, params) {
    return request({
      url: `/users/${userId}/following/`,
      method: 'get',
      params,
    })
  },

  /**
   * 获取粉丝列表
   * @param {number} userId - 用户ID
   * @param {Object} params - 查询参数
   */
  getFollowers(userId, params) {
    return request({
      url: `/users/${userId}/followers/`,
      method: 'get',
      params,
    })
  },

  /**
   * 获取用户的专栏订阅列表
   * @param {number} userId - 用户ID
   * @param {Object} params - 查询参数
   */
  getColumnSubscriptions(userId, params) {
    return request({
      url: `/users/${userId}/column-subscriptions/`,
      method: 'get',
      params,
    })
  },

  /**
   * 关注/取消关注用户
   * @param {number} userId - 用户ID
   */
  followUser(userId) {
    return request({
      url: `/users/${userId}/follow/`,
      method: 'post',
    })
  },
}

// 导出单独的函数以保持向后兼容
export const followUser = userApi.followUser
