import { ref, onMounted, onUnmounted } from 'vue'

/**
 * 滚动导航 Composable
 * 用于页面内的锚点导航和滚动高亮
 * 
 * @param {Array} navItems - 导航项数组，每项包含 { id, label, icon }
 * @param {Object} options - 配置选项
 * @param {number} options.offset - 滚动偏移量（默认 80）
 * @returns {Object} { activeSection, scrollToSection }
 */
export function useScrollNavigation(navItems, options = {}) {
  const { offset = 80 } = options
  const hasWindow = typeof window !== 'undefined'
  const hasDocument = typeof document !== 'undefined'
  
  const activeSection = ref(navItems[0]?.id || '')

  /**
   * 滚动到指定区域
   * @param {string} id - 区域ID
   */
  const scrollToSection = (id) => {
    if (!hasWindow || !hasDocument) return

    const element = document.getElementById(id)
    if (element) {
      const bodyRect = document.body.getBoundingClientRect().top
      const elementRect = element.getBoundingClientRect().top
      const elementPosition = elementRect - bodyRect
      const offsetPosition = elementPosition - offset

      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth',
      })
      activeSection.value = id
    }
  }

  /**
   * 处理滚动事件，自动更新当前活动区域
   */
  const handleScroll = () => {
    if (!hasWindow || !hasDocument) return

    const scrollPosition = window.scrollY + offset + 20

    for (let i = navItems.length - 1; i >= 0; i--) {
      const section = document.getElementById(navItems[i].id)
      if (section && scrollPosition >= section.offsetTop) {
        activeSection.value = navItems[i].id
        break
      }
    }
  }

  onMounted(() => {
    if (!hasWindow) return
    window.addEventListener('scroll', handleScroll)
  })

  onUnmounted(() => {
    if (!hasWindow) return
    window.removeEventListener('scroll', handleScroll)
  })

  return {
    activeSection,
    scrollToSection,
  }
}

export default useScrollNavigation
