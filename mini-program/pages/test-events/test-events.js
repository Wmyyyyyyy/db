// 事件测试页面
Page({
  data: {
    testTags: [
      { id: 'test1', name: '测试1' },
      { id: 'test2', name: '测试2' },
      { id: 'test3', name: '测试3' }
    ],
    activeTag: 'test1',
    eventLog: []
  },

  onLoad() {
    console.log('测试页面加载')
    this.addLog('页面加载完成')
  },

  onReady() {
    console.log('测试页面渲染完成')
    this.addLog('页面渲染完成')
  },

  addLog(message) {
    const timestamp = new Date().toLocaleTimeString()
    const newLog = `[${timestamp}] ${message}`
    console.log(newLog)
    
    this.setData({
      eventLog: [...this.data.eventLog, newLog].slice(-10) // 只保留最近10条
    })
  },

  handleTagChange(e) {
    this.addLog(`收到标签切换事件: ${JSON.stringify(e.detail)}`)
    
    if (e.detail && e.detail.tag) {
      this.setData({
        activeTag: e.detail.tag
      })
      this.addLog(`标签已切换到: ${e.detail.tag}`)
    }
  },

  testDirectEvent() {
    this.addLog('直接调用handleTagChange')
    this.handleTagChange({
      detail: { tag: 'test2' }
    })
  },

  clearLog() {
    this.setData({
      eventLog: []
    })
  }
})