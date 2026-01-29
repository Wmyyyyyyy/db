/**
 * 评论输入组件
 * 负责评论输入和提交
 */

Component({
  /**
   * 组件属性
   */
  properties: {
    // 占位符
    placeholder: {
      type: String,
      value: '写下你的评论...'
    },
    // 回复对象
    replyTo: {
      type: Object,
      value: null
    },
    // 提交状态
    submitting: {
      type: Boolean,
      value: false
    },
    // 最大长度
    maxLength: {
      type: Number,
      value: 500
    }
  },

  /**
   * 组件数据
   */
  data: {
    content: '',
    contentLength: 0,
    focused: false
  },

  /**
   * 数据监听器
   */
  observers: {
    'replyTo': function(replyTo) {
      if (replyTo) {
        this.setData({
          placeholder: `回复 @${replyTo.author.username}:`
        })
      } else {
        this.setData({
          placeholder: '写下你的评论...'
        })
      }
    }
  },

  /**
   * 组件方法
   */
  methods: {
    /**
     * 输入内容
     */
    handleInput(e) {
      const content = e.detail.value
      this.setData({
        content: content,
        contentLength: content.length
      })
    },

    /**
     * 获得焦点
     */
    handleFocus() {
      this.setData({ focused: true })
    },

    /**
     * 失去焦点
     */
    handleBlur() {
      this.setData({ focused: false })
    },

    /**
     * 提交评论
     */
    handleSubmit() {
      const content = this.data.content.trim()

      // 验证内容
      if (!content) {
        wx.showToast({
          title: '请输入评论内容',
          icon: 'none'
        })
        return
      }

      if (content.length > this.data.maxLength) {
        wx.showToast({
          title: `评论内容不能超过${this.data.maxLength}字`,
          icon: 'none'
        })
        return
      }

      // 触发提交事件
      this.triggerEvent('submit', { content })
    },

    /**
     * 取消输入
     */
    handleCancel() {
      this.setData({
        content: '',
        contentLength: 0
      })
      this.triggerEvent('cancel')
    },

    /**
     * 清空内容（供外部调用）
     */
    clear() {
      this.setData({
        content: '',
        contentLength: 0,
        focused: false
      })
    }
  }
})
