/**
 * 编辑资料页面
 */

const { getCurrentUserInfo, updateUserInfo, uploadAvatar } = require('../../../api/user')
const { isSuccess, getData, getErrorMessage, getFieldErrors } = require('../../../utils/response')

Page({
  data: {
    userInfo: {},
    nickname: '',
    bio: '',
    avatarUrl: '',
    submitting: false
  },

  onLoad() {
    this.loadUserInfo()
  },

  /**
   * 加载用户信息
   */
  async loadUserInfo() {
    wx.showLoading({ title: '加载中...' })
    
    try {
      const response = await getCurrentUserInfo()
      
      if (isSuccess(response)) {
        const userInfo = getData(response)
        this.setData({
          userInfo: userInfo,
          nickname: userInfo.nickname || userInfo.username || '',
          bio: userInfo.bio || ''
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
    } finally {
      wx.hideLoading()
    }
  },

  /**
   * 选择头像
   */
  chooseAvatar() {
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const tempFilePath = res.tempFilePaths[0]
        
        // 显示预览
        this.setData({
          avatarUrl: tempFilePath
        })
        
        // 上传头像
        this.uploadAvatarImage(tempFilePath)
      }
    })
  },

  /**
   * 上传头像
   */
  async uploadAvatarImage(filePath) {
    wx.showLoading({ title: '上传中...' })
    
    try {
      const response = await uploadAvatar(filePath)
      
      if (isSuccess(response)) {
        const data = getData(response)
        wx.showToast({
          title: '头像上传成功',
          icon: 'success'
        })
        
        // 更新头像URL
        this.setData({
          avatarUrl: data.avatar_url
        })
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
        
        // 恢复原头像
        this.setData({
          avatarUrl: ''
        })
      }
    } catch (error) {
      console.error('上传头像失败:', error)
      wx.showToast({
        title: '上传失败',
        icon: 'none'
      })
      
      // 恢复原头像
      this.setData({
        avatarUrl: ''
      })
    } finally {
      wx.hideLoading()
    }
  },

  /**
   * 昵称输入
   */
  onNicknameInput(e) {
    this.setData({
      nickname: e.detail.value
    })
  },

  /**
   * 简介输入
   */
  onBioInput(e) {
    this.setData({
      bio: e.detail.value
    })
  },

  /**
   * 提交表单
   */
  async handleSubmit(e) {
    const { nickname, bio } = e.detail.value
    
    // 验证昵称
    if (!nickname || nickname.trim().length === 0) {
      wx.showToast({
        title: '请输入昵称',
        icon: 'none'
      })
      return
    }
    
    if (nickname.trim().length < 2) {
      wx.showToast({
        title: '昵称至少2个字符',
        icon: 'none'
      })
      return
    }
    
    this.setData({ submitting: true })
    
    try {
      const response = await updateUserInfo({
        nickname: nickname.trim(),
        bio: bio.trim()
      })
      
      if (isSuccess(response)) {
        wx.showToast({
          title: '保存成功',
          icon: 'success'
        })
        
        // 更新本地用户信息
        const user = wx.getStorageSync('user')
        if (user) {
          user.nickname = nickname.trim()
          user.bio = bio.trim()
          wx.setStorageSync('user', user)
        }
        
        // 延迟返回
        setTimeout(() => {
          wx.navigateBack()
        }, 1500)
      } else {
        const errors = getFieldErrors(response)
        
        if (errors.nickname) {
          wx.showToast({
            title: errors.nickname[0],
            icon: 'none'
          })
        } else if (errors.bio) {
          wx.showToast({
            title: errors.bio[0],
            icon: 'none'
          })
        } else {
          wx.showToast({
            title: getErrorMessage(response),
            icon: 'none'
          })
        }
      }
    } catch (error) {
      console.error('保存失败:', error)
      wx.showToast({
        title: '保存失败',
        icon: 'none'
      })
    } finally {
      this.setData({ submitting: false })
    }
  }
})
