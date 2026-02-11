// components/ui/image-uploader/image-uploader.js
const { ImageCompressor, ImageUploader } = require('../../../utils/image')

Component({
  /**
   * 组件属性
   */
  properties: {
    // 图片类型
    type: {
      type: String,
      value: 'general' // avatar, cover, content, general
    },
    // 最大数量
    maxCount: {
      type: Number,
      value: 1
    },
    // 已有图片
    value: {
      type: Array,
      value: []
    },
    // 宽高比（用于裁剪）
    aspectRatio: {
      type: Number,
      value: 0
    },
    // 是否禁用
    disabled: {
      type: Boolean,
      value: false
    },
    // 是否显示提示
    showTip: {
      type: Boolean,
      value: false
    }
  },

  /**
   * 组件数据
   */
  data: {
    images: []
  },

  /**
   * 数据监听器
   */
  observers: {
    'value': function(value) {
      if (Array.isArray(value)) {
        this.setData({ images: value })
      }
    }
  },

  /**
   * 组件方法
   */
  methods: {
    /**
     * 选择图片
     */
    async handleChoose() {
      const remainingCount = this.data.maxCount - this.data.images.length
      
      if (remainingCount <= 0) {
        wx.showToast({
          title: `最多上传${this.data.maxCount}张`,
          icon: 'none'
        })
        return
      }
      
      try {
        // 选择并压缩图片
        const compressedPaths = await ImageCompressor.chooseAndCompressImages({
          count: remainingCount,
          quality: 80,
          maxWidth: this.getMaxWidth(),
          maxHeight: this.getMaxHeight()
        })
        
        // 上传图片
        await this.uploadImages(compressedPaths)
      } catch (error) {
        console.error('选择图片失败:', error)
        if (error.errMsg && !error.errMsg.includes('cancel')) {
          wx.showToast({
            title: '选择图片失败',
            icon: 'none'
          })
        }
      }
    },

    /**
     * 上传图片
     */
    async uploadImages(filePaths) {
      const newImages = filePaths.map((path, index) => ({
        tempPath: path,
        uploading: true,
        progress: 0
      }))
      
      this.setData({
        images: [...this.data.images, ...newImages]
      })
      
      for (let i = 0; i < filePaths.length; i++) {
        const index = this.data.images.length - filePaths.length + i
        
        try {
          const result = await ImageUploader.uploadImage(filePaths[i], {
            type: this.data.type,
            quality: 80,
            generate_sizes: true
          })
          
          // 更新图片信息
          const images = [...this.data.images]
          images[index] = {
            ...result,
            uploading: false,
            progress: 100
          }
          
          this.setData({ images })
          this.triggerChange()
        } catch (error) {
          console.error('上传失败:', error)
          
          // 移除失败的图片
          const images = this.data.images.filter((_, idx) => idx !== index)
          this.setData({ images })
          
          wx.showToast({
            title: error.errMsg || '上传失败',
            icon: 'none'
          })
        }
      }
    },

    /**
     * 删除图片
     */
    handleDelete(e) {
      const { index } = e.currentTarget.dataset
      
      wx.showModal({
        title: '提示',
        content: '确定删除这张图片吗？',
        success: (res) => {
          if (res.confirm) {
            const images = this.data.images.filter((_, i) => i !== index)
            this.setData({ images })
            this.triggerChange()
          }
        }
      })
    },

    /**
     * 触发change事件
     */
    triggerChange() {
      this.triggerEvent('change', { images: this.data.images })
    },

    /**
     * 获取最大宽度
     */
    getMaxWidth() {
      const typeConfig = {
        avatar: 800,
        cover: 1200,
        content: 1200,
        general: 1200
      }
      return typeConfig[this.data.type] || 1200
    },

    /**
     * 获取最大高度
     */
    getMaxHeight() {
      const typeConfig = {
        avatar: 800,
        cover: 630,
        content: 1200,
        general: 1200
      }
      return typeConfig[this.data.type] || 1200
    }
  }
})
