/**
 * DynamicModel - 动态业务Model
 * 
 * 封装所有动态相关的API调用
 */

const { BaseModel } = require('./base')

class DynamicModel extends BaseModel {
  constructor() {
    super()
    this.baseUrl = '/dynamics'
  }

  /**
   * 获取动态列表分页器
   */
  getDynamicPaging(params = {}) {
    return this.createPaging(this.baseUrl + '/', params)
  }

  /**
   * 获取动态详情
   */
  async getDynamicDetail(dynamicId) {
    return await this.get(`/${dynamicId}/`)
  }

  /**
   * 创建动态
   */
  async createDynamic(data) {
    return await this.post('/', data)
  }

  /**
   * 删除动态
   */
  async deleteDynamic(dynamicId) {
    return await this.delete(`/${dynamicId}/`)
  }

  /**
   * 点赞动态
   */
  async likeDynamic(dynamicId) {
    return await this.post(`/${dynamicId}/like/`)
  }

  /**
   * 获取用户动态列表分页器
   */
  getUserDynamicPaging(userId, params = {}) {
    return this.createPaging(`/users/${userId}/dynamics/`, params)
  }

  /**
   * 获取关注用户的动态列表分页器（动态流）
   */
  getFollowingDynamicPaging(params = {}) {
    return this.createPaging('/following/', params)
  }
}

module.exports = new DynamicModel()
