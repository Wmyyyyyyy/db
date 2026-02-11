Page({
  onLoad() {
    wx.showToast({
      title: '测试环境',
      icon: 'none',
      duration: 2000
    })
  },

  navigateToTestEvents() {
    wx.navigateTo({ url: '/tests/pages/test-events/test-events' })
  },
  
  navigateToTestDebug() {
    wx.navigateTo({ url: '/tests/pages/test-debug/test-debug' })
  },
  
  navigateToTestSearch() {
    wx.navigateTo({ url: '/tests/pages/test-search/test-search' })
  },
  
  navigateToTestImage() {
    wx.navigateTo({ url: '/tests/pages/test-image/test-image' })
  }
})