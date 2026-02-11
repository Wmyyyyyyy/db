const User = require('../../../models/user')

Page({
  data: {
    imageSrc: '',
    cropperWidth: 300,
    cropperHeight: 300
  },

  onLoad(options) {
    // 获取裁剪器实例
    this.cropper = this.selectComponent('#image-cropper')
    
    // 设置图片源
    this.setData({
      imageSrc: options.imageSrc || ''
    })
    
    wx.showLoading({ title: '加载中...' })
  },

  cropperLoad() {
    console.log('[Cropper] 裁剪器初始化完成')
  },

  imageLoad(e) {
    console.log('[Cropper] 图片加载完成', e.detail)
    wx.hideLoading()
    
    // 重置图片状态
    if (this.cropper && this.cropper.imgReset) {
      this.cropper.imgReset()
    }
  },

  tapCut(e) {
    console.log('[Cropper] 点击裁剪框', e.detail)
    
    // 预览裁剪结果
    if (e.detail && e.detail.url) {
      wx.previewImage({
        current: e.detail.url,
        urls: [e.detail.url]
      })
    }
  },

  cancel() {
    wx.navigateBack()
  },

  async confirm() {
    if (!this.cropper) {
      wx.showToast({
        title: '裁剪器未初始化',
        icon: 'none'
      })
      return
    }

    wx.showLoading({ title: '处理中...' })

    this.cropper.getImg(async (obj) => {
      console.log('[Cropper] 裁剪完成', obj)
      
      try {
        // 上传裁剪后的图片
        const response = await User.uploadAvatar(obj.url)
        
        wx.hideLoading()
        
        if (User.handleResponse(response, '上传失败')) {
          User.showSuccess('头像更新成功')
          
          // 更新全局用户信息
          const app = getApp()
          if (app.globalData.userInfo) {
            app.globalData.userInfo.avatar = response.data.avatar
          }
          
          // 返回上一页并刷新
          setTimeout(() => {
            wx.navigateBack()
          }, 1500)
        }
      } catch (error) {
        wx.hideLoading()
        User.showError('上传失败')
        console.error('[Cropper] 上传错误:', error)
      }
    })
  }
})
