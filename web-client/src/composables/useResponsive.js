import { ref, onMounted, onUnmounted } from 'vue'
import { BREAKPOINTS } from '@/config/breakpoints'

/**
 * 响应式断点 Composable
 * 提供响应式断点检测和屏幕尺寸信息
 */
export function useResponsive() {
  // 断点定义（与统一配置保持一致）
  const breakpoints = BREAKPOINTS
  const hasWindow = typeof window !== 'undefined'

  // 当前屏幕宽度
  const windowWidth = ref(hasWindow ? window.innerWidth : breakpoints.lg)

  // 当前屏幕高度
  const windowHeight = ref(hasWindow ? window.innerHeight : 0)

  // 是否为移动设备
  const isMobile = ref(windowWidth.value < breakpoints.md)

  // 是否为平板设备
  const isTablet = ref(windowWidth.value >= breakpoints.md && windowWidth.value < breakpoints.lg)

  // 是否为桌面设备
  const isDesktop = ref(windowWidth.value >= breakpoints.lg)

  // 是否为小屏幕（< 640px）
  const isSmallScreen = ref(windowWidth.value < breakpoints.sm)

  // 是否为超大屏幕（>= 1536px）
  const isExtraLargeScreen = ref(windowWidth.value >= breakpoints['2xl'])

  // 是否为触摸设备
  const isTouchDevice = ref(
    hasWindow &&
      ('ontouchstart' in window ||
        (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0))
  )

  // 更新屏幕信息
  const updateScreenInfo = () => {
    if (!hasWindow) return

    windowWidth.value = window.innerWidth
    windowHeight.value = window.innerHeight

    isMobile.value = windowWidth.value < breakpoints.md
    isTablet.value = windowWidth.value >= breakpoints.md && windowWidth.value < breakpoints.lg
    isDesktop.value = windowWidth.value >= breakpoints.lg
    isSmallScreen.value = windowWidth.value < breakpoints.sm
    isExtraLargeScreen.value = windowWidth.value >= breakpoints['2xl']
  }

  // 防抖处理
  let resizeTimer = null
  const handleResize = () => {
    if (resizeTimer) {
      clearTimeout(resizeTimer)
    }
    resizeTimer = setTimeout(() => {
      updateScreenInfo()
    }, 150)
  }

  // 生命周期钩子
  onMounted(() => {
    if (!hasWindow) return
    window.addEventListener('resize', handleResize)
    updateScreenInfo()
  })

  onUnmounted(() => {
    if (hasWindow) {
      window.removeEventListener('resize', handleResize)
    }
    if (resizeTimer) {
      clearTimeout(resizeTimer)
    }
  })

  // 检查是否大于等于指定断点
  const isGreaterOrEqual = breakpoint => {
    return windowWidth.value >= breakpoints[breakpoint]
  }

  // 检查是否小于指定断点
  const isLessThan = breakpoint => {
    return windowWidth.value < breakpoints[breakpoint]
  }

  // 获取当前断点名称
  const getCurrentBreakpoint = () => {
    if (windowWidth.value < breakpoints.sm) return 'xs'
    if (windowWidth.value < breakpoints.md) return 'sm'
    if (windowWidth.value < breakpoints.lg) return 'md'
    if (windowWidth.value < breakpoints.xl) return 'lg'
    if (windowWidth.value < breakpoints['2xl']) return 'xl'
    return '2xl'
  }

  return {
    // 屏幕尺寸
    windowWidth,
    windowHeight,

    // 设备类型
    isMobile,
    isTablet,
    isDesktop,
    isSmallScreen,
    isExtraLargeScreen,
    isTouchDevice,

    // 工具方法
    isGreaterOrEqual,
    isLessThan,
    getCurrentBreakpoint,

    // 断点常量
    breakpoints,
  }
}

/**
 * 移动端菜单 Composable
 * 管理移动端菜单的显示状态
 */
export function useMobileMenu() {
  const isMenuOpen = ref(false)
  const hasDocument = typeof document !== 'undefined'

  const openMenu = () => {
    isMenuOpen.value = true
    // 防止背景滚动
    if (hasDocument && document.body) {
      document.body.style.overflow = 'hidden'
    }
  }

  const closeMenu = () => {
    isMenuOpen.value = false
    // 恢复背景滚动
    if (hasDocument && document.body) {
      document.body.style.overflow = ''
    }
  }

  const toggleMenu = () => {
    if (isMenuOpen.value) {
      closeMenu()
    } else {
      openMenu()
    }
  }

  // 组件卸载时清理
  onUnmounted(() => {
    if (hasDocument && document.body) {
      document.body.style.overflow = ''
    }
  })

  return {
    isMenuOpen,
    openMenu,
    closeMenu,
    toggleMenu,
  }
}
