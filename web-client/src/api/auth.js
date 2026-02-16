import request from '@/utils/request'

export const authApi = {
  getPasswordPolicy() {
    return request({
      url: '/admin/password-policy/',
      method: 'get',
    })
  },

  register(data) {
    return request({
      url: '/auth/register/',
      method: 'post',
      data,
    })
  },

  /**
   * 发送邮箱验证码
   * @param {Object} data - 发送数据
   * @param {string} data.email - 邮箱
   * @param {string} data.purpose - 用途 (register, reset_password, change_email)
   */
  sendVerificationCode(data) {
    return request({
      url: '/auth/send-verification-code/',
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

  /**
   * 重置密码
   * @param {Object} data - 重置密码数据
   * @param {string} data.email - 邮箱
   * @param {string} data.code - 验证码
   * @param {string} data.new_password - 新密码
   */
  resetPassword(data) {
    return request({
      url: '/auth/reset-password/',
      method: 'post',
      data,
    })
  },

  /**
   * 修改密码（已登录用户）
   * @param {Object} data - 修改密码数据
   * @param {string} data.old_password - 旧密码
   * @param {string} data.new_password - 新密码
   */
  changePassword(data) {
    return request({
      url: '/auth/change-password/',
      method: 'post',
      data,
    })
  },
}
