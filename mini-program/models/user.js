/**
 * UserModel - 用户业务Model
 * 
 * 封装所有用户相关的API调用
 */

const { BaseModel } = require('./base')

class UserModel extends BaseModel {
  constructor() {
    super()
    this.baseUrl = '/users'
  }

  /**
   * 获取用户列表分页器
   */
  getUserPaging(params = {}) {
    return this.createPaging(this.baseUrl + '/', params)
  }

  /**
   * 获取用户详情
   */
  async getUserDetail(userId) {
    return await this.get(`/${userId}/`)
  }

  /**
   * 获取当前用户信息
   */
  async getCurrentUser() {
    return await this.get('/me/')
  }

  /**
   * 更新用户信息
   */
  async updateUser(userId, data) {
    return await this.put(`/${userId}/`, data)
  }

  /**
   * 上传头像
   */
  async uploadAvatar(filePath) {
    return new Promise((resolve, reject) => {
      const app = getApp()
      const token = app.globalData.token

      wx.uploadFile({
        url: app.globalData.apiBaseUrl + this.baseUrl + '/avatar/',
        filePath: filePath,
        name: 'avatar',
        header: {
          'Authorization': `Bearer ${token}`
        },
        success: (res) => {
          const data = JSON.parse(res.data)
          resolve(data)
        },
        fail: (error) => {
          reject(error)
        }
      })
    })
  }

  /**
   * 关注用户
   */
  async followUser(userId) {
    return await this.post(`/${userId}/follow/`)
  }

  /**
   * 取消关注
   */
  async unfollowUser(userId) {
    return await this.delete(`/${userId}/follow/`)
  }

  /**
   * 获取关注列表分页器
   */
  getFollowingPaging(userId, params = {}) {
    return this.createPaging(`/${userId}/following/`, params)
  }

  /**
   * 获取粉丝列表分页器
   */
  getFollowerPaging(userId, params = {}) {
    return this.createPaging(`/${userId}/followers/`, params)
  }

  /**
   * 检查是否关注
   */
  async checkFollowStatus(userId) {
    return await this.get(`/${userId}/is-following/`)
  }
}

module.exports = new UserModel()
