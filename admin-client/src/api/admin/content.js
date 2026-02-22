/**
 * Content Management API
 *
 * Handles blog, question, and comment management for admins
 * Requirements: 23.1-23.9
 */

import request from "@/utils/request";

export default {
  // Blog Management
  /**
   * Get blog list
   * @param {Object} params - Query parameters
   * @returns {Promise} Response with blog list
   */
  getBlogList(params) {
    return request({
      url: "/admin/blogs/",
      method: "get",
      params,
    });
  },

  /**
   * Delete blog
   * @param {number} blogId - Blog ID
   * @returns {Promise} Response
   */
  deleteBlog(blogId) {
    return request({
      url: `/admin/blogs/${blogId}/`,
      method: "delete",
    });
  },

  /**
   * Restore blog
   * @param {number} blogId - Blog ID
   * @returns {Promise} Response
   */
  restoreBlog(blogId) {
    return request({
      url: `/admin/blogs/${blogId}/restore/`,
      method: "post",
    });
  },

  // Question Management
  /**
   * Get question list
   * @param {Object} params - Query parameters
   * @returns {Promise} Response with question list
   */
  getQuestionList(params) {
    return request({
      url: "/admin/questions/",
      method: "get",
      params,
    });
  },

  /**
   * Delete question
   * @param {number} questionId - Question ID
   * @returns {Promise} Response
   */
  deleteQuestion(questionId) {
    return request({
      url: `/admin/questions/${questionId}/`,
      method: "delete",
    });
  },

  // Comment Management
  /**
   * Get comment list
   * @param {Object} params - Query parameters
   * @returns {Promise} Response with comment list
   */
  getCommentList(params) {
    return request({
      url: "/admin/comments/",
      method: "get",
      params,
    });
  },

  /**
   * Delete comment
   * @param {number} commentId - Comment ID
   * @returns {Promise} Response
   */
  deleteComment(commentId) {
    return request({
      url: `/admin/comments/${commentId}/`,
      method: "delete",
    });
  },
};
