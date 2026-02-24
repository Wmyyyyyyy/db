/**
 * 图片懒加载 Composable
 *
 * 使用 Intersection Observer API 实现图片懒加载
 */

import { onMounted, onUnmounted, ref } from 'vue'

/**
 * 使用图片懒加载
 *
 * @param {Object} options - 配置选项
 * @param {string} options.rootMargin - 根边距（默认：'50px'）
 * @param {number} options.threshold - 阈值（默认：0.01）
 * @returns {Object} - 返回懒加载相关的方法和状态
 */
export function useLazyLoad(options = {}) {
  const { rootMargin = '50px', threshold = 0.01 } = options

  const observer = ref(null)
  const loadedImages = ref(new Set())
  const hasWindow = typeof window !== 'undefined'
  const hasDocument = typeof document !== 'undefined'
  const supportsObserver = hasWindow && 'IntersectionObserver' in window

  const loadImageImmediately = img => {
    if (!img) return
    const src = img.dataset?.src
    if (!src) return
    img.src = src
    loadedImages.value.add(src)
    img.removeAttribute('data-src')
    img.classList.add('lazy-loaded')
  }

  /**
   * 初始化 Intersection Observer
   */
  const initObserver = () => {
    if (!supportsObserver) return

    observer.value = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const img = entry.target
            const src = img.dataset.src

            if (src && !loadedImages.value.has(src)) {
              // 加载图片
              img.src = src
              loadedImages.value.add(src)

              // 移除 data-src 属性
              img.removeAttribute('data-src')

              // 停止观察该元素
              observer.value.unobserve(img)

              // 添加加载完成的类
              img.classList.add('lazy-loaded')
            }
          }
        })
      },
      {
        rootMargin,
        threshold,
      },
    )
  }

  /**
   * 观察图片元素
   *
   * @param {HTMLElement} element - 要观察的图片元素
   */
  const observe = element => {
    if (!element) return
    if (observer.value) {
      observer.value.observe(element)
      return
    }
    loadImageImmediately(element)
  }

  /**
   * 取消观察图片元素
   *
   * @param {HTMLElement} element - 要取消观察的图片元素
   */
  const unobserve = element => {
    if (observer.value && element) {
      observer.value.unobserve(element)
    }
  }

  /**
   * 批量观察图片元素
   *
   * @param {string} selector - CSS 选择器（默认：'img[data-src]'）
   */
  const observeAll = (selector = 'img[data-src]') => {
    if (!hasDocument) return
    const images = document.querySelectorAll(selector)
    if (observer.value) {
      images.forEach(img => {
        observer.value.observe(img)
      })
      return
    }
    images.forEach(img => loadImageImmediately(img))
  }

  /**
   * 断开所有观察
   */
  const disconnect = () => {
    if (observer.value) {
      observer.value.disconnect()
    }
  }

  // 组件挂载时初始化
  onMounted(() => {
    initObserver()
  })

  // 组件卸载时清理
  onUnmounted(() => {
    disconnect()
  })

  return {
    observe,
    unobserve,
    observeAll,
    disconnect,
    loadedImages,
  }
}

/**
 * 懒加载指令
 *
 * 使用方式：
 * <img v-lazy="imageUrl" alt="..." />
 */
export const lazyLoadDirective = {
  mounted(el, binding) {
    // 设置占位图
    el.src =
      'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"%3E%3Crect fill="%23f1f5f9" width="400" height="300"/%3E%3C/svg%3E'

    // 保存真实图片地址
    el.dataset.src = binding.value

    // 添加懒加载类
    el.classList.add('lazy-image')

    const loadImage = () => {
      const src = el.dataset.src
      if (!src) return

      // 创建新图片对象预加载
      const tempImg = new Image()
      tempImg.onload = () => {
        el.src = src
        el.classList.add('lazy-loaded')
        el.removeAttribute('data-src')
      }
      tempImg.onerror = () => {
        // 加载失败，显示错误图片
        el.src =
          'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"%3E%3Crect fill="%23fee2e2" width="400" height="300"/%3E%3Ctext x="50%25" y="50%25" text-anchor="middle" fill="%23ef4444" font-size="16"%3E加载失败%3C/text%3E%3C/svg%3E'
        el.classList.add('lazy-error')
      }
      tempImg.src = src
    }

    const canObserve = typeof window !== 'undefined' && 'IntersectionObserver' in window
    if (!canObserve) {
      loadImage()
      return
    }

    // 创建 Intersection Observer
    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            loadImage()
            observer.unobserve(entry.target)
          }
        })
      },
      {
        rootMargin: '50px',
        threshold: 0.01,
      },
    )

    observer.observe(el)

    // 保存 observer 到元素上，以便后续清理
    el._lazyLoadObserver = observer
  },

  unmounted(el) {
    // 清理 observer
    if (el._lazyLoadObserver) {
      el._lazyLoadObserver.disconnect()
      delete el._lazyLoadObserver
    }
  },
}

/**
 * 背景图片懒加载指令
 *
 * 使用方式：
 * <div v-lazy-bg="imageUrl"></div>
 */
export const lazyBgDirective = {
  mounted(el, binding) {
    // 保存真实图片地址
    el.dataset.bgSrc = binding.value

    // 添加懒加载类
    el.classList.add('lazy-bg')

    const loadBg = () => {
      const src = el.dataset.bgSrc
      if (!src) return

      // 预加载图片
      const tempImg = new Image()
      tempImg.onload = () => {
        el.style.backgroundImage = `url(${src})`
        el.classList.add('lazy-bg-loaded')
        el.removeAttribute('data-bg-src')
      }
      tempImg.src = src
    }

    const canObserve = typeof window !== 'undefined' && 'IntersectionObserver' in window
    if (!canObserve) {
      loadBg()
      return
    }

    // 创建 Intersection Observer
    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            loadBg()
            observer.unobserve(entry.target)
          }
        })
      },
      {
        rootMargin: '50px',
        threshold: 0.01,
      },
    )

    observer.observe(el)

    // 保存 observer 到元素上，以便后续清理
    el._lazyBgObserver = observer
  },

  unmounted(el) {
    // 清理 observer
    if (el._lazyBgObserver) {
      el._lazyBgObserver.disconnect()
      delete el._lazyBgObserver
    }
  },
}
