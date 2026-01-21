// components/question-card/question-card.js

const { getUserAvatarUrl } = require('../../utils/image')

Component({
  /**
   * 组件的属性列表
   */
  properties: {
    question: {
      type: Object,
      value: {}
    }
  },

  /**
   * 组件的初始数据
   */
  data: {
    authorAvatarUrl: '',
    placeholderAvatar: '/assets/images/default-avatar.png'
  },

  /**
   * 数据监听器
   */
  observers: {
    'question': function(question) {
      if (question && question.author) {
        this.setData({
          authorAvatarUrl: getUserAvatarUrl(question.author)
        })
      }
    }
  },

  /**
   * 组件的方法列表
   */
  methods: {
    /**
     * 点击卡片
     */
    handleTap() {
      const { question } = this.properties
      if (question && question.id) {
        wx.navigateTo({
          url: `/subpages/qa/detail/detail?id=${question.id}`
        })
      }
    },
    
    /**
     * 图片加载失败
     */
    handleImageError(e) {
      console.log('图片加载失败，使用占位图')
      this.setData({
        authorAvatarUrl: this.data.placeholderAvatar
      })
    }
  }
})
