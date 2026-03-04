/**
 * 响应式图片 Composable
 * 根据设备类型和使用场景自动选择最佳图片尺寸
 */

import { computed, ref } from 'vue'
import { getDefaultAvatar } from '@/utils/image'
import { useResponsive } from './useResponsive'

/**
 * 图片尺寸映射配置
 */
const SIZE_CONFIG = {
  // 头像尺寸映射
  avatar: {
    xs: 'thumbnail',    // <640px: 50x50
    sm: 'thumbnail',    // 640-767px: 50x50
    md: 'small',        // 768-1023px: 100x100
    lg: 'medium',       // 1024-1279px: 200x200
    xl: 'large',        // 1280-1535px: 300x300
    '2xl': 'large',     // >=1536px: 300x300
  },
  // 封面图尺寸映射
  cover: {
    xs: 'small',        // <640px: 600x315
    sm: 'small',        // 640-767px: 600x315
    md: 'medium',       // 768-1023px: 1200x630
    lg: 'large',        // 1024-1279px: 1600x840
    xl: 'xlarge',       // 1280-1535px: 2000x1050
    '2xl': 'xlarge',    // >=1536px: 2000x1050
  },
  // 内容图片尺寸映射
  content: {
    xs: 'thumbnail',    // <640px: 300px 宽
    sm: 'small',        // 640-767px: 600px 宽
    md: 'medium',       // 768-1023px: 900px 宽
    lg: 'large',        // 1024-1279px: 1200px 宽
    xl: 'xlarge',       // 1280-1535px: 1600px 宽
    '2xl': 'xlarge',    // >=1536px: 1600px 宽
  },
  // 通用图片尺寸映射
  general: {
    xs: 'thumbnail',
    sm: 'small',
    md: 'medium',
    lg: 'large',
    xl: 'xlarge',
    '2xl': 'xlarge',
  },
}

/**
 * 默认尺寸（当没有尺寸变体时使用）
 */
const DEFAULT_SIZES = {
  thumbnail: { width: 150, height: 150 },
  small: { width: 600, height: 315 },
  medium: { width: 900, height: 600 },
  large: { width: 1200, height: 800 },
  xlarge: { width: 1600, height: 1050 },
}

/**
 * 响应式图片 Composable
 * @returns {Object} 图片尺寸相关的方法和计算属性
 */
export function useResponsiveImage() {
  const { getCurrentBreakpoint, isMobile, isTablet, isDesktop } = useResponsive()

  /**
   * 根据 UI 组件尺寸获取对应的图片尺寸名称
   * @param {string} uiSize - UI 组件尺寸 (xs, sm, md, lg, xl, 2xl)
   * @param {string} imageType - 图片类型 (avatar, cover, content, general)
   * @returns {string} 图片尺寸名称 (thumbnail, small, medium, large, xlarge)
   */
  const getImageSizeName = (uiSize = 'md', imageType = 'general') => {
    const config = SIZE_CONFIG[imageType] || SIZE_CONFIG.general
    return config[uiSize] || 'medium'
  }

  /**
   * 获取最佳图片URL
   * @param {Object} imageObj - 图片对象（包含 size_variants, compressed_url 等）
   * @param {string} preferredSize - 首选尺寸名称（可选）
   * @param {string} imageType - 图片类型（可选，用于自动选择尺寸）
   * @returns {string|null} 最佳图片URL
   */
  const getBestImageUrl = (imageObj, preferredSize = null, imageType = 'general') => {
    if (!imageObj) return getDefaultAvatar()

    // 1. 如果指定了具体尺寸，优先使用
    if (preferredSize) {
      if (imageObj.size_variants?.[preferredSize]) {
        return imageObj.size_variants[preferredSize]
      }
    }

    // 2. 根据设备类型自动选择尺寸
    const breakpoint = getCurrentBreakpoint()
    const autoSize = getImageSizeName(breakpoint, imageType)

    if (imageObj.size_variants?.[autoSize]) {
      return imageObj.size_variants[autoSize]
    }

    // 3. 降级到压缩版本
    if (imageObj.compressed_url) {
      return imageObj.compressed_url
    }

    // 4. 最后使用原始图片
    if (imageObj.original_url) {
      return imageObj.original_url
    }

    return null
  }

  /**
   * 获取头像图片URL
   * @param {Object} userOrImageObj - 用户对象或图片对象
   * @param {string} uiSize - UI 尺寸 (xs, sm, md, lg, xl, 2xl)
   * @returns {string} 头像URL
   */
  const getAvatarUrl = (userOrImageObj, uiSize = 'md') => {
    if (!userOrImageObj) return ''

    // 如果是用户对象，提取 avatar_url
    const imageObj = userOrImageObj.avatar_url
      ? {
        compressed_url: userOrImageObj.avatar_url,
        size_variants: userOrImageObj.size_variants,
      }
      : userOrImageObj

    return getBestImageUrl(imageObj, getImageSizeName(uiSize, 'avatar'), 'avatar') || ''
  }

  /**
   * 获取封面图片URL
   * @param {Object} imageObj - 图片对象
   * @param {string} uiSize - UI 尺寸
   * @returns {string} 封面图片URL
   */
  const getCoverUrl = (imageObj, uiSize = 'md') => {
    return getBestImageUrl(imageObj, getImageSizeName(uiSize, 'cover'), 'cover') || ''
  }

  /**
   * 获取内容图片URL
   * @param {Object} imageObj - 图片对象
   * @param {string} uiSize - UI 尺寸
   * @returns {string} 内容图片URL
   */
  const getContentImageUrl = (imageObj, uiSize = 'md') => {
    return getBestImageUrl(imageObj, getImageSizeName(uiSize, 'content'), 'content') || ''
  }

  /**
   * 获取响应式 srcset
   * @param {Object} imageObj - 图片对象
   * @returns {string} srcset 字符串
   */
  const getSrcSet = imageObj => {
    if (!imageObj?.size_variants) return ''

    const sizes = Object.entries(imageObj.size_variants).map(([size, url]) => {
      const config = DEFAULT_SIZES[size] || DEFAULT_SIZES.medium
      const width = config.width
      return `${url} ${width}w`
    })

    return sizes.join(', ')
  }

  /**
   * 获取响应式 sizes 属性
   * @param {string} imageType - 图片类型
   * @returns {string} sizes 属性值
   */
  const getSizes = (imageType = 'general') => {
    switch (imageType) {
    case 'avatar':
      return '(max-width: 640px) 50px, (max-width: 1024px) 100px, 200px'
    case 'cover':
      return '(max-width: 640px) 600px, (max-width: 1024px) 1200px, 1600px'
    case 'content':
      return '(max-width: 640px) 300px, (max-width: 1024px) 900px, (max-width: 1280px) 1200px, 1600px'
    default:
      return '(max-width: 640px) 300px, (max-width: 1024px) 600px, 1200px'
    }
  }

  /**
   * 预加载关键图片
   * @param {Array<string>} urls - 图片URL 列表
   */
  const preloadImages = urls => {
    urls.forEach(url => {
      const img = new Image()
      img.src = url
    })
  }

  return {
    // 核心方法
    getBestImageUrl,
    getAvatarUrl,
    getCoverUrl,
    getContentImageUrl,
    getSrcSet,
    getSizes,
    getImageSizeName,

    // 工具方法
    preloadImages,

    // 响应式检测
    isMobile,
    isTablet,
    isDesktop,
    getCurrentBreakpoint,
  }
}

/**
 * 懒加载优化 Hook
 * 结合 Intersection Observer 和响应式图片
 */
export function useLazyResponsiveImage(imageObj, options = {}) {
  const {
    imageType = 'general',
    // eslint-disable-next-line no-unused-vars
    rootMargin = '100px',
    // eslint-disable-next-line no-unused-vars
    threshold = 0.01,
  } = options

  const { getBestImageUrl, getSrcSet, getSizes } = useResponsiveImage()
  const _currentBreakpoint = ref('') // eslint-disable-line no-unused-vars

  // 获取当前视口下的最佳图片
  const imageUrl = computed(() => {
    return getBestImageUrl(imageObj, null, imageType)
  })

  // 获取 srcset
  const srcsetValue = computed(() => {
    return getSrcSet(imageObj)
  })

  // 获取 sizes
  const sizesValue = computed(() => {
    return getSizes(imageType)
  })

  return {
    imageUrl,
    srcsetValue,
    sizesValue,
  }
}
