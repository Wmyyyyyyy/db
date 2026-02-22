/**
 * 敏感词管理 API
 */
import request from "@/utils/request";

export const sensitiveWordAPI = {
  getStats() {
    return request({
      url: "/admin/sensitive-words/stats/",
      method: "get",
    });
  },

  getWords(params) {
    return request({
      url: "/admin/sensitive-words/",
      method: "get",
      params,
    });
  },

  createWord(data) {
    return request({
      url: "/admin/sensitive-words/",
      method: "post",
      data,
    });
  },

  updateWord(id, data) {
    return request({
      url: `/admin/sensitive-words/${id}/`,
      method: "put",
      data,
    });
  },

  deleteWord(id) {
    return request({
      url: `/admin/sensitive-words/${id}/`,
      method: "delete",
    });
  },

  batchImport(data) {
    return request({
      url: "/admin/sensitive-words/batch-import/",
      method: "post",
      data,
    });
  },

  test(data) {
    return request({
      url: "/admin/sensitive-words/test/",
      method: "post",
      data,
    });
  },

  reload() {
    return request({
      url: "/admin/sensitive-words/reload/",
      method: "post",
    });
  },

  getCategories() {
    return request({
      url: "/admin/sensitive-word-categories/",
      method: "get",
    });
  },

  createCategory(data) {
    return request({
      url: "/admin/sensitive-word-categories/",
      method: "post",
      data,
    });
  },

  updateCategory(id, data) {
    return request({
      url: `/admin/sensitive-word-categories/${id}/`,
      method: "put",
      data,
    });
  },

  deleteCategory(id) {
    return request({
      url: `/admin/sensitive-word-categories/${id}/`,
      method: "delete",
    });
  },

  getWhitelist() {
    return request({
      url: "/admin/sensitive-words/whitelist/",
      method: "get",
    });
  },

  addWhitelist(data) {
    return request({
      url: "/admin/sensitive-words/whitelist/",
      method: "post",
      data,
    });
  },

  deleteWhitelist(id) {
    return request({
      url: `/admin/sensitive-words/whitelist/${id}/`,
      method: "delete",
    });
  },

  getModerationLogs(params) {
    return request({
      url: "/admin/moderation-logs/",
      method: "get",
      params,
    });
  },

  getModerationConfig() {
    return request({
      url: "/admin/moderation-config/",
      method: "get",
    });
  },

  updateModerationConfig(data) {
    return request({
      url: "/admin/moderation-config/",
      method: "put",
      data,
    });
  },
};

export default sensitiveWordAPI;
