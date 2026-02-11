const Chat = require('../../../models/chat')
const chatManager = require('../../../utils/chat-manager')
const { formatTime } = require('../../../utils/helpers')

Page({
  data: {
    conversations: [],
    loading: false
  },

  onLoad() {
    this.loadConversations()

    // 注册全局消息处理器
    chatManager.onMessage('*', this.handleNewMessage.bind(this))
  },

  onShow() {
    // 刷新会话列表
    this.loadConversations()
  },

  onUnload() {
    // 移除全局消息处理器
    chatManager.offMessage('*')
  },

  onPullDownRefresh() {
    this.loadConversations().then(() => {
      wx.stopPullDownRefresh()
    })
  },

  /**
   * 加载会话列表
   */
  async loadConversations() {
    this.setData({ loading: true })

    try {
      const response = await Chat.getChatList()

      if (response.code === 200 && response.data) {
        const conversations = response.data.items.map(item => ({
          ...item,
          last_message_time: this.formatMessageTime(item.last_message_time)
        }))

        this.setData({ conversations })
      }
    } catch (error) {
      console.error('[ChatList] 加载会话列表失败:', error)
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
    } finally {
      this.setData({ loading: false })
    }
  },

  /**
   * 处理新消息
   */
  handleNewMessage(message) {
    console.log('[ChatList] 收到新消息:', message)

    // 刷新会话列表
    this.loadConversations()
  },

  /**
   * 格式化消息时间
   */
  formatMessageTime(timestamp) {
    const now = Date.now()
    const diff = now - timestamp

    // 1分钟内
    if (diff < 60 * 1000) {
      return '刚刚'
    }

    // 1小时内
    if (diff < 60 * 60 * 1000) {
      return `${Math.floor(diff / (60 * 1000))}分钟前`
    }

    // 今天
    const today = new Date()
    const messageDate = new Date(timestamp)
    if (today.toDateString() === messageDate.toDateString()) {
      return formatTime(timestamp, 'HH:mm')
    }

    // 昨天
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)
    if (yesterday.toDateString() === messageDate.toDateString()) {
      return '昨天'
    }

    // 一周内
    if (diff < 7 * 24 * 60 * 60 * 1000) {
      const days = ['日', '一', '二', '三', '四', '五', '六']
      return `星期${days[messageDate.getDay()]}`
    }

    // 更早
    return formatTime(timestamp, 'MM-DD')
  },

  /**
   * 打开聊天
   */
  openChat(e) {
    const { roomId, user } = e.currentTarget.dataset

    wx.navigateTo({
      url: `/pages/chat/room/room?roomId=${roomId}&toUser=${encodeURIComponent(JSON.stringify(user))}`
    })
  },

  /**
   * 删除会话
   */
  async deleteConversation(e) {
    const roomId = e.currentTarget.dataset.roomId

    const result = await new Promise(resolve => {
      wx.showModal({
        title: '确认删除',
        content: '删除后将清空聊天记录',
        confirmText: '删除',
        confirmColor: '#d97a6a',
        success: (res) => resolve(res.confirm)
      })
    })

    if (!result) return

    wx.showLoading({ title: '删除中...' })

    try {
      const response = await Chat.deleteChatRoom(roomId)

      wx.hideLoading()

      if (response.code === 200) {
        wx.showToast({
          title: '删除成功',
          icon: 'success'
        })

        // 刷新列表
        this.loadConversations()
      } else {
        wx.showToast({
          title: response.message || '删除失败',
          icon: 'none'
        })
      }
    } catch (error) {
      wx.hideLoading()
      console.error('[ChatList] 删除会话失败:', error)
      wx.showToast({
        title: '删除失败',
        icon: 'none'
      })
    }
  }
})
