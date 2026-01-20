/**
 * 编辑资料页面
 */

const { getCurrentUserInfo, updateUserInfo, uploadAvatar } = require('../../../api/user')
const { isSuccess, getData, getErrorMessage } = require('../../../utils/response')
const { chooseAndCompressImages } = require('../../../utils/image')
const { getUserAvatarUrl } = require('../../../utils/image')

Page({
  data: {
    userInfo: {},
    
    // 表单数据
    nickname: '',
    bio: '',
    avatarUrl: '',
    
    // 是否修改过
    isModified: false,
    
    // 加载状态
    uploading: false,
    saving: false
  },

  onLoad() {
    this.loadUserInfo()
  },

  /**
   * 加载用户信息
   */
  async loadUserInfo() {
    try {
      const response = await getCurrentUserInfo()
      
      if (isSuccess(response)) {
        const userInfo = getData(response)
        this.setData({
          userInfo: userInfo,
          nickname: userInfo.nickname || '',
          bio: userInfo.bio || '',
          avatarUrl: getUserAvatarUrl(userInfo)
        })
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
    }
  },

  /**
   * 选择头像
   */
  async chooseAvatar() {
    try {
      // 选择并压缩图片
      const compressedPaths = await chooseAndCompressImages(1, ['compressed'], ['album', 'camera'], 80)
      
      if (compressedPaths && compressedPaths.length > 0) {
        const filePath = compressedPaths[0]
        
        // 显示加载提示
        this.setData({ uploading: true })
        wx.showLoading({ title: '上传中...' })
        
        // 上传头像
        const response = await uploadAvatar(filePath)
        
        wx.hideLoading()
        this.setData({ uploading: false })
        
        if (isSuccess(response)) {
          const data = getData(response)
          
          // 更新头像URL
          this.setData({
            avatarUrl: data.avatar_url,
            isModified: true
          })
          
          // 更新本地存储的用户信息
          const user = wx.getStorageSync('user')
          if (user) {
            user.avatar_url = data.avatar_url
            wx.setStorageSync('user', user)
          }
          
          // 触发全局事件，通知其他页面更新头像
          getApp().globalData.userAvatarUpdated = true
          
          wx.showToast({
            title: '上传成功',
            icon: 'success'
          })
        } else {
          wx.showToast({
            title: getErrorMessage(response),
            icon: 'none'
          })
        }
      }
    } catch (error) {
      console.error('选择头像失败:', error)
      wx.hideLoading()
      this.setData({ uploading: false })
      wx.showToast({
        title: '上传失败',
        icon: 'none'
      })
    }
  },

  /**
   * 昵称输入
   */
  onNicknameInput(e) {
    this.setData({
      nickname: e.detail.value,
      isModified: true
    })
  },

  /**
   * 个人简介输入
   */
  onBioInput(e) {
    this.setData({
      bio: e.detail.value,
      isModified: true
    })
  },

  /**
   * 保存修改
   */
  async handleSave() {
    // 验证昵称
    const nickname = this.data.nickname.trim()
    if (!nickname) {
      wx.showToast({
        title: '请输入昵称',
        icon: 'none'
      })
      return
    }
    
    if (nickname.length > 20) {
      wx.showToast({
        title: '昵称不能超过20个字符',
        icon: 'none'
      })
      return
    }
    
    // 验证个人简介
    const bio = this.data.bio.trim()
    if (bio.length > 200) {
      wx.showToast({
        title: '个人简介不能超过200个字符',
        icon: 'none'
      })
      return
    }
    
    // 显示加载提示
    this.setData({ saving: true })
    wx.showLoading({ title: '保存中...' })
    
    try {
      const response = await updateUserInfo({
        nickname: nickname,
        bio: bio
      })
      
      wx.hideLoading()
      this.setData({ saving: false })
      
      if (isSuccess(response)) {
        const updatedUser = getData(response)
        
        // 更新本地存储的用户信息
        wx.setStorageSync('user', updatedUser)
        
        // 触发全局事件，通知其他页面更新用户信息
        getApp().globalData.userInfoUpdated = true
        
        wx.showToast({
          title: '保存成功',
          icon: 'success'
        })
        
        // 延迟返回
        setTimeout(() => {
          wx.navigateBack()
        }, 1500)
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('保存失败:', error)
      wx.hideLoading()
      this.setData({ saving: false })
      wx.showToast({
        title: '保存失败',
        icon: 'none'
      })
    }
  },

  /**
   * 取消编辑
   */
  handleCancel() {
    if (this.data.isModified) {
      wx.showModal({
        title: '提示',
        content: '确定要放弃修改吗？',
        success: (res) => {
          if (res.confirm) {
            wx.navigateBack()
          }
        }
      })
    } else {
      wx.navigateBack()
    }
  }
})
