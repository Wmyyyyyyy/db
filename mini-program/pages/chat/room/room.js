const chatManager = require('../../../utils/chat-manager')
const Chat = require('../../../models/chat')
const { formatTime } = require('../../../utils/helpers')

Page({
  data: {
    roomId: '',
    toUser: null,
    messages: [],
    inputText: '',
    scrollToView: '',
    hasMore: true,
    page: 1,
    pageSize: 20,
    loading: false
  },

  onLoad(options) {
    const { roomId, toUser } = options

    if (!roomId || !toUser) {
      wx.showToast({
        title: '参数错误',
        icon: 'none'
      })
      setTimeout(() => wx.navigateBack(), 1500)
      return
    }

    this.setData({
      roomId: roomId,
      toUser: JSON.parse(decodeURIComponent(toUser))
    })

    // 设置导航栏标题
    wx.setNavigationBarTitle({
      title: this.data.toUser.username
    })

    // 进入聊天室
    chatManager.enterRoom(roomId)

    // 注册消息处理器
    chatManager.onMessage(roomId, this.handleNewMessage.bind(this))

    // 加载历史消息
    this.loadHistory()
  },

  onUnload() {
    // 离开聊天室
    chatManager.leaveRoom(this.data.roomId)

    // 移除消息处理器
    chatManager.offMessage(this.data.roomId)
  },

  /**
   * 处理新消息
   */
  handleNewMessage(message) {
    console.log('[ChatRoom] 收到新消息:', message)

    // 添加到消息列表
    const messages = [...this.data.messages, this.formatMessage(message)]

    this.setData({
      messages: messages,
      scrollToView: `msg-${message.id}`
    })
  },

  /**
   * 格式化消息
   */
  formatMessage(message) {
    const app = getApp()
    const currentUserId = app.globalData.userInfo?.id

    // 判断是否显示时间
    const lastMessage = this.data.messages[this.data.messages.length - 1]
    const showTime = !lastMessage || 
      (message.created_at - lastMessage.created_at > 5 * 60 * 1000)

    return {
      ...message,
      is_self: message.from_user.id === currentUserId,
      showTime: showTime,
      timeText: formatTime(message.created_at)
    }
  },

  /**
   * 加载历史消息
   */
  async loadHistory() {
    if (this.data.loading || !this.data.hasMore) return

    this.setData({ loading: true })

    try {
      const response = await Chat.getChatHistory(this.data.roomId, {
        page: this.data.page,
        page_size: this.data.pageSize
      })

      if (response.code === 200 && response.data) {
        const newMessages = response.data.items.map(msg => this.formatMessage(msg))
        const messages = this.data.page === 1 
          ? newMessages 
          : [...newMessages, ...this.data.messages]

        this.setData({
          messages: messages,
          hasMore: newMessages.length >= this.data.pageSize,
          page: this.data.page + 1
        })

        // 滚动到底部（仅首次加载）
        if (this.data.page === 2 && messages.length > 0) {
          this.setData({
            scrollToView: `msg-${messages[messages.length - 1].id}`
          })
        }
      }
    } catch (error) {
      console.error('[ChatRoom] 加载历史消息失败:', error)
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
    } finally {
      this.setData({ loading: false })
    }
  },

  /**
   * 加载更多消息
   */
  loadMore() {
    this.loadHistory()
  },

  /**
   * 输入框变化
   */
  onInputChange(e) {
    this.setData({ inputText: e.detail.value })
  },

  /**
   * 发送消息
   */
  sendMessage() {
    const { inputText, roomId } = this.data

    if (!inputText.trim()) {
      wx.showToast({
        title: '请输入消息',
        icon: 'none'
      })
      return
    }

    // 发送消息
    const success = chatManager.sendMessage(roomId, inputText.trim(), 'text')

    if (success) {
      // 清空输入框
      this.setData({ inputText: '' })

      // 添加到消息列表（乐观更新）
      const app = getApp()
      const tempMessage = {
        id: Date.now(),
        content: inputText.trim(),
        message_type: 'text',
        from_user: app.globalData.userInfo,
        created_at: Date.now(),
        is_self: true,
        showTime: false
      }

      const messages = [...this.data.messages, tempMessage]
      this.setData({
        messages: messages,
        scrollToView: `msg-${tempMessage.id}`
      })
    }
  },

  /**
   * 预览图片
   */
  previewImage(e) {
    const url = e.currentTarget.dataset.url
    wx.previewImage({
      current: url,
      urls: [url]
    })
  }
})
