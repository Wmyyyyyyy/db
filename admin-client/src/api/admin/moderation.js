/**
 * 内容审核管理 API
 *
 * 处理待审核内容的管理操作
 */

import request from "@/utils/request";

export default {
  /**
   * 获取待审核内容列表
   * @param {Object} params - 查询参数
   * @returns {Promise} Response
   */
  getPendingList(params = {}) {
    return request({
      url: "/admin/moderation/pending/",
      method: "get",
      params,
    });
  },

  /**
   * 执行审核操作
   * @param {Object} data - 操作数据
   * @returns {Promise} Response
   */
  performAction(data) {
    return request({
      url: "/admin/moderation/action/",
      method: "post",
      data,
    });
  },

  /**
   * 批量执行审核操作
   * @param {Array} items - 待处理项目数组
   * @param {string} action - 操作类型 (approve/reject)
   * @param {string} reason - 拒绝理由 (可选)
   * @returns {Promise} Response
   */
  async performBatchAction(items, action, reason = "") {
    const results = [];

    for (const item of items) {
      try {
        const response = await this.performAction({
          content_type: item.content_type,
          content_id: item.id,
          action,
          reason,
        });
        results.push({
          success: response.code === 200,
          item,
          response,
        });
      } catch (error) {
        results.push({
          success: false,
          item,
          error,
        });
      }
    }

    return results;
  },
};
