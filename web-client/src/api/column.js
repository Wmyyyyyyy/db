import request from '@/utils/request'

/**
 * 专栏相关API
 */
export const columnApi = {
  /**
   * 获取专栏列表
   * @param {Object} params - 查询参数
   */
  getColumns(params, config = {}) {
    return request({
      url: '/columns/',
      method: 'get',
      params,
      ...config,
    })
  },

  /**
   * 获取专栏详情
   * @param {number} columnId - 专栏ID
   */
  getColumnDetail(columnId) {
    return request({
      url: `/columns/${columnId}/`,
      method: 'get',
    })
  },

  /**
   * 创建专栏
   * @param {Object} data - 专栏数据
   */
  createColumn(data) {
    return request({
      url: '/columns/',
      method: 'post',
      data,
    })
  },

  /**
   * 更新专栏
   * @param {number} columnId - 专栏ID
   * @param {Object} data - 专栏数据
   */
  updateColumn(columnId, data) {
    return request({
      url: `/columns/${columnId}/`,
      method: 'put',
      data,
    })
  },

  /**
   * 删除专栏
   * @param {number} columnId - 专栏ID
   */
  deleteColumn(columnId) {
    return request({
      url: `/columns/${columnId}/`,
      method: 'delete',
    })
  },

  /**
   * 订阅专栏
   * @param {number} columnId - 专栏ID
   */
  subscribeColumn(columnId) {
    return request({
      url: `/columns/${columnId}/subscribe/`,
      method: 'post',
    })
  },

  /**
   * 取消订阅专栏
   * @param {number} columnId - 专栏ID
   */
  unsubscribeColumn(columnId) {
    return request({
      url: `/columns/${columnId}/unsubscribe/`,
      method: 'post',
    })
  },

  /**
   * 获取专栏文章列表
   * @param {number} columnId - 专栏ID
   * @param {Object} params - 查询参数
   */
  getColumnBlogs(columnId, params) {
    return request({
      url: `/columns/${columnId}/blogs/`,
      method: 'get',
      params,
    })
  },
}
