import request from '@/utils/request'

/**
 * 公共API
 */
export const commonApi = {
  /**
   * 获取标签列表
   * @param {Object} params - 查询参数
   */
  getTags(params) {
    return request({
      url: '/tags/',
      method: 'get',
      params,
    })
  },

  /**
   * 获取标签详情
   * @param {number} tagId - 标签ID
   */
  getTagDetail(tagId) {
    return request({
      url: `/tags/${tagId}/`,
      method: 'get',
    })
  },

  /**
   * 全局搜索
   * @param {Object} params - 搜索参数
   */
  search(params) {
    return request({
      url: '/search/',
      method: 'get',
      params,
    })
  },

  /**
   * 搜索建议
   * @param {Object} params - 查询参数 { q: 关键词 }
   */
  getSearchSuggestions(params) {
    return request({
      url: '/search/suggestions/',
      method: 'get',
      params,
    })
  },

  /**
   * 获取热门搜索词
   */
  getHotKeywords() {
    return request({
      url: '/search/hot-keywords/',
      method: 'get',
    })
  },

  /**
   * 获取搜索历史
   */
  getSearchHistory() {
    return request({
      url: '/search/history/',
      method: 'get',
    })
  },

  /**
   * 删除单条搜索历史
   * @param {number} id - 历史记录ID
   */
  deleteSearchHistory(id) {
    return request({
      url: `/search/history/${id}/`,
      method: 'delete',
    })
  },

  /**
   * 清空搜索历史
   */
  clearSearchHistory() {
    return request({
      url: '/search/history/clear/',
      method: 'delete',
    })
  },

  /**
   * 上传图片
   * @param {FormData} formData - 表单数据
   */
  uploadImage(formData) {
    return request({
      url: '/upload/image/',
      method: 'post',
      data: formData,
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
  },

  /**
   * 获取公告列表
   */
  getAnnouncements() {
    return request({
      url: '/announcements/',
      method: 'get',
    })
  },

  /**
   * 获取网站统计数据
   */
  getStatistics() {
    return request({
      url: '/statistics/overview/',
      method: 'get',
    })
  },
}
