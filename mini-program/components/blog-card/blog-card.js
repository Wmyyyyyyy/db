// components/blog-card/blog-card.js
Component({
  /**
   * 组件的属性列表
   */
  properties: {
    blog: {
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
      const { blog } = this.properties
      if (blog && blog.id) {
        wx.navigateTo({
          url: `/pages/blog/detail/detail?id=${blog.id}`
        })
      }
    }
  }
})
