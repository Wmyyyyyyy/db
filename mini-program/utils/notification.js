/**
 * 通知工具函数
 */

const { getUnreadCount } = require('../api/notification')
const { isSuccess, getData } = require('./response')

/**
 * 更新Tab栏未读通知徽标
 */
async function updateTabBarBadge() {
  try {
    const response = await getUnreadCount()
    
    if (isSuccess(response)) {
      const data = getData(response)
      const count = data.count || 0
      
      // 更新全局数据
      const app = getApp()
      if (app) {
        app.globalData.unreadNotificationCount = count
      }
      
      // 更新Tab栏徽标
      if (count > 0) {
        wx.setTabBarBadge({
          index: 2, // 通知Tab的索引
          text: count > 99 ? '99+' : count.toString()
        })
      } else {
        wx.removeTabBarBadge({
          index: 2
        })
      }
      
      return count
    }
  } catch (error) {
    console.error('更新未读通知数失败:', error)
    return 0
  }
}

/**
 * 清除Tab栏未读通知徽标
 */
function clearTabBarBadge() {
  wx.removeTabBarBadge({
    index: 2
  })
  
  const app = getApp()
  if (app) {
    app.globalData.unreadNotificationCount = 0
  }
}

/**
 * 显示通知徽标（手动设置数量）
 */
function showTabBarBadge(count) {
  if (count > 0) {
    wx.setTabBarBadge({
      index: 2,
      text: count > 99 ? '99+' : count.toString()
    })
  } else {
    clearTabBarBadge()
  }
}

module.exports = {
  updateTabBarBadge,
  clearTabBarBadge,
  showTabBarBadge
}
