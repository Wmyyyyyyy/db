const { createStatusDynamic } = require('../../../api/dynamic')
const { uploadImage } = require('../../../api/common')
const { isSuccess, getData, getErrorMessage } = require('../../../utils/response')

Page({
  data: {
    content: '',
    images: [],
    visibility: 'public',
    publishing: false
  },

  // 输入内容
  handleContentInput(e) {
    this.setData({
      content: e.detail.value
    })
  },

  // 选择图片
  handleChooseImage() {
    const remainingCount = 9 - this.data.images.length

    wx.chooseImage({
      count: remainingCount,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const tempFilePaths = res.tempFilePaths
        this.uploadImages(tempFilePaths)
      }
    })
  },

  // 上传图片
  async uploadImages(filePaths) {
    wx.showLoading({ title: '上传中...' })

    try {
      const uploadPromises = filePaths.map(filePath => this.uploadSingleImage(filePath))
      const results = await Promise.all(uploadPromises)

      // 过滤掉上传失败的图片
      const successUrls = results.filter(url => url !== null)

      if (successUrls.length > 0) {
        this.setData({
          images: [...this.data.images, ...successUrls]
        })
      }

      if (successUrls.length < filePaths.length) {
        wx.showToast({
          title: `${filePaths.length - successUrls.length}张图片上传失败`,
          icon: 'none'
        })
      } else {
        wx.hideLoading()
      }
    } catch (error) {
      wx.hideLoading()
      wx.showToast({
        title: '上传失败',
        icon: 'none'
      })
    }
  },

  // 上传单张图片
  async uploadSingleImage(filePath) {
    try {
      const response = await uploadImage(filePath)

      if (isSuccess(response)) {
        const data = getData(response)
        return data.url || data.path
      } else {
        console.error('上传图片失败:', getErrorMessage(response))
        return null
      }
    } catch (error) {
      console.error('上传图片异常:', error)
      return null
    }
  },

  // 删除图片
  handleDeleteImage(e) {
    const index = e.currentTarget.dataset.index
    const images = this.data.images.filter((_, i) => i !== index)
    this.setData({ images })
  },

  // 切换可见性
  handleVisibilityChange(e) {
    const value = e.currentTarget.dataset.value
    this.setData({ visibility: value })
  },

  // 取消发布
  handleCancel() {
    if (this.data.content || this.data.images.length > 0) {
      wx.showModal({
        title: '确认取消',
        content: '确定要放弃编辑吗？',
        success: (res) => {
          if (res.confirm) {
            wx.navigateBack()
          }
        }
      })
    } else {
      wx.navigateBack()
    }
  },

  // 发布动态
  async handlePublish() {
    // 验证内容
    if (!this.data.content.trim() && this.data.images.length === 0) {
      wx.showToast({
        title: '请输入内容或添加图片',
        icon: 'none'
      })
      return
    }

    if (this.data.publishing) {
      return
    }

    this.setData({ publishing: true })
    wx.showLoading({ title: '发布中...' })

    try {
      const response = await createStatusDynamic({
        content: this.data.content.trim(),
        images: this.data.images,
        visibility: this.data.visibility
      })

      if (isSuccess(response)) {
        wx.hideLoading()
        wx.showToast({
          title: '发布成功',
          icon: 'success'
        })

        // 延迟返回，让用户看到成功提示
        setTimeout(() => {
          wx.navigateBack()
        }, 1500)
      } else {
        wx.hideLoading()
        this.setData({ publishing: false })
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      wx.hideLoading()
      this.setData({ publishing: false })
      wx.showToast({
        title: '发布失败',
        icon: 'none'
      })
    }
  }
})
