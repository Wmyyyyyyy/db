/**
 * 虚拟列表自动化测试工具
 * 用于测试虚拟列表的功能和性能
 */

class VirtualListTester {
  constructor(page) {
    this.page = page
    this.testResults = []
    this.performanceData = {
      fps: [],
      memory: [],
      renderTime: [],
      scrollTime: []
    }
  }

  /**
   * 运行所有测试
   */
  async runAllTests() {
    console.log('=== 开始虚拟列表自动化测试 ===')
    
    wx.showLoading({ title: '测试中...', mask: true })
    
    try {
      // 1. 功能测试
      await this.testFunctionality()
      
      // 2. 性能测试
      await this.testPerformance()
      
      // 3. 对比测试
      await this.testComparison()
      
      // 4. 生成报告
      this.generateReport()
      
      wx.hideLoading()
      
      // 显示结果
      this.showResults()
    } catch (error) {
      wx.hideLoading()
      console.error('测试失败:', error)
      wx.showModal({
        title: '测试失败',
        content: error.message,
        showCancel: false
      })
    }
  }

  /**
   * 功能测试
   */
  async testFunctionality() {
    console.log('--- 开始功能测试 ---')
    
    const tests = [
      { name: '虚拟列表渲染测试', fn: () => this.testVirtualListRender() },
      { name: '博客卡片显示测试', fn: () => this.testBlogCardDisplay() },
      { name: '问答卡片显示测试', fn: () => this.testQuestionCardDisplay() },
      { name: '专栏卡片显示测试', fn: () => this.testColumnCardDisplay() },
      { name: '动态卡片显示测试', fn: () => this.testDynamicCardDisplay() },
      { name: '滚动加载测试', fn: () => this.testScrollLoading() },
      { name: '标签切换测试', fn: () => this.testTagSwitch() }
    ]
    
    for (const test of tests) {
      try {
        await test.fn()
        this.addResult(test.name, 'PASS', '测试通过')
      } catch (error) {
        this.addResult(test.name, 'FAIL', error.message)
      }
    }
  }

  /**
   * 测试虚拟列表渲染
   */
  async testVirtualListRender() {
    return new Promise((resolve, reject) => {
      // 检查虚拟列表是否启用
      if (!this.page.data.useVirtualList) {
        reject(new Error('虚拟列表未启用'))
        return
      }
      
      // 检查是否有数据
      if (this.page.data.items.length === 0) {
        reject(new Error('没有数据'))
        return
      }
      
      // 检查虚拟列表组件是否存在
      const query = wx.createSelectorQuery().in(this.page)
      query.select('.virtual-list-wrapper').boundingClientRect()
      query.exec((res) => {
        if (res[0]) {
          resolve()
        } else {
          reject(new Error('虚拟列表组件未找到'))
        }
      })
    })
  }

  /**
   * 测试博客卡片显示
   */
  async testBlogCardDisplay() {
    return this.testCardDisplay('blog', 'blog-card')
  }

  /**
   * 测试问答卡片显示
   */
  async testQuestionCardDisplay() {
    return this.testCardDisplay('question', 'question-card')
  }

  /**
   * 测试专栏卡片显示
   */
  async testColumnCardDisplay() {
    return this.testCardDisplay('column', 'column-card')
  }

  /**
   * 测试动态卡片显示
   */
  async testDynamicCardDisplay() {
    return this.testCardDisplay('dynamic', 'dynamic-card')
  }

  /**
   * 测试卡片显示（通用方法）
   */
  async testCardDisplay(contentType, cardClass) {
    return new Promise(async (resolve, reject) => {
      // 切换到对应标签
      await this.switchTag(contentType)
      
      // 等待渲染
      await this.wait(500)
      
      // 检查卡片是否存在
      const query = wx.createSelectorQuery().in(this.page)
      query.selectAll(`.${cardClass}`).boundingClientRect()
      query.exec((res) => {
        if (res[0] && res[0].length > 0) {
          resolve()
        } else {
          reject(new Error(`${cardClass} 未找到`))
        }
      })
    })
  }

  /**
   * 测试滚动加载
   */
  async testScrollLoading() {
    return new Promise(async (resolve, reject) => {
      const initialCount = this.page.data.items.length
      
      // 模拟滚动到底部
      this.page.onReachBottom()
      
      // 等待加载
      await this.wait(2000)
      
      const newCount = this.page.data.items.length
      
      if (newCount > initialCount) {
        resolve()
      } else {
        reject(new Error('滚动加载失败'))
      }
    })
  }

  /**
   * 测试标签切换
   */
  async testTagSwitch() {
    return new Promise(async (resolve, reject) => {
      const tags = ['recommend', 'blog', 'question', 'column', 'dynamic']
      
      for (const tag of tags) {
        await this.switchTag(tag)
        await this.wait(500)
        
        if (this.page.data.activeTag !== tag) {
          reject(new Error(`切换到 ${tag} 失败`))
          return
        }
      }
      
      resolve()
    })
  }

  /**
   * 性能测试
   */
  async testPerformance() {
    console.log('--- 开始性能测试 ---')
    
    // 1. 首屏渲染时间
    await this.testFirstScreenRender()
    
    // 2. 滚动帧率
    await this.testScrollFPS()
    
    // 3. 内存占用
    await this.testMemoryUsage()
    
    // 4. 长列表性能
    await this.testLongListPerformance()
  }

  /**
   * 测试首屏渲染时间
   */
  async testFirstScreenRender() {
    return new Promise(async (resolve) => {
      // 清空数据
      this.page.setData({ items: [] })
      await this.wait(100)
      
      // 记录开始时间
      const startTime = Date.now()
      
      // 加载数据
      await this.page.loadContent()
      
      // 记录结束时间
      const endTime = Date.now()
      const renderTime = endTime - startTime
      
      this.performanceData.renderTime.push(renderTime)
      
      const result = renderTime < 1000 ? 'PASS' : 'WARN'
      this.addResult('首屏渲染时间', result, `${renderTime}ms (目标: <1000ms)`)
      
      resolve()
    })
  }

  /**
   * 测试滚动帧率
   */
  async testScrollFPS() {
    return new Promise((resolve) => {
      let frameCount = 0
      let lastTime = Date.now()
      const duration = 3000 // 测试3秒
      
      const measureFPS = () => {
        frameCount++
        const currentTime = Date.now()
        
        if (currentTime - lastTime >= 1000) {
          const fps = frameCount
          this.performanceData.fps.push(fps)
          frameCount = 0
          lastTime = currentTime
        }
        
        if (currentTime - startTime < duration) {
          requestAnimationFrame(measureFPS)
        } else {
          const avgFPS = this.performanceData.fps.reduce((a, b) => a + b, 0) / this.performanceData.fps.length
          const result = avgFPS >= 55 ? 'PASS' : 'WARN'
          this.addResult('滚动帧率', result, `${avgFPS.toFixed(1)} fps (目标: ≥55fps)`)
          resolve()
        }
      }
      
      const startTime = Date.now()
      
      // 模拟滚动
      this.simulateScroll()
      
      requestAnimationFrame(measureFPS)
    })
  }

  /**
   * 测试内存占用
   */
  async testMemoryUsage() {
    return new Promise((resolve) => {
      // 微信小程序没有直接的内存API，使用性能监控
      const performance = wx.getPerformance()
      
      if (performance && performance.getEntries) {
        const entries = performance.getEntries()
        const memoryInfo = entries.find(e => e.entryType === 'memory')
        
        if (memoryInfo) {
          const memory = memoryInfo.jsHeapSizeLimit / 1024 / 1024
          this.performanceData.memory.push(memory)
          
          const result = memory < 100 ? 'PASS' : 'WARN'
          this.addResult('内存占用', result, `${memory.toFixed(2)} MB (目标: <100MB)`)
        } else {
          this.addResult('内存占用', 'SKIP', '无法获取内存信息')
        }
      } else {
        this.addResult('内存占用', 'SKIP', '性能API不可用')
      }
      
      resolve()
    })
  }

  /**
   * 测试长列表性能
   */
  async testLongListPerformance() {
    return new Promise(async (resolve) => {
      // 生成大量测试数据
      const testData = this.generateTestData(1000)
      
      const startTime = Date.now()
      
      // 设置数据
      this.page.setData({ items: testData })
      
      await this.wait(1000)
      
      const endTime = Date.now()
      const renderTime = endTime - startTime
      
      const result = renderTime < 2000 ? 'PASS' : 'WARN'
      this.addResult('长列表渲染 (1000项)', result, `${renderTime}ms (目标: <2000ms)`)
      
      resolve()
    })
  }

  /**
   * 对比测试（虚拟列表 vs 普通列表）
   */
  async testComparison() {
    console.log('--- 开始对比测试 ---')
    
    // 1. 测试虚拟列表
    this.page.setData({ useVirtualList: true })
    await this.wait(500)
    const virtualListTime = await this.measureRenderTime()
    
    // 2. 测试普通列表
    this.page.setData({ useVirtualList: false })
    await this.wait(500)
    const normalListTime = await this.measureRenderTime()
    
    // 3. 对比结果
    const improvement = ((normalListTime - virtualListTime) / normalListTime * 100).toFixed(1)
    this.addResult('性能对比', 'INFO', `虚拟列表比普通列表快 ${improvement}%`)
    
    // 恢复虚拟列表
    this.page.setData({ useVirtualList: true })
  }

  /**
   * 测量渲染时间
   */
  async measureRenderTime() {
    return new Promise(async (resolve) => {
      const startTime = Date.now()
      
      // 触发重新渲染
      this.page.setData({ items: [] })
      await this.wait(100)
      await this.page.loadContent()
      await this.wait(500)
      
      const endTime = Date.now()
      resolve(endTime - startTime)
    })
  }

  /**
   * 生成测试数据
   */
  generateTestData(count) {
    const data = []
    const types = ['blog', 'question', 'column', 'dynamic']
    
    for (let i = 0; i < count; i++) {
      const type = types[i % types.length]
      data.push({
        id: i + 1,
        content_type: type,
        uniqueKey: `${type}_${i + 1}_${Date.now()}`,
        title: `测试${type} ${i + 1}`,
        summary: `这是测试数据 ${i + 1}`,
        author: {
          id: 1,
          username: 'testuser',
          display_name: '测试用户'
        },
        created_at: '刚刚',
        view_count: Math.floor(Math.random() * 1000),
        like_count: Math.floor(Math.random() * 100)
      })
    }
    
    return data
  }

  /**
   * 切换标签
   */
  async switchTag(tag) {
    return new Promise((resolve) => {
      this.page.handleTagChange({
        detail: { tag }
      })
      
      setTimeout(resolve, 500)
    })
  }

  /**
   * 模拟滚动
   */
  simulateScroll() {
    let scrollTop = 0
    const maxScroll = 5000
    const step = 100
    
    const scroll = () => {
      scrollTop += step
      
      if (scrollTop < maxScroll) {
        // 触发滚动事件
        this.page.onPageScroll({ scrollTop })
        setTimeout(scroll, 16) // 60fps
      }
    }
    
    scroll()
  }

  /**
   * 等待
   */
  wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms))
  }

  /**
   * 添加测试结果
   */
  addResult(name, status, message) {
    this.testResults.push({
      name,
      status,
      message,
      timestamp: new Date().toLocaleTimeString()
    })
    
    console.log(`[${status}] ${name}: ${message}`)
  }

  /**
   * 生成报告
   */
  generateReport() {
    const passCount = this.testResults.filter(r => r.status === 'PASS').length
    const failCount = this.testResults.filter(r => r.status === 'FAIL').length
    const warnCount = this.testResults.filter(r => r.status === 'WARN').length
    const skipCount = this.testResults.filter(r => r.status === 'SKIP').length
    const totalCount = this.testResults.length
    
    const report = {
      summary: {
        total: totalCount,
        pass: passCount,
        fail: failCount,
        warn: warnCount,
        skip: skipCount,
        passRate: ((passCount / totalCount) * 100).toFixed(1) + '%'
      },
      performance: {
        avgRenderTime: this.avg(this.performanceData.renderTime),
        avgFPS: this.avg(this.performanceData.fps),
        avgMemory: this.avg(this.performanceData.memory)
      },
      details: this.testResults
    }
    
    console.log('=== 测试报告 ===')
    console.log(JSON.stringify(report, null, 2))
    
    return report
  }

  /**
   * 显示测试结果
   */
  showResults() {
    const passCount = this.testResults.filter(r => r.status === 'PASS').length
    const failCount = this.testResults.filter(r => r.status === 'FAIL').length
    const totalCount = this.testResults.length
    
    let content = `总计: ${totalCount} 项\n`
    content += `通过: ${passCount} 项\n`
    content += `失败: ${failCount} 项\n\n`
    
    // 显示失败的测试
    const failures = this.testResults.filter(r => r.status === 'FAIL')
    if (failures.length > 0) {
      content += '失败项:\n'
      failures.forEach(f => {
        content += `- ${f.name}: ${f.message}\n`
      })
    }
    
    wx.showModal({
      title: '测试完成',
      content,
      showCancel: false,
      confirmText: '查看详情',
      success: (res) => {
        if (res.confirm) {
          this.showDetailedResults()
        }
      }
    })
  }

  /**
   * 显示详细结果
   */
  showDetailedResults() {
    const report = this.generateReport()
    
    let content = '=== 测试摘要 ===\n'
    content += `总计: ${report.summary.total}\n`
    content += `通过: ${report.summary.pass}\n`
    content += `失败: ${report.summary.fail}\n`
    content += `警告: ${report.summary.warn}\n`
    content += `跳过: ${report.summary.skip}\n`
    content += `通过率: ${report.summary.passRate}\n\n`
    
    content += '=== 性能数据 ===\n'
    content += `平均渲染时间: ${report.performance.avgRenderTime.toFixed(0)}ms\n`
    content += `平均帧率: ${report.performance.avgFPS.toFixed(1)}fps\n`
    content += `平均内存: ${report.performance.avgMemory.toFixed(2)}MB\n\n`
    
    content += '详细结果已输出到控制台'
    
    wx.showModal({
      title: '详细测试报告',
      content,
      showCancel: false
    })
  }

  /**
   * 计算平均值
   */
  avg(arr) {
    if (arr.length === 0) return 0
    return arr.reduce((a, b) => a + b, 0) / arr.length
  }
}

/**
 * 创建测试器
 */
function createVirtualListTester(page) {
  return new VirtualListTester(page)
}

module.exports = {
  createVirtualListTester
}
