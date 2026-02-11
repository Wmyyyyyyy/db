// components/ui/collect-button/collect-button.js
const { handleCollect } = require('../../../utils/interaction')

Component({
  /**
   * 组件的属性列表
   */
  properties: {
    // 内容类型：blog, question, dynamic
    contentType: {
      type: String,
      value: 'blog'
    },
    // 内容ID
    contentId: {
      type: Number,
      required: true
    },
    // 是否已收藏
    isCollected: {
      type: Boolean,
      value: false
    },
    // 收藏数量
    count: {
      type: Number,
      value: 0
    },
    // 是否显示文字
    showText: {
      type: Boolean,
      value: true
    },
    // 是否显示数量
    showCount: {
      type: Boolean,
      value: true
    },
    // 尺寸：small, medium, large
    size: {
      type: String,
      value: 'medium'
    },
    // 已收藏文字
    collectedText: {
      type: String,
      value: '已收藏'
    },
    // 未收藏文字
    uncollectedText: {
      type: String,
      value: '收藏'
    }
  },

  /**
   * 组件的初始数据
   */
  data: {
    loading: false
  },

  /**
   * 组件的方法列表
   */
  methods: {
    /**
     * 处理收藏点击
     */
    handleCollect() {
      if (this.data.loading) return

      this.setData({ loading: true })

      handleCollect({
        contentType: this.properties.contentType,
        contentId: this.properties.contentId,
        isCollected: this.properties.isCollected,
        onSuccess: (newIsCollected) => {
          // 更新收藏状态
          this.setData({
            loading: false
          })

          // 更新收藏数量
          const newCount = newIsCollected 
            ? this.properties.count + 1 
            : Math.max(0, this.properties.count - 1)

          // 触发事件，通知父组件
          this.triggerEvent('collect', {
            isCollected: newIsCollected,
            count: newCount,
            contentType: this.properties.contentType,
            contentId: this.properties.contentId
          })
        },
        onError: () => {
          this.setData({ loading: false })
        }
      })
    }
  }
})
