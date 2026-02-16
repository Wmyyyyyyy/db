import request from '@/utils/request'

/**
 * 搜索相关API
 */
export const searchApi = {
  /**
   * 全局搜索
   * @param {Object} params - 查询参数
   * @param {string} params.q - 搜索关键词
   * @param {string} params.type - 搜索类型 (blog/column/user/dynamic)
   * @param {string} params.tag - 标签过滤
   * @param {string} params.date_from - 开始日期
   * @param {string} params.date_to - 结束日期
   */
  search(params) {
    return request({
      url: '/search/',
      method: 'get',
      params,
    })
  },
}
