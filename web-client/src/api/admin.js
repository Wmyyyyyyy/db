import request from '@/utils/request'

/**
 * 后台管理相关API
 */
export const adminApi = {
  // ========== 认证 ==========
  /**
   * 管理员登录
   */
  login(data) {
    return request({
      url: '/admin/auth/login',
      method: 'post',
      data,
    })
  },

  // ========== 用户管理 ==========
  /**
   * 获取用户列表
   */
  getUsers(params) {
    return request({
      url: '/admin/users',
      method: 'get',
      params,
    })
  },

  /**
   * 获取用户详情
   */
  getUserDetail(userId) {
    return request({
      url: `/admin/users/${userId}`,
      method: 'get',
    })
  },

  /**
   * 禁用用户
   */
  disableUser(userId) {
    return request({
      url: `/admin/users/${userId}/disable`,
      method: 'post',
    })
  },

  /**
   * 启用用户
   */
  enableUser(userId) {
    return request({
      url: `/admin/users/${userId}/enable`,
      method: 'post',
    })
  },

  /**
   * 删除用户
   */
  deleteUser(userId) {
    return request({
      url: `/admin/users/${userId}`,
      method: 'delete',
    })
  },

  /**
   * 重置密码
   */
  resetPassword(userId) {
    return request({
      url: `/admin/users/${userId}/reset-password`,
      method: 'post',
    })
  },

  // ========== 内容管理 ==========
  /**
   * 获取博客列表
   */
  getBlogs(params) {
    return request({
      url: '/admin/blogs',
      method: 'get',
      params,
    })
  },

  /**
   * 删除博客
   */
  deleteBlog(blogId) {
    return request({
      url: `/admin/blogs/${blogId}`,
      method: 'delete',
    })
  },

  /**
   * 恢复博客
   */
  restoreBlog(blogId) {
    return request({
      url: `/admin/blogs/${blogId}/restore`,
      method: 'post',
    })
  },

  /**
   * 获取问题列表
   */
  getQuestions(params) {
    return request({
      url: '/admin/questions',
      method: 'get',
      params,
    })
  },

  /**
   * 删除问题
   */
  deleteQuestion(questionId) {
    return request({
      url: `/admin/questions/${questionId}`,
      method: 'delete',
    })
  },

  /**
   * 获取评论列表
   */
  getComments(params) {
    return request({
      url: '/admin/comments',
      method: 'get',
      params,
    })
  },

  /**
   * 删除评论
   */
  deleteComment(commentId) {
    return request({
      url: `/admin/comments/${commentId}`,
      method: 'delete',
    })
  },

  // ========== 专栏管理 ==========
  /**
   * 获取专栏列表
   */
  getColumns(params) {
    return request({
      url: '/admin/columns',
      method: 'get',
      params,
    })
  },

  /**
   * 推荐专栏
   */
  recommendColumn(columnId) {
    return request({
      url: `/admin/columns/${columnId}/recommend`,
      method: 'post',
    })
  },

  /**
   * 取消推荐专栏
   */
  unrecommendColumn(columnId) {
    return request({
      url: `/admin/columns/${columnId}/unrecommend`,
      method: 'post',
    })
  },

  // ========== 统计数据 ==========
  /**
   * 获取系统概览
   */
  getOverview() {
    return request({
      url: '/admin/statistics/overview',
      method: 'get',
    })
  },

  /**
   * 获取用户增长趋势
   */
  getUserGrowth() {
    return request({
      url: '/admin/statistics/user-growth',
      method: 'get',
    })
  },

  /**
   * 获取内容增长趋势
   */
  getContentGrowth() {
    return request({
      url: '/admin/statistics/content-growth',
      method: 'get',
    })
  },

  /**
   * 获取活跃用户排行
   */
  getActiveUsers() {
    return request({
      url: '/admin/statistics/active-users',
      method: 'get',
    })
  },

  /**
   * 获取热门内容排行
   */
  getHotContent() {
    return request({
      url: '/admin/statistics/hot-content',
      method: 'get',
    })
  },

  // ========== 标签管理 ==========
  /**
   * 获取标签列表
   */
  getTags(params) {
    return request({
      url: '/admin/tags',
      method: 'get',
      params,
    })
  },

  /**
   * 创建标签
   */
  createTag(data) {
    return request({
      url: '/admin/tags',
      method: 'post',
      data,
    })
  },

  /**
   * 更新标签
   */
  updateTag(tagId, data) {
    return request({
      url: `/admin/tags/${tagId}`,
      method: 'put',
      data,
    })
  },

  /**
   * 删除标签
   */
  deleteTag(tagId) {
    return request({
      url: `/admin/tags/${tagId}`,
      method: 'delete',
    })
  },

  /**
   * 合并标签
   */
  mergeTags(sourceTagId, data) {
    return request({
      url: `/admin/tags/${sourceTagId}/merge`,
      method: 'post',
      data,
    })
  },

  // ========== 系统配置 ==========
  /**
   * 获取系统配置
   */
  getConfigs() {
    return request({
      url: '/admin/configs',
      method: 'get',
    })
  },

  /**
   * 更新系统配置
   */
  updateConfigs(data) {
    return request({
      url: '/admin/configs',
      method: 'put',
      data,
    })
  },

  // ========== 操作日志 ==========
  /**
   * 获取操作日志
   */
  getLogs(params) {
    return request({
      url: '/admin/logs',
      method: 'get',
      params,
    })
  },

  // ========== 公告管理 ==========
  /**
   * 获取公告列表
   */
  getAnnouncements(params) {
    return request({
      url: '/admin/announcements',
      method: 'get',
      params,
    })
  },

  /**
   * 创建公告
   */
  createAnnouncement(data) {
    return request({
      url: '/admin/announcements',
      method: 'post',
      data,
    })
  },

  /**
   * 更新公告
   */
  updateAnnouncement(announcementId, data) {
    return request({
      url: `/admin/announcements/${announcementId}`,
      method: 'put',
      data,
    })
  },

  /**
   * 删除公告
   */
  deleteAnnouncement(announcementId) {
    return request({
      url: `/admin/announcements/${announcementId}`,
      method: 'delete',
    })
  },

  /**
   * 发布公告
   */
  publishAnnouncement(announcementId) {
    return request({
      url: `/admin/announcements/${announcementId}/publish`,
      method: 'post',
    })
  },

  // ========== 举报管理 ==========
  /**
   * 获取举报列表
   */
  getReports(params) {
    return request({
      url: '/admin/reports',
      method: 'get',
      params,
    })
  },

  /**
   * 获取举报详情
   */
  getReportDetail(reportId) {
    return request({
      url: `/admin/reports/${reportId}`,
      method: 'get',
    })
  },

  /**
   * 处理举报
   */
  handleReport(reportId, data) {
    return request({
      url: `/admin/reports/${reportId}/handle`,
      method: 'post',
      data,
    })
  },
}
