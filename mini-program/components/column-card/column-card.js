/**
 * 专栏卡片组件
 */

Component({
  /**
   * 组件属性
   */
  properties: {
    // 专栏数据
    column: {
      type: Object,
      value: {}
    }
  },

  /**
   * 组件数据
   */
  data: {
  },

  /**
   * 组件方法
   */
  methods: {
    /**
     * 点击卡片
     */
    handleTap() {
      const { column } = this.properties
      
      if (!column || !column.id) {
        return
      }
      
      // 触发父组件事件
      this.triggerEvent('tap', { column })
      
      // 跳转到专栏详情页
      wx.navigateTo({
        url: `/pages/column/detail/detail?id=${column.id}`
      })
    }
  }
})
