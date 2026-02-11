/**
 * 小程序版本更新管理
 * 自动检测并提示用户更新
 */

/**
 * 初始化自动更新
 * 在 app.js 的 onLaunch 中调用
 */
function initAutoUpdate() {
  // 检查是否支持更新管理器
  if (!wx.canIUse('getUpdateManager')) {
    console.log('当前微信版本过低，无法使用更新功能')
    return
  }

  const updateManager = wx.getUpdateManager()

  // 检查更新
  updateManager.onCheckForUpdate((res) => {
    console.log('检查更新结果:', res.hasUpdate)
    if (res.hasUpdate) {
      console.log('发现新版本，开始下载...')
    }
  })

  // 新版本下载成功
  updateManager.onUpdateReady(() => {
    wx.showModal({
      title: '更新提示',
      content: '新版本已经准备好，是否重启应用？',
      showCancel: true,
      confirmText: '立即更新',
      cancelText: '稍后',
      success: (res) => {
        if (res.confirm) {
          // 应用新版本并重启
          updateManager.applyUpdate()
        } else {
          // 用户选择稍后更新，下次启动时再提示
          console.log('用户选择稍后更新')
        }
      }
    })
  })

  // 新版本下载失败
  updateManager.onUpdateFailed(() => {
    wx.showModal({
      title: '更新失败',
      content: '新版本下载失败，请检查网络后重试',
      showCancel: false,
      confirmText: '确定'
    })
  })
}

/**
 * 手动检查更新
 * 可在设置页面提供"检查更新"按钮
 */
function checkUpdate() {
  if (!wx.canIUse('getUpdateManager')) {
    wx.showToast({
      title: '当前微信版本过低',
      icon: 'none'
    })
    return
  }

  wx.showLoading({
    title: '检查更新中...',
    mask: true
  })

  const updateManager = wx.getUpdateManager()

  updateManager.onCheckForUpdate((res) => {
    wx.hideLoading()
    
    if (res.hasUpdate) {
      wx.showToast({
        title: '发现新版本',
        icon: 'success'
      })
    } else {
      wx.showToast({
        title: '已是最新版本',
        icon: 'success'
      })
    }
  })
}

module.exports = {
  initAutoUpdate,
  checkUpdate
}
