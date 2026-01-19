// components/lazy-image/lazy-image.js
const { getThumbnailUrl, lazyLoadConfig } = require('../../utils/image')

Component({
  /**
   * 组件的属性列表
   */
  properties: {
    // 图片地址
    src: {
      type: String,
      value: '',
      observer: function(newVal) {
        if (newVal) {
          this.loadImage()
        }
      }
    },
    // 图片模式
    mode: {
      type: String,
      value: 'aspectFill'
    },
    // 宽度
    width: {
      type: String,
      value: '100%'
    },
    // 高度
    height: {
      type: String,
      value: '400rpx'
    },
    // 是否使用缩略图
    useThumbnail: {
      type: Boolean,
      value: true
    },
    // 缩略图宽度
    thumbnailWidth: {
      type: Number,
      value: 300
    },
    // 缩略图高度
    thumbnailHeight: {
      type: Number,
      value: 300
    },
    // 占位图
    placeholder: {
      type: String,
      value: lazyLoadConfig.placeholder
    },
    // 错误图
    errorImage: {
      type: String,
      value: lazyLoadConfig.errorImage
    },
    // 自定义样式类
    imageClass: {
      type: String,
      value: ''
    }
  },

  /**
   * 组件的初始数据
   */
  data: {
    currentSrc: '',
    loaded: false,
    loading: false,
    error: false
  },

  /**
   * 组件的方法列表
   */
  methods: {
    /**
     * 加载图片
     */
    loadImage() {
      if (!this.data.src) return

      this.setData({
        loading: true,
        error: false
      })

      // 如果使用缩略图，生成缩略图URL
      let imageSrc = this.data.src
      if (this.data.useThumbnail) {
        imageSrc = getThumbnailUrl(
          this.data.src,
          this.data.thumbnailWidth,
          this.data.thumbnailHeight
        )
      }

      this.setData({
        currentSrc: imageSrc,
        loaded: true
      })
    },

    /**
     * 图片加载成功
     */
    onImageLoad(e) {
      this.setData({
        loading: false,
        error: false
      })
      this.triggerEvent('load', e.detail)
    },

    /**
     * 图片加载失败
     */
    onImageError(e) {
      console.error('图片加载失败:', this.data.src)
      this.setData({
        currentSrc: this.data.errorImage,
        loading: false,
        error: true
      })
      this.triggerEvent('error', e.detail)
    },

    /**
     * 图片点击
     */
    onImageTap(e) {
      this.triggerEvent('tap', {
        src: this.data.src
      })
    }
  }
})
