import request from '@/utils/request'

/**
 * 获取分享信息
 */
export function getShareInfo(contentType, contentId) {
  return request({
    url: `/share/info/${contentType}/${contentId}/`,
    method: 'get',
  })
}

/**
 * 记录分享
 */
export function recordShare(data) {
  return request({
    url: '/share/record/',
    method: 'post',
    data,
  })
}

/**
 * 获取我的分享记录
 */
export function getMyShareRecords() {
  return request({
    url: '/share/my-records/',
    method: 'get',
  })
}
