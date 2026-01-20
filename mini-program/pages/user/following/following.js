/**
 * 关注列表
 */

const { getFollowingList, followUser, unfollowUser } = require('../../../api/user')
const { isSuccess, getPaginationData, getErrorMessage } = require('../../../utils/response')
const { isLoggedIn } = require('../../../utils/auth')
const { getUserAvatarUrl } = require('../../../utils/image')

Page({
  data: {
    userId: null,
    users: [],
    page: 1,
    pageSize: 20,
    total: 0,
    hasMore: true,
    loading: false
  },

  onLoad(options) {
    const userId = options.id ? parseInt(options.id) : null
    this.setData({ userId })
    this.loadFollowing()
  },

  /**
   * 加载关注列表
   */
  async loadFollowing() {
    if (this.data.loading || !this.data.hasMore) return
    
    this.setData({ loading: true })
    
    try {
      const response = await getFollowingList(this.data.userId, {
        page: this.data.page,
        page_size: this.data.pageSize
      })
      
      if (isSuccess(response)) {
        const paginationData = getPaginationData(response)
        // 处理头像URL
        const usersWithAvatar = paginationData.items.map(user => ({
          ...user,
          avatarUrl: getUserAvatarUrl(user)
        }))
        const newUsers = this.data.page === 1 ? usersWithAvatar : [...this.data.users, ...usersWithAvatar]
        
        this.setData({
          users: newUsers,
          total: paginationData.total,
          hasMore: newUsers.length < paginationData.total
        })
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('加载关注列表失败:', error)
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
  async handleFollow(e) {
    if (!isLoggedIn()) {
      wx.navigateTo({
        url: '/pages/auth/login/login'
      })
      return
    }
    
    const userId = e.currentTarget.dataset.id
    const isFollowing = e.currentTarget.dataset.following
    
    try {
      let response
      if (isFollowing) {
        response = await unfollowUser(userId)
      } else {
        response = await followUser(userId)
      }
      
      if (isSuccess(response)) {
        // 更新列表中的关注状态
        const users = this.data.users.map(user => {
          if (user.id === userId) {
            return { ...user, is_following: !isFollowing }
          }
          return user
        })
        
        this.setData({ users })
        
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
   * 跳转到用户主页
   */
  goToProfile(e) {
    const userId = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/user/profile/profile?id=${userId}`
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
      this.loadFollowing()
    }
  },

  /**
   * 下拉刷新
   */
  onPullDownRefresh() {
    this.setData({
      page: 1,
      users: [],
      hasMore: true
    })
    
    this.loadFollowing().then(() => {
      wx.stopPullDownRefresh()
    })
  }
})
