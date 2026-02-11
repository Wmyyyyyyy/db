import request from '@/utils/request'

/**
 * 统计数据相关API
 */
export const statisticsApi = {
  /**
   * 获取网站概览统计
   */
  getOverview() {
    return request({
      url: '/statistics/overview/',
      method: 'get',
    })
  },

  /**
   * 获取用户统计数据
   * @param {number} userId - 用户ID
   */
  getUserStats(userId) {
    return request({
      url: `/statistics/users/${userId}/`,
      method: 'get',
    })
  },

  /**
   * 获取内容统计数据
   */
  getContentStats() {
    return request({
      url: '/statistics/content/',
      method: 'get',
    })
  },
}
