Page({
  data: {
    imageSrc: '',
    cropperWidth: 600,
    cropperHeight: 400  // 3:2比例
  },

  onLoad(options) {
    this.cropper = this.selectComponent('#image-cropper')
    this.setData({ imageSrc: options.imageSrc || '' })
    wx.showLoading({ title: '加载中...' })
  },

  cropperLoad() {
    console.log('[Cropper] 裁剪器初始化完成')
  },

  imageLoad(e) {
    console.log('[Cropper] 图片加载完成', e.detail)
    wx.hideLoading()
    
    if (this.cropper && this.cropper.imgReset) {
      this.cropper.imgReset()
    }
  },

  cancel() {
    wx.navigateBack()
  },

  confirm() {
    if (!this.cropper) {
      wx.showToast({
        title: '裁剪器未初始化',
        icon: 'none'
      })
      return
    }

    wx.showLoading({ title: '处理中...' })

    this.cropper.getImg((obj) => {
      wx.hideLoading()
      
      console.log('[Cropper] 裁剪完成', obj)
      
      // 返回裁剪后的图片路径给上一页
      const pages = getCurrentPages()
      const prevPage = pages[pages.length - 2]
      
      if (prevPage && prevPage.setCoverImage) {
        prevPage.setCoverImage(obj.url)
      }
      
      wx.navigateBack()
    })
  }
})
