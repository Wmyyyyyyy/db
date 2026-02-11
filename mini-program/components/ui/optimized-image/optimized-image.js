// components/ui/optimized-image/optimized-image.js
const { ImageUtils, getUserAvatarUrl, getImageUrl } = require('../../../utils/image')

Component({
  /**
   * 组件属性
   */
  properties: {
    // 图片数据（对象或URL字符串）
    src: {
      type: null,
      value: ''
    },
    // 首选尺寸
    preferredSize: {
      type: String,
      value: 'medium' // thumbnail, small, medium, large
    },
    // 图片模式
    mode: {
      type: String,
      value: 'aspectFill'
    },
    // 是否懒加载
    lazyLoad: {
      type: Boolean,
      value: true
    },
    // 是否显示加载状态
    showLoading: {
      type: Boolean,
      value: true
    },
    // 默认图片
    defaultImage: {
      type: String,
      value: ''
    },
    // 圆角
    borderRadius: {
      type: String,
      value: '0'
    },
    // 宽高比
    aspectRatio: {
      type: Number,
      value: 0
    },
    // 自定义类名
    className: {
      type: String,
      value: ''
    }
  },

  /**
   * 组件数据
   */
  data: {
    imageUrl: '',
    loading: true,
    error: false,
    containerStyle: '',
    imageStyle: ''
  },

  /**
   * 数据监听器
   */
  observers: {
    'src, preferredSize': function(src, preferredSize) {
      this.loadImage(src, preferredSize)
    },
    'borderRadius, aspectRatio': function() {
      this.updateStyles()
    }
  },

  /**
   * 组件方法
   */
  methods: {
    /**
     * 加载图片
     */
    loadImage(src, preferredSize) {
      this.setData({
        loading: true,
        error: false
      })
      
      let imageUrl = ''
      
      // 处理不同类型的src
      if (typeof src === 'string') {
        // 字符串URL
        imageUrl = getImageUrl(src, this.data.defaultImage)
      } else if (typeof src === 'object' && src !== null) {
        // 图片对象（包含多尺寸）
        imageUrl = ImageUtils.getBestImageUrl(src, preferredSize)
      }
      
      // 如果没有有效URL，使用默认图片
      if (!imageUrl && this.data.defaultImage) {
        imageUrl = this.data.defaultImage
      }
      
      this.setData({ imageUrl })
    },

    /**
     * 图片加载成功
     */
    handleLoad() {
      this.setData({
        loading: false,
        error: false
      })
      this.triggerEvent('load')
    },

    /**
     * 图片加载失败
     */
    handleError() {
      this.setData({
        loading: false,
        error: true,
        imageUrl: this.data.defaultImage
      })
      this.triggerEvent('error')
    },

    /**
     * 更新样式
     */
    updateStyles() {
      const { borderRadius, aspectRatio } = this.data
      
      let containerStyle = ''
      let imageStyle = ''
      
      // 圆角
      if (borderRadius) {
        containerStyle += `border-radius: ${borderRadius};`
        imageStyle += `border-radius: ${borderRadius};`
      }
      
      // 宽高比
      if (aspectRatio > 0) {
        containerStyle += `padding-bottom: ${(1 / aspectRatio) * 100}%;`
      }
      
      this.setData({ containerStyle, imageStyle })
    }
  }
})
