/**
 * 优化图片组件
 * 支持WebP格式、懒加载、缓存等功能
 */

const { ImageUtils, ImageCache } = require('../../utils/image')

Component({
  properties: {
    // 图片源
    src: {
      type: String,
      value: '',
      observer: 'onSrcChange'
    },
    
    // WebP格式图片源
    webpSrc: {
      type: String,
      value: ''
    },
    
    // 图片数据对象（包含多尺寸）
    imageData: {
      type: Object,
      value: null,
      observer: 'onImageDataChange'
    },
    
    // 首选尺寸
    preferredSize: {
      type: String,
      value: 'medium'
    },
    
    // 图片模式
    mode: {
      type: String,
      value: 'aspectFill'
    },
    
    // 懒加载
    lazyLoad: {
      type: Boolean,
      value: true
    },
    
    // 是否显示加载状态
    showLoading: {
      type: Boolean,
      value: true
    },
    
    // 是否显示错误状态
    showError: {
      type: Boolean,
      value: true
    },
    
    // 占位图片
    placeholder: {
      type: String,
      value: ''
    },
    
    // 错误图片
    errorImage: {
      type: String,
      value: ''
    },
    
    // 是否可点击
    clickable: {
      type: Boolean,
      value: false
    },
    
    // 自定义样式类
    customClass: {
      type: String,
      value: ''
    }
  },

  data: {
    // 当前显示的图片URL
    currentSrc: '',
    
    // 加载状态
    loading: true,
    
    // 错误状态
    error: false,
    
    // 是否支持WebP
    supportsWebP: false
  },

  lifetimes: {
    attached() {
      this.checkWebPSupport()
      this.updateImageSrc()
    }
  },

  methods: {
    /**
     * 检查WebP支持
     */
    checkWebPSupport() {
      // 小程序基础库 2.9.0 开始支持WebP
      const systemInfo = wx.getSystemInfoSync()
      const SDKVersion = systemInfo.SDKVersion
      
      if (this.compareVersion(SDKVersion, '2.9.0') >= 0) {
        this.setData({ supportsWebP: true })
      }
    },
    
    /**
     * 版本比较
     */
    compareVersion(v1, v2) {
      const arr1 = v1.split('.')
      const arr2 = v2.split('.')
      const length = Math.max(arr1.length, arr2.length)
      
      for (let i = 0; i < length; i++) {
        const num1 = parseInt(arr1[i] || 0)
        const num2 = parseInt(arr2[i] || 0)
        
        if (num1 > num2) return 1
        if (num1 < num2) return -1
      }
      
      return 0
    },
    
    /**
     * src变化处理
     */
    onSrcChange() {
      this.updateImageSrc()
    },
    
    /**
     * imageData变化处理
     */
    onImageDataChange() {
      this.updateImageSrc()
    },
    
    /**
     * 更新图片源
     */
    updateImageSrc() {
      let targetSrc = ''
      
      // 优先使用imageData
      if (this.data.imageData) {
        targetSrc = ImageUtils.getBestImageUrl(
          this.data.imageData, 
          this.data.preferredSize
        )
      } else {
        // 根据WebP支持情况选择图片源
        if (this.data.supportsWebP && this.data.webpSrc) {
          targetSrc = this.data.webpSrc
        } else {
          targetSrc = this.data.src
        }
      }
      
      if (targetSrc && targetSrc !== this.data.currentSrc) {
        this.setData({
          currentSrc: targetSrc,
          loading: true,
          error: false
        })
        
        // 预加载图片
        this.preloadImage(targetSrc)
      }
    },
    
    /**
     * 预加载图片
     */
    async preloadImage(url) {
      if (!url) return
      
      try {
        // 检查缓存
        const cachedPath = ImageCache.getCachedImage(url)
        if (cachedPath) {
          this.setData({
            currentSrc: cachedPath,
            loading: false,
            error: false
          })
          return
        }
        
        // 预加载图片
        const localPath = await ImageUtils.preloadImage(url)
        
        // 更新图片源为本地路径
        this.setData({
          currentSrc: localPath,
          loading: false,
          error: false
        })
        
      } catch (error) {
        console.error('图片预加载失败:', error)
        
        // 预加载失败，直接使用原URL
        this.setData({
          currentSrc: url,
          loading: false,
          error: false
        })
      }
    },
    
    /**
     * 图片加载成功
     */
    onImageLoad(e) {
      this.setData({
        loading: false,
        error: false
      })
      
      this.triggerEvent('load', {
        detail: e.detail
      })
    },
    
    /**
     * 图片加载失败
     */
    onImageError(e) {
      this.setData({
        loading: false,
        error: true
      })
      
      // 如果有错误图片，显示错误图片
      if (this.data.errorImage) {
        this.setData({
          currentSrc: this.data.errorImage,
          error: false
        })
      }
      
      this.triggerEvent('error', {
        detail: e.detail
      })
    },
    
    /**
     * 图片点击
     */
    onImageTap(e) {
      if (this.data.clickable) {
        this.triggerEvent('tap', {
          detail: e.detail,
          src: this.data.currentSrc,
          imageData: this.data.imageData
        })
      }
    },
    
    /**
     * 重新加载图片
     */
    reload() {
      this.setData({
        loading: true,
        error: false
      })
      this.updateImageSrc()
    }
  }
})