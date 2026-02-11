// components/base-card/base-card.js

const { navigateToItemDetail, navigateToUserProfile, generateShareConfig } = require('../../utils/navigation')
const { formatItem } = require('../../utils/data-formatter')

Component({
  /**
   * 组件的属性列表
   */
  properties: {
    // 数据项
    item: {
      type: Object,
      value: {},
      observer: 'onItemChange'
    },

    // 卡片样式类
    cardClass: {
      type: String,
      value: ''
    },

    // 显示配置
    showHeader: {
      type: Boolean,
      value: true
    },

    showFooter: {
      type: Boolean,
      value: true
    },

    showMenu: {
      type: Boolean,
      value: false
    },

    showCover: {
      type: Boolean,
      value: true
    },

    showTags: {
      type: Boolean,
      value: true
    },

    showActions: {
      type: Boolean,
      value: true
    },

    showTypeLabel: {
      type: Boolean,
      value: false
    },

    // 按钮显示配置
    showLikeButton: {
      type: Boolean,
      value: true
    },

    showCommentButton: {
      type: Boolean,
      value: true
    },

    showShareButton: {
      type: Boolean,
      value: true
    },

    // 尺寸配置
    avatarSize: {
      type: String,
      value: '80rpx'
    },

    coverHeight: {
      type: String,
      value: '300rpx'
    },

    // 限制配置
    maxImages: {
      type: Number,
      value: 3
    },

    maxTags: {
      type: Number,
      value: 3
    },

    // 是否可点击
    clickable: {
      type: Boolean,
      value: true
    }
  },

  /**
   * 组件的初始数据
   */
  data: {
    formattedItem: {},
    typeDisplayName: ''
  },

  /**
   * 组件生命周期
   */
  lifetimes: {
    attached() {
      this.processItem()
    }
  },

  /**
   * 组件的方法列表
   */
  methods: {
    /**
     * 数据项变化处理
     */
    onItemChange() {
      this.processItem()
    },

    /**
     * 处理数据项
     */
    processItem() {
      const item = this.properties.item
      if (!item || !item.id) {
        return
      }

      // 数据已经在首页格式化过了，直接使用
      // 不再重复调用formatItem，避免数据丢失
      const formattedItem = item

      // 获取类型显示名称
      const typeDisplayName = this.getTypeDisplayName(formattedItem.content_type)

      // 设置卡片样式类
      const cardClass = `${this.properties.cardClass} ${formattedItem.content_type}-card`.trim()

      this.setData({
        formattedItem,
        typeDisplayName,
        cardClass
      })
    },

    /**
     * 获取类型显示名称
     */
    getTypeDisplayName(type) {
      const nameMap = {
        blog: '博客',
        question: '问题',
        column: '专栏',
        dynamic: '动态',
        user: '用户',
        comment: '评论'
      }

      return nameMap[type] || '内容'
    },

    /**
     * 卡片点击事件
     */
    onCardTap(e) {
      if (!this.properties.clickable) {
        return
      }

      const item = this.data.formattedItem
      if (!item || !item.id) {
        return
      }

      // 安全地阻止事件冒泡（兼容不同环境）
      if (e && typeof e.stopPropagation === 'function') {
        e.stopPropagation()
      }

      // 跳转到详情页
      navigateToItemDetail(item)

      // 触发自定义事件
      this.triggerEvent('cardtap', {
        item,
        type: item.contentType
      })
    },

    /**
     * 用户头像点击事件
     */
    onUserTap(e) {
      if (e && typeof e.stopPropagation === 'function') {
        e.stopPropagation()
      }

      const userId = e && e.currentTarget && e.currentTarget.dataset ? e.currentTarget.dataset.userId : null
      if (!userId) {
        return
      }

      // 跳转到用户主页
      navigateToUserProfile(userId)

      // 触发自定义事件
      this.triggerEvent('usertap', {
        userId,
        user: this.data.formattedItem.author
      })
    },

    /**
     * 菜单点击事件
     */
    onMenuTap(e) {
      if (e && typeof e.stopPropagation === 'function') {
        e.stopPropagation()
      }

      const item = this.data.formattedItem

      // 触发自定义事件
      this.triggerEvent('menutap', {
        item,
        type: item.contentType
      })
    },

    /**
     * 点赞按钮点击事件
     */
    onLikeTap(e) {
      if (e && typeof e.stopPropagation === 'function') {
        e.stopPropagation()
      }

      const dataset = e && e.currentTarget && e.currentTarget.dataset ? e.currentTarget.dataset : {}
      const { id, type } = dataset
      const item = this.data.formattedItem

      // 触发自定义事件
      this.triggerEvent('like', {
        id,
        type,
        item,
        isLiked: item.isLiked
      })
    },

    /**
     * 评论按钮点击事件
     */
    onCommentTap(e) {
      if (e && typeof e.stopPropagation === 'function') {
        e.stopPropagation()
      }

      const dataset = e && e.currentTarget && e.currentTarget.dataset ? e.currentTarget.dataset : {}
      const { id, type } = dataset
      const item = this.data.formattedItem

      // 触发自定义事件
      this.triggerEvent('comment', {
        id,
        type,
        item
      })
    },

    /**
     * 分享按钮点击事件
     */
    onShareTap(e) {
      if (e && typeof e.stopPropagation === 'function') {
        e.stopPropagation()
      }

      const dataset = e && e.currentTarget && e.currentTarget.dataset ? e.currentTarget.dataset : {}
      const { id, type } = dataset
      const item = this.data.formattedItem

      // 生成分享配置
      const shareConfig = generateShareConfig(item)

      // 复制链接到剪贴板
      wx.setClipboardData({
        data: shareConfig.path,
        success: () => {
          wx.showToast({
            title: '链接已复制',
            icon: 'success'
          })
        }
      })

      // 触发自定义事件
      this.triggerEvent('share', {
        id,
        type,
        item,
        shareConfig
      })
    },

    /**
     * 更新点赞状态
     * @param {Boolean} isLiked - 是否已点赞
     * @param {Number} likeCount - 点赞数
     */
    updateLikeStatus(isLiked, likeCount) {
      const formattedItem = {
        ...this.data.formattedItem,
        isLiked,
        likeCount: typeof likeCount === 'number' ? likeCount : this.data.formattedItem.likeCount
      }

      this.setData({ formattedItem })
    },

    /**
     * 更新统计数据
     * @param {Object} stats - 统计数据
     */
    updateStats(stats) {
      const formattedItem = {
        ...this.data.formattedItem,
        ...stats
      }

      this.setData({ formattedItem })
    }
  }
})