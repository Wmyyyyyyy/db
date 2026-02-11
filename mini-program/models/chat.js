const { BaseModel } = require('./base')

/**
 * 聊天Model
 * 
 * 提供聊天相关的API调用方法
 */
class ChatModel extends BaseModel {
  constructor() {
    super()
    this.baseUrl = '/chat'
  }

  /**
   * 获取聊天列表（会话列表）
   * @param {Object} params - 查询参数
   * @returns {Promise}
   */
  async getChatList(params = {}) {
    return await this.get('/conversations/', params)
  }

  /**
   * 获取聊天历史消息
   * @param {string} roomId - 聊天室ID
   * @param {Object} params - 查询参数 { page, page_size }
   * @returns {Promise}
   */
  async getChatHistory(roomId, params = {}) {
    return await this.get(`/history/${roomId}/`, params)
  }

  /**
   * 创建聊天室
   * @param {number} toUserId - 对方用户ID
   * @returns {Promise}
   */
  async createChatRoom(toUserId) {
    return await this.post('/rooms/', { to_user_id: toUserId })
  }

  /**
   * 获取聊天室信息
   * @param {string} roomId - 聊天室ID
   * @returns {Promise}
   */
  async getChatRoom(roomId) {
    return await this.get(`/rooms/${roomId}/`)
  }

  /**
   * 标记消息已读
   * @param {string} roomId - 聊天室ID
   * @returns {Promise}
   */
  async markAsRead(roomId) {
    return await this.post(`/rooms/${roomId}/read/`)
  }

  /**
   * 获取未读消息数
   * @returns {Promise}
   */
  async getUnreadCount() {
    return await this.get('/unread-count/')
  }

  /**
   * 删除聊天室
   * @param {string} roomId - 聊天室ID
   * @returns {Promise}
   */
  async deleteChatRoom(roomId) {
    return await this.delete(`/rooms/${roomId}/`)
  }
}

// 导出单例
module.exports = new ChatModel()
