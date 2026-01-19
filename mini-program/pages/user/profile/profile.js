/**
 * 个人主页
 */

const { getUserInfo, getCurrentUserInfo, getUserBlogs, getUserQuestions, getUserDynamics, followUser, unfollowUser } = require('../../../api/user')
const { isSuccess, getData, getErrorMessage, getPaginationData } = require('../../../utils/response')
const { isLoggedIn, getCurrentUser } = require('../../../utils/auth')

Page({
  data: {
    userId: null,
    userInfo: {},
    isCurrentUser: false,
    isFollowing: false,
    
    activeTab: 'blogs',
    
    // 博客列表
    blogs: [],
    // 问答列表
    questions: [],
    // 动态列表
    dynamics: [],
    
    page: 1,
    pageSize: 20,
    total: 0,
    hasMore: true,
    loading: false
  },

  onLoad(options) {
    // 获取用户ID（如果没有传入，则显示当前用户）
    const userId = options.id ? parseInt(options.id) : null
    
    // 检查是否是当前用户
    const currentUser = getCurrentUser()
    const isCurrentUser = !userId || (currentUser && currentUser.id === userId)
    
    this.setData({
      userId: userId || (currentUser ? currentUser.id : null),
      isCurrentUser: isCurrentUser
    })
    
    // 加载用户信息
    this.loadUserInfo()
  },

  /**
   * 加载用户信息
   */
  async loadUserInfo() {
    wx.showLoading({ title: '加载中...' })
    
    try {
      let response
      if (this.data.isCurrentUser) {
        response = await getCurrentUserInfo()
      } else {
        response = await getUserInfo(this.data.userId)
      }
      
      if (isSuccess(response)) {
        const userInfo = getData(response)
        this.setData({
          userInfo: userInfo,
          isFollowing: userInfo.is_following || false
        })
        
        // 加载内容列表
        this.loadContent()
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('加载用户信息失败:', error)
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
    } finally {
      wx.hideLoading()
    }
  },

  /**
   * 切换Tab
   */
  switchTab(e) {
    const tab = e.currentTarget.dataset.tab
    this.setData({
      activeTab: tab,
      page: 1,
      hasMore: true
    })
    
    // 清空当前列表
    if (tab === 'blogs') {
      this.setData({ blogs: [] })
    } else if (tab === 'questions') {
      this.setData({ questions: [] })
    } else if (tab === 'dynamics') {
      this.setData({ dynamics: [] })
    }
    
    // 加载内容
    this.loadContent()
  },

  /**
   * 加载内容列表
   */
  async loadContent() {
    if (this.data.loading || !this.data.hasMore) return
    
    this.setData({ loading: true })
    
    try {
      let response
      const params = {
        page: this.data.page,
        page_size: this.data.pageSize
      }
      
      if (this.data.activeTab === 'blogs') {
        response = await getUserBlogs(this.data.userId, params)
      } else if (this.data.activeTab === 'questions') {
        response = await getUserQuestions(this.data.userId, params)
      } else if (this.data.activeTab === 'dynamics') {
        response = await getUserDynamics(this.data.userId, params)
      }
      
      if (isSuccess(response)) {
        const paginationData = getPaginationData(response)
        const currentList = this.data[this.data.activeTab]
        const newList = this.data.page === 1 ? paginationData.items : [...currentList, ...paginationData.items]
        
        this.setData({
          [this.data.activeTab]: newList,
          total: paginationData.total,
          hasMore: newList.length < paginationData.total
        })
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('加载内容失败:', error)
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
    } finally {
      this.setData({ loading: false })
    }
  },

  /**
   * 处理关注/取消关注
   */
  async handleFollow() {
    if (!isLoggedIn()) {
      wx.navigateTo({
        url: '/pages/auth/login/login'
      })
      return
    }
    
    const isFollowing = this.data.isFollowing
    
    try {
      let response
      if (isFollowing) {
        response = await unfollowUser(this.data.userId)
      } else {
        response = await followUser(this.data.userId)
      }
      
      if (isSuccess(response)) {
        this.setData({
          isFollowing: !isFollowing,
          'userInfo.followers_count': this.data.userInfo.followers_count + (isFollowing ? -1 : 1)
        })
        
        wx.showToast({
          title: isFollowing ? '已取消关注' : '关注成功',
          icon: 'success'
        })
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('关注操作失败:', error)
      wx.showToast({
        title: '操作失败',
        icon: 'none'
      })
    }
  },

  /**
   * 跳转到设置页面
   */
  goToSettings() {
    wx.navigateTo({
      url: '/pages/user/settings/settings'
    })
  },

  /**
   * 跳转到关注列表
   */
  goToFollowing() {
    wx.navigateTo({
      url: `/pages/user/following/following?id=${this.data.userId}`
    })
  },

  /**
   * 跳转到粉丝列表
   */
  goToFollowers() {
    wx.navigateTo({
      url: `/pages/user/followers/followers?id=${this.data.userId}`
    })
  },

  /**
   * 触底加载更多
   */
  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.setData({
        page: this.data.page + 1
      })
      this.loadContent()
    }
  },

  /**
   * 下拉刷新
   */
  onPullDownRefresh() {
    this.setData({
      page: 1,
      hasMore: true
    })
    
    // 清空当前列表
    if (this.data.activeTab === 'blogs') {
      this.setData({ blogs: [] })
    } else if (this.data.activeTab === 'questions') {
      this.setData({ questions: [] })
    } else if (this.data.activeTab === 'dynamics') {
      this.setData({ dynamics: [] })
    }
    
    Promise.all([
      this.loadUserInfo(),
      this.loadContent()
    ]).then(() => {
      wx.stopPullDownRefresh()
    })
  }
})
