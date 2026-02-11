// components/blog-card/blog-card.js

const { formatBlog } = require('../../utils/data-formatter')

Component({
  /**
   * 组件的属性列表
   */
  properties: {
    blog: {
      type: Object,
      value: {},
      observer: 'onBlogChange'
    }
  },

  /**
   * 组件的初始数据
   */
  data: {
    formattedBlog: {}
  },

  /**
   * 组件生命周期
   */
  lifetimes: {
    attached() {
      this.processBlog()
    }
  },

  /**
   * 组件的方法列表
   */
  methods: {
    /**
     * 博客数据变化处理
     */
    onBlogChange() {
      this.processBlog()
    },

    /**
     * 处理博客数据
     */
    processBlog() {
      const blog = this.properties.blog
      if (!blog || !blog.id) {
        return
      }

      // 数据已经在首页格式化过了，直接使用
      // 不再重复调用formatBlog，避免数据丢失
      this.setData({
        formattedBlog: blog
      })
    },

    /**
     * 卡片点击事件
     */
    onCardTap(e) {
      console.log('=== BlogCard onCardTap 被调用 ===')
      const { item } = e.detail
      console.log('博客数据:', item)
      
      // 触发父组件事件
      this.triggerEvent('blogtap', {
        blog: item,
        originalBlog: this.properties.blog
      })
    },

    /**
     * 用户点击事件
     */
    onUserTap(e) {
      const { userId, user } = e.detail
      
      // 触发父组件事件
      this.triggerEvent('usertap', {
        userId,
        user,
        blog: this.data.formattedBlog
      })
    },

    /**
     * 点赞事件
     */
    onLike(e) {
      const { id, isLiked } = e.detail
      
      // 触发父组件事件
      this.triggerEvent('like', {
        blogId: id,
        isLiked,
        blog: this.data.formattedBlog
      })
    },

    /**
     * 评论事件
     */
    onComment(e) {
      const { id } = e.detail
      
      // 触发父组件事件
      this.triggerEvent('comment', {
        blogId: id,
        blog: this.data.formattedBlog
      })
    },

    /**
     * 分享事件
     */
    onShare(e) {
      const { id, shareConfig } = e.detail
      
      // 触发父组件事件
      this.triggerEvent('share', {
        blogId: id,
        shareConfig,
        blog: this.data.formattedBlog
      })
    },

    /**
     * 收藏事件
     */
    onCollect(e) {
      const { isCollected, count } = e.detail
      
      // 更新本地数据
      this.setData({
        'formattedBlog.is_collected': isCollected,
        'formattedBlog.collect_count': count
      })
      
      // 触发父组件事件
      this.triggerEvent('collect', {
        blogId: this.data.formattedBlog.id,
        isCollected,
        count,
        blog: this.data.formattedBlog
      })
    }
  }
})
