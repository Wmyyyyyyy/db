// components/question-card/question-card.js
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
          url: `/pages/qa/detail/detail?id=${question.id}`
        })
      }
    }
  }
})
