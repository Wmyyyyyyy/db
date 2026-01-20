// components/blog-card/blog-card.js

const { getUserAvatarUrl } = require('../../utils/image')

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
    authorAvatarUrl: '',
    // 占位图
    placeholderAvatar: '/assets/images/default-avatar.png'
  },

  /**
   * 数据监听器
   */
  observers: {
    'blog': function(blog) {
      if (blog && blog.author) {
        this.setData({
          authorAvatarUrl: getUserAvatarUrl(blog.author)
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
      const { blog } = this.properties
      if (blog && blog.id) {
        wx.navigateTo({
          url: `/pages/blog/detail/detail?id=${blog.id}`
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
