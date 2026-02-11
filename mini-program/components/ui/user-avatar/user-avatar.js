// components/ui/user-avatar/user-avatar.js
const { getUserAvatarUrl } = require('../../../utils/image')

Component({
  /**
   * 组件属性
   */
  properties: {
    // 用户对象或头像URL
    user: {
      type: null,
      value: null
    },
    // 尺寸
    size: {
      type: String,
      value: 'md' // xs, sm, md, lg, xl
    },
    // 是否显示用户名
    showName: {
      type: Boolean,
      value: false
    },
    // 是否可点击
    clickable: {
      type: Boolean,
      value: false
    },
    // 形状
    shape: {
      type: String,
      value: 'circle' // circle, square
    },
    // 自定义类名
    className: {
      type: String,
      value: ''
    }
  },

  /**
   * 组件数据
   */
  data: {
    avatarUrl: '',
    username: ''
  },

  /**
   * 数据监听器
   */
  observers: {
    'user': function(user) {
      this.updateUserInfo(user)
    }
  },

  /**
   * 组件方法
   */
  methods: {
    /**
     * 更新用户信息
     */
    updateUserInfo(user) {
      if (!user) {
        this.setData({
          avatarUrl: '',
          username: ''
        })
        return
      }
      
      // 提取头像URL
      const avatarUrl = getUserAvatarUrl(user)
      
      // 提取用户名（按优先级）
      let username = ''
      if (typeof user === 'object') {
        username = user.displayName || user.display_name || user.nickname || user.username || ''
      }
      
      this.setData({ avatarUrl, username })
    },

    /**
     * 点击事件
     */
    handleTap() {
      if (this.data.clickable && this.data.avatarUrl) {
        // 预览头像
        wx.previewImage({
          current: this.data.avatarUrl,
          urls: [this.data.avatarUrl]
        })
      }
      
      this.triggerEvent('tap', { user: this.properties.user })
    }
  }
})
