// custom-tab-bar/index.js
Component({
  data: {
    selected: 0,
    showMenu: false,
    fabPressed: false,
    unreadCount: 0,
    list: [
      {
        pagePath: "/pages/index/index",
        text: "首页"
      },
      {
        pagePath: "/pages/discover/discover",
        text: "发现"
      },
      {
        pagePath: "/pages/message/message",
        text: "消息"
      },
      {
        pagePath: "/pages/user/profile/profile",
        text: "我的"
      }
    ]
  },

  methods: {
    /**
     * 切换Tab
     */
    switchTab(e) {
      const data = e.currentTarget.dataset
      const url = data.path
      
      wx.switchTab({ url })
      
      this.setData({
        selected: data.index
      })
    },

    /**
     * 显示发布菜单
     */
    showPublishMenu() {
      // 触觉反馈
      wx.vibrateShort({ type: 'light' })
      
      this.setData({
        showMenu: true,
        fabPressed: true
      })
      
      // 重置按钮状态
      setTimeout(() => {
        this.setData({ fabPressed: false })
      }, 300)
    },

    /**
     * 隐藏发布菜单
     */
    hidePublishMenu() {
      this.setData({
        showMenu: false
      })
    },

    /**
     * 阻止事件冒泡
     */
    stopPropagation() {
      // 阻止事件冒泡
    },

    /**
     * 发布动态
     */
    publishDynamic() {
      this.hidePublishMenu()
      wx.navigateTo({
        url: '/subpages/dynamic/publish/publish'
      })
    },

    /**
     * 写文章（跳转到Web端）
     */
    publishArticle() {
      this.hidePublishMenu()
      wx.showModal({
        title: '提示',
        content: '写文章功能需要在Web端使用，是否前往？',
        confirmText: '前往',
        success: (res) => {
          if (res.confirm) {
            wx.showToast({
              title: '请在浏览器中打开',
              icon: 'none'
            })
          }
        }
      })
    }
  }
})
