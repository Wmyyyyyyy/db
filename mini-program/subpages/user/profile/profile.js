// subpages/user/profile/profile.js

const { getUserProfile } = require('../../../api/user')
const { isSuccess, getData, getErrorMessage } = require('../../../utils/response')
const { isLoggedIn, getCurrentUser } = require('../../../utils/auth')

Page({
  /**
   * 页面的初始数据
   */
  data: {
    userId: null,
    userProfile: null,
    loading: false,
    
    // 用户信息
    currentUser: null,
    isLoggedIn: false,
    isOwner: false
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    console.log('User Profile onLoad:', options)
    
    if (!options.id) {
      wx.showToast({
        title: '用户ID不能为空',
        icon: 'none'
      })
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
      return
    }

    const currentUser = getCurrentUser()
    const userId = parseInt(options.id)
    
    this.setData({
      userId,
      currentUser,
      isLoggedIn: isLoggedIn(),
      isOwner: currentUser && currentUser.id === userId
    })

    this.loadUserProfile()
  },

  /**
   * 加载用户资料
   */
  async loadUserProfile() {
    this.setData({ loading: true })

    try {
      const response = await getUserProfile(this.data.userId)
      
      if (isSuccess(response)) {
        const userProfile = getData(response)
        this.setData({ userProfile })
        
        // 设置页面标题
        wx.setNavigationBarTitle({
          title: userProfile.username || '用户资料'
        })
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('加载用户资料失败:', error)
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
    } finally {
      this.setData({ loading: false })
    }
  },

  /**
   * 关注/取消关注用户
   */
  toggleFollow() {
    if (!this.data.isLoggedIn) {
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      })
      return
    }

    // TODO: 实现关注功能
    wx.showToast({
      title: '功能开发中',
      icon: 'none'
    })
  },

  /**
   * 查看用户动态
   */
  viewUserDynamics() {
    wx.navigateTo({
      url: `/pages/user/dynamics?userId=${this.data.userId}`
    })
  },

  /**
   * 查看用户博客
   */
  viewUserBlogs() {
    wx.navigateTo({
      url: `/pages/user/blogs?userId=${this.data.userId}`
    })
  },

  /**
   * 编辑个人资料
   */
  editProfile() {
    wx.navigateTo({
      url: '/subpages/user/edit-profile/edit-profile'
    })
  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage() {
    const userProfile = this.data.userProfile
    return {
      title: userProfile ? `${userProfile.username}的个人主页` : '用户主页',
      path: `/subpages/user/profile/profile?id=${this.data.userId}`,
      imageUrl: userProfile ? userProfile.avatar : ''
    }
  }
})