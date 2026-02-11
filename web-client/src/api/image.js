/**
 * 图片相关API
 */

import { request } from '@/utils/request'

export const imageApi = {
  /**
   * 上传并压缩图片
   */
  uploadImage(formData) {
    return request({
      url: '/common/images/upload/',
      method: 'POST',
      data: formData,
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    })
  },

  /**
   * 获取压缩图片列表
   */
  getImages(params = {}) {
    return request({
      url: '/common/images/',
      method: 'GET',
      params,
    })
  },

  /**
   * 获取图片详情
   */
  getImageDetail(imageId) {
    return request({
      url: `/common/images/${imageId}/`,
      method: 'GET',
    })
  },

  /**
   * 删除图片
   */
  deleteImage(imageId) {
    return request({
      url: `/common/images/${imageId}/delete/`,
      method: 'DELETE',
    })
  },

  /**
   * 批量压缩图片
   */
  batchCompress(data) {
    return request({
      url: '/common/images/batch-compress/',
      method: 'POST',
      data,
    })
  },

  /**
   * 获取压缩设置
   */
  getCompressionSettings() {
    return request({
      url: '/common/compression-settings/',
      method: 'GET',
    })
  },

  /**
   * 获取图片统计信息
   */
  getImageStatistics() {
    return request({
      url: '/common/images/statistics/',
      method: 'GET',
    })
  },
}
