import request from '@/utils/request'

/**
 * 博客相关API
 */
export const blogApi = {
  /**
   * 获取博客列表
   * @param {Object} params - 查询参数
   * @param {number} params.page - 页码
   * @param {number} params.page_size - 每页数量
   * @param {string} params.tag - 标签过滤
   * @param {string} params.sort - 排序方式 (latest/popular)
   */
  getBlogs(params, config = {}) {
    return request({
      url: '/blogs/',
      method: 'get',
      params,
      ...config,
    })
  },

  /**
   * 获取博客详情
   * @param {number} blogId - 博客ID
   */
  getBlogDetail(blogId) {
    return request({
      url: `/blogs/${blogId}/`,
      method: 'get',
    })
  },

  /**
   * 创建博客
   * @param {Object} data - 博客数据
   */
  createBlog(data) {
    return request({
      url: '/blogs/',
      method: 'post',
      data,
    })
  },

  /**
   * 更新博客
   * @param {number} blogId - 博客ID
   * @param {Object} data - 博客数据
   */
  updateBlog(blogId, data) {
    return request({
      url: `/blogs/${blogId}/`,
      method: 'put',
      data,
    })
  },

  /**
   * 删除博客
   * @param {number} blogId - 博客ID
   */
  deleteBlog(blogId) {
    return request({
      url: `/blogs/${blogId}/`,
      method: 'delete',
    })
  },

  /**
   * 发布博客
   * @param {number} blogId - 博客ID
   * @param {boolean} forcePublish - 是否强制发布
   */
  publishBlog(blogId, forcePublish = false) {
    return request({
      url: `/blogs/${blogId}/publish/`,
      method: 'post',
      data: { force_publish: forcePublish },
    })
  },
}
