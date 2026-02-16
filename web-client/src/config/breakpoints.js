/**
 * 响应式断点配置
 * 
 * 定义项目统一的响应式断点系统
 * 移动端：< 768px
 * 平板端：768px - 1024px  
 * 桌面端：>= 1024px
 */

export const BREAKPOINTS = {
  xs: 0,      // 超小屏（手机竖屏）
  sm: 640,    // 小屏（手机横屏）
  md: 768,    // 中屏（平板竖屏）
  lg: 1024,   // 大屏（平板横屏/小笔记本）
  xl: 1280,   // 超大屏（桌面）
  '2xl': 1536, // 超宽屏
}

// 设备类型检测辅助函数
export const DEVICE_TYPES = {
  MOBILE: '(max-width: 767.98px)',
  TABLET: '(min-width: 768px) and (max-width: 1023.98px)',
  DESKTOP: '(min-width: 1024px)',
}

// 响应式工具类名
export const RESPONSIVE_CLASSES = {
  CONTAINER: 'container-responsive',
  GRID_MOBILE: 'grid-cols-1',
  GRID_TABLET: 'grid-cols-2',
  GRID_DESKTOP: 'grid-cols-3',
}