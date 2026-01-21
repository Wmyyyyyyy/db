/**
 * 专栏卡片组件
 */

const { getUserAvatarUrl } = require('../../utils/image')

Component({
  /**
   * 组件属性
   */
  properties: {
    // 专栏数据
    column: {
      type: Object,
      value: {},
      observer: function(newVal) {
        if (newVal && newVal.author) {
          this.setData({
            authorAvatarUrl: getUserAvatarUrl(newVal.author)
          })
        }
      }
    }
  },

  /**
   * 组件数据
   */
  data: {
    authorAvatarUrl: ''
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
        url: `/subpages/column/detail/detail?id=${column.id}`
      })
    }
  }
})
