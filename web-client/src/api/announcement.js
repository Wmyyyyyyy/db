import request from '@/utils/request'

/**
 * 公告相关API
 */
export const announcementApi = {
  /**
   * 获取有效公告列表
   */
  getAnnouncements() {
    return request({
      url: '/announcements/',
      method: 'get',
    })
  },
}
