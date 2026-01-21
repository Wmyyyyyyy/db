// components/lazy-image/lazy-image.js

const { getImageUrl, getDefaultAvatar, lazyLoadConfig } = require('../../utils/image')

Component({
  /**
   * 组件的属性列表
   */
  properties: {
    // 图片源地址
    src: {
      type: String,
      value: '',
      observer: 'onSrcChange'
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
      value: '200rpx'
    },
    
    // 占位图
    placeholder: {
      type: String,
      value: ''
    },
    
    // 错误图
    errorImage: {
      type: String,
      value: ''
    },
    
    // 是否启用懒加载
    lazyLoad: {
      type: Boolean,
      value: true
    },
    
    // 是否显示加载指示器
    showLoading: {
      type: Boolean,
      value: true
    },
    
    // 是否启用缓存
    enableCache: {
      type: Boolean,
      value: true
    },
    
    // 预设尺寸类型
    sizeType: {
      type: String,
      value: '' // small, medium, large, avatar
    },
    
    // 是否启用淡入动画
    fadeIn: {
      type: Boolean,
      value: true
    }
  },

  /**
   * 组件的初始数据
   */
  data: {
    // 实际显示的图片地址
    actualSrc: '',
    
    // 占位图地址
    placeholderSrc: '',
    
    // 错误图地址
    errorSrc: '',
    
    // 加载状态
    loading: false,
    loaded: false,
    error: false,
    
    // 缓存键
    cacheKey: ''
  },

  /**
   * 组件生命周期
   */
  lifetimes: {
    attached() {
      this.initComponent()
    }
  },

  /**
   * 组件的方法列表
   */
  methods: {
    /**
     * 初始化组件
     */
    initComponent() {
      // 设置占位图和错误图
      const placeholderSrc = this.properties.placeholder || lazyLoadConfig.placeholder
      const errorSrc = this.properties.errorImage || lazyLoadConfig.errorImage
      
      this.setData({
        placeholderSrc,
        errorSrc
      })
      
      // 处理图片源
      this.processSrc()
    },

    /**
     * 图片源变化处理
     */
    onSrcChange() {
      this.processSrc()
    },

    /**
     * 处理图片源
     */
    processSrc() {
      const src = this.properties.src
      
      if (!src) {
        this.setData({
          actualSrc: '',
          loaded: false,
          error: false,
          loading: false
        })
        return
      }

      // 生成缓存键
      const cacheKey = this.generateCacheKey(src)
      
      // 检查缓存
      if (this.properties.enableCache) {
        const cachedSrc = this.getCachedImage(cacheKey)
        if (cachedSrc) {
          this.setData({
            actualSrc: cachedSrc,
            cacheKey,
            loading: false,
            loaded: true,
            error: false
          })
          return
        }
      }

      // 处理图片URL
      const processedSrc = getImageUrl(src)
      
      this.setData({
        actualSrc: processedSrc,
        cacheKey,
        loading: true,
        loaded: false,
        error: false
      })
    },

    /**
     * 图片加载成功
     */
    onImageLoad(e) {
      const { actualSrc, cacheKey } = this.data
      
      // 缓存图片
      if (this.properties.enableCache && cacheKey) {
        this.cacheImage(cacheKey, actualSrc)
      }
      
      this.setData({
        loading: false,
        loaded: true,
        error: false
      })
      
      // 触发加载成功事件
      this.triggerEvent('load', {
        src: actualSrc,
        detail: e.detail
      })
    },

    /**
     * 图片加载失败
     */
    onImageError(e) {
      this.setData({
        loading: false,
        loaded: false,
        error: true
      })
      
      // 触发加载失败事件
      this.triggerEvent('error', {
        src: this.data.actualSrc,
        detail: e.detail
      })
    },

    /**
     * 生成缓存键
     */
    generateCacheKey(src) {
      // 使用简单的哈希算法生成缓存键
      let hash = 0
      for (let i = 0; i < src.length; i++) {
        const char = src.charCodeAt(i)
        hash = ((hash << 5) - hash) + char
        hash = hash & hash // 转换为32位整数
      }
      return `img_${Math.abs(hash)}`
    },

    /**
     * 获取缓存的图片
     */
    getCachedImage(cacheKey) {
      try {
        const cached = wx.getStorageSync(`lazy_image_${cacheKey}`)
        if (cached && cached.expiry > Date.now()) {
          return cached.src
        }
        // 过期则删除
        if (cached) {
          wx.removeStorageSync(`lazy_image_${cacheKey}`)
        }
      } catch (error) {
        console.warn('获取图片缓存失败:', error)
      }
      return null
    },

    /**
     * 缓存图片
     */
    cacheImage(cacheKey, src) {
      try {
        const expiry = Date.now() + (24 * 60 * 60 * 1000) // 24小时过期
        wx.setStorageSync(`lazy_image_${cacheKey}`, {
          src,
          expiry
        })
      } catch (error) {
        console.warn('缓存图片失败:', error)
      }
    },

    /**
     * 清理过期缓存
     */
    cleanExpiredCache() {
      try {
        const info = wx.getStorageInfoSync()
        const now = Date.now()
        
        info.keys.forEach(key => {
          if (key.startsWith('lazy_image_')) {
            try {
              const cached = wx.getStorageSync(key)
              if (cached && cached.expiry <= now) {
                wx.removeStorageSync(key)
              }
            } catch (error) {
              // 忽略单个缓存项的错误
            }
          }
        })
      } catch (error) {
        console.warn('清理缓存失败:', error)
      }
    }
  }
})