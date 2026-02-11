/**
 * ColumnModel - 专栏业务Model
 * 
 * 封装所有专栏相关的API调用
 */

const { BaseModel } = require('./base')

class ColumnModel extends BaseModel {
  constructor() {
    super()
    this.baseUrl = '/columns'
  }

  /**
   * 获取专栏列表分页器
   */
  getColumnPaging(params = {}) {
    return this.createPaging(this.baseUrl + '/', params)
  }

  /**
   * 获取专栏详情
   */
  async getColumnDetail(columnId) {
    return await this.get(`/${columnId}/`)
  }

  /**
   * 创建专栏
   */
  async createColumn(data) {
    return await this.post('/', data)
  }

  /**
   * 更新专栏
   */
  async updateColumn(columnId, data) {
    return await this.put(`/${columnId}/`, data)
  }

  /**
   * 删除专栏
   */
  async deleteColumn(columnId) {
    return await this.delete(`/${columnId}/`)
  }

  /**
   * 订阅专栏
   */
  async subscribeColumn(columnId) {
    return await this.post(`/${columnId}/subscribe/`)
  }

  /**
   * 取消订阅
   */
  async unsubscribeColumn(columnId) {
    return await this.delete(`/${columnId}/subscribe/`)
  }

  /**
   * 获取专栏文章列表分页器
   */
  getColumnArticlePaging(columnId, params = {}) {
    return this.createPaging(`/${columnId}/articles/`, params)
  }

  /**
   * 添加文章到专栏
   */
  async addArticleToColumn(columnId, articleId) {
    return await this.post(`/${columnId}/articles/`, { article_id: articleId })
  }

  /**
   * 从专栏移除文章
   */
  async removeArticleFromColumn(columnId, articleId) {
    return await this.delete(`/${columnId}/articles/${articleId}/`)
  }
}

module.exports = new ColumnModel()
