import request from '@/utils/request'

/**
 * 认证相关API
 */
export const authApi = {
  /**
   * 用户注册
   * @param {Object} data - 注册数据
   * @param {string} data.username - 用户名
   * @param {string} data.email - 邮箱
   * @param {string} data.password - 密码
   */
  register(data) {
    return request({
      url: '/auth/register/',
      method: 'post',
      data,
    })
  },

  /**
   * 用户登录
   * @param {Object} data - 登录数据
   * @param {string} data.username - 用户名
   * @param {string} data.password - 密码
   */
  login(data) {
    return request({
      url: '/auth/login/',
      method: 'post',
      data,
    })
  },

  /**
   * 用户登出
   */
  logout() {
    return request({
      url: '/auth/logout/',
      method: 'post',
    })
  },

  /**
   * 刷新Token
   */
  refreshToken() {
    return request({
      url: '/auth/refresh/',
      method: 'post',
    })
  },
}
