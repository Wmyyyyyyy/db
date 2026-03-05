import request from '@/utils/request'

/**
 * 获取动态流（关注的人的动态）
 */
export function getDynamicFeed(params) {
  return request({
    url: '/dynamics/feed/',
    method: 'get',
    params,
  })
}

/**
 * 获取用户的动态列表
 */
export function getUserDynamics(userId, params) {
  return request({
    url: `/dynamics/user/${userId}/`,
    method: 'get',
    params,
  })
}

/**
 * 获取动态详情
 */
export function getDynamicDetail(dynamicId) {
  return request({
    url: `/dynamics/${dynamicId}/`,
    method: 'get',
  })
}

/**
 * 发布状态动态
 */
export function createStatus(data) {
  return request({
    url: '/dynamics/status/',
    method: 'post',
    data,
  })
}

/**
 * 删除动态
 */
export function deleteDynamic(dynamicId) {
  return request({
    url: `/dynamics/${dynamicId}/delete/`,
    method: 'delete',
  })
}

/**
 * 点赞/取消点赞动态
 * @deprecated 使用 interactionApi.like({ content_type: 'dynamic', content_id: dynamicId }) 代替
 */
export function likeDynamic(dynamicId) {
  console.warn('likeDynamic(dynamicId) is deprecated, use interactionApi.like({ content_type: "dynamic", content_id: dynamicId }) instead')
  return request({
    url: '/interactions/likes/',
    method: 'post',
    data: {
      content_type: 'dynamic',
      content_id: dynamicId,
    },
  })
}

/**
 * 评论动态
 */
export function commentDynamic(dynamicId, data) {
  return request({
    url: `/dynamics/${dynamicId}/comment/`,
    method: 'post',
    data,
  })
}

/**
 * 获取动态的所有评论
 */
export function getDynamicComments(dynamicId, params) {
  return request({
    url: `/dynamics/${dynamicId}/comments/`,
    method: 'get',
    params,
  })
}

/**
 * 删除评论
 */
export function deleteComment(commentId) {
  return request({
    url: `/dynamics/comments/${commentId}/delete/`,
    method: 'delete',
  })
}

export default {
  getDynamicFeed,
  getUserDynamics,
  getDynamicDetail,
  createStatus,
  deleteDynamic,
  likeDynamic,
  commentDynamic,
  getDynamicComments,
  deleteComment,
}
