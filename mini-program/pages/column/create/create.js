// pages/column/create/create.js
const { createColumn } = require('../../../api/column')
const { isSuccess, getData, getErrorMessage } = require('../../../utils/response')
const { requireAuth } = require('../../../utils/auth')
const { ImageCompressor, ImageUploader } = require('../../../utils/image')

Page({
  data: {
    // 表单数据
    form: {
      name: '',
      description: '',
      cover_image: ''
    },
    
    // 封面图
    coverImage: '',
    
    // 状态
    submitting: false
  },

  onLoad() {
    // 检查登录状态
    if (!requireAuth('/pages/column/create/create')) {
      return
    }
  },

  /**
   * 名称输入
   */
  onNameInput(e) {
    this.setData({
      'form.name': e.detail.value
    })
  },

  /**
   * 描述输入
   */
  onDescriptionInput(e) {
    this.setData({
      'form.description': e.detail.value
    })
  },

  /**
   * 选择封面图
   */
  async chooseCover() {
    try {
      // 使用 ImageCompressor 选择并自动压缩图片
      const compressedPaths = await ImageCompressor.chooseAndCompressImages({
        count: 1,
        quality: 80,           // 固定80%压缩质量
        maxWidth: 1200,        // 最大宽度
        maxHeight: 400         // 专栏封面推荐尺寸 1200x400
      })
      
      wx.showLoading({ title: '上传中...' })
      
      // 上传压缩后的图片
      const result = await ImageUploader.uploadImage(compressedPaths[0], {
        type: 'cover',         // 封面图类型
        quality: 80,           // 固定80%
        generate_sizes: true   // 生成多尺寸
      })
      
      wx.hideLoading()
      
      // 优先使用压缩后的URL
      const imageUrl = result.compressed_url || result.original_url
      
      this.setData({
        coverImage: imageUrl,
        'form.cover_image': imageUrl
      })
      
      wx.showToast({
        title: '上传成功',
        icon: 'success'
      })
    } catch (error) {
      wx.hideLoading()
      console.error('上传封面失败:', error)
      
      // 用户取消选择不提示错误
      if (error.errMsg && !error.errMsg.includes('cancel')) {
        wx.showToast({
          title: '上传失败',
          icon: 'none'
        })
      }
    }
  },

  /**
   * 删除封面图
   */
  removeCover() {
    this.setData({
      coverImage: '',
      'form.cover_image': ''
    })
  },

  /**
   * 验证表单
   */
  validateForm() {
    const { name, description } = this.data.form
    
    if (!name || !name.trim()) {
      wx.showToast({
        title: '请输入专栏名称',
        icon: 'none'
      })
      return false
    }
    
    if (name.length > 100) {
      wx.showToast({
        title: '名称不能超过100字',
        icon: 'none'
      })
      return false
    }
    
    if (description && description.length > 500) {
      wx.showToast({
        title: '描述不能超过500字',
        icon: 'none'
      })
      return false
    }
    
    return true
  },

  /**
   * 创建专栏
   */
  async submit() {
    if (!this.validateForm()) return
    
    if (this.data.submitting) return
    
    // 确认创建
    const confirmRes = await wx.showModal({
      title: '确认创建',
      content: '确定要创建这个专栏吗？',
      confirmText: '创建',
      cancelText: '取消'
    })
    
    if (!confirmRes.confirm) return
    
    this.setData({ submitting: true })
    
    wx.showLoading({ title: '创建中...' })
    
    try {
      const response = await createColumn(this.data.form)
      
      wx.hideLoading()
      
      if (isSuccess(response)) {
        const data = getData(response)
        
        wx.showToast({
          title: '创建成功',
          icon: 'success'
        })
        
        // 延迟跳转到专栏详情
        setTimeout(() => {
          wx.redirectTo({
            url: `/pages/column/detail/detail?id=${data.id}`
          })
        }, 1500)
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      wx.hideLoading()
      wx.showToast({
        title: '创建失败',
        icon: 'none'
      })
    } finally {
      this.setData({ submitting: false })
    }
  }
})
