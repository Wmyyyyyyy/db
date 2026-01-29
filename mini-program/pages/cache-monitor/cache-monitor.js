/**
 * 缓存监控页面
 * 用于查看和管理缓存状态
 */

const { getStats, clear, cleanupExpired, invalidateByStrategy } = require('../../utils/cache-manager')

Page({
  data: {
    stats: null,
    loading: true,
    refreshing: false
  },

  onLoad() {
    this.loadStats()
  },

  /**
   * 加载缓存统计信息
   */
  loadStats() {
    this.setData({ loading: true })
    
    try {
      const stats = getStats()
      this.setData({
        stats: stats,
        loading: false
      })
      
      console.log('[CacheMonitor] 缓存统计:', stats)
    } catch (error) {
      console.error('[CacheMonitor] 加载统计失败:', error)
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
      this.setData({ loading: false })
    }
  },

  /**
   * 刷新统计信息
   */
  onRefresh() {
    this.setData({ refreshing: true })
    this.loadStats()
    setTimeout(() => {
      this.setData({ refreshing: false })
    }, 500)
  },

  /**
   * 清理过期缓存
   */
  onCleanupExpired() {
    wx.showModal({
      title: '确认清理',
      content: '确定要清理所有过期缓存吗？',
      success: (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '清理中...' })
          
          try {
            const count = cleanupExpired()
            wx.hideLoading()
            wx.showToast({
              title: `已清理 ${count} 项`,
              icon: 'success'
            })
            this.loadStats()
          } catch (error) {
            wx.hideLoading()
            wx.showToast({
              title: '清理失败',
              icon: 'none'
            })
          }
        }
      }
    })
  },

  /**
   * 清空所有缓存
   */
  onClearAll() {
    wx.showModal({
      title: '确认清空',
      content: '确定要清空所有缓存吗？此操作不可恢复！',
      confirmColor: '#ff0000',
      success: (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '清空中...' })
          
          try {
            clear()
            wx.hideLoading()
            wx.showToast({
              title: '已清空所有缓存',
              icon: 'success'
            })
            this.loadStats()
          } catch (error) {
            wx.hideLoading()
            wx.showToast({
              title: '清空失败',
              icon: 'none'
            })
          }
        }
      }
    })
  },

  /**
   * 按策略清理缓存
   */
  onInvalidateStrategy(e) {
    const strategy = e.currentTarget.dataset.strategy
    
    wx.showModal({
      title: '确认清理',
      content: `确定要清理所有 ${strategy} 策略的缓存吗？`,
      success: (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '清理中...' })
          
          try {
            const count = invalidateByStrategy(strategy)
            wx.hideLoading()
            wx.showToast({
              title: `已清理 ${count} 项`,
              icon: 'success'
            })
            this.loadStats()
          } catch (error) {
            wx.hideLoading()
            wx.showToast({
              title: '清理失败',
              icon: 'none'
            })
          }
        }
      }
    })
  },

  /**
   * 查看缓存项详情
   */
  onViewItem(e) {
    const item = e.currentTarget.dataset.item
    
    wx.showModal({
      title: '缓存项详情',
      content: `键: ${item.key}\n大小: ${item.size}\n优先级: ${item.priority}\n策略: ${item.strategy}\n访问次数: ${item.accessCount}\n存活时间: ${item.age}`,
      showCancel: false
    })
  }
})
