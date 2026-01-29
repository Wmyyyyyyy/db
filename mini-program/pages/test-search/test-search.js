// pages/test-search/test-search.js
const { request } = require('../../utils/request')

Page({
  data: {
    testResults: [],
    testing: false,
    currentTest: '',
    passedCount: 0,
    failedCount: 0,
    totalCount: 0
  },

  onLoad() {
    console.log('搜索测试页面加载')
  },

  /**
   * 运行所有测试
   */
  async runAllTests() {
    this.setData({
      testing: true,
      testResults: [],
      passedCount: 0,
      failedCount: 0,
      totalCount: 0
    })

    const tests = [
      { name: '全局搜索', fn: this.testGlobalSearch },
      { name: '单类型搜索', fn: this.testTypeSearch },
      { name: '排序功能', fn: this.testSortSearch },
      { name: '搜索建议', fn: this.testSearchSuggestions },
      { name: '热门搜索词', fn: this.testHotKeywords },
      { name: '空关键词验证', fn: this.testEmptyKeyword },
      { name: '短关键词验证', fn: this.testShortKeyword }
    ]

    for (const test of tests) {
      this.setData({ currentTest: test.name })
      
      try {
        await test.fn.call(this)
        this.addTestResult(test.name, true, '测试通过')
      } catch (error) {
        this.addTestResult(test.name, false, error.message || '测试失败')
      }
    }

    this.setData({
      testing: false,
      currentTest: ''
    })

    wx.showToast({
      title: `测试完成: ${this.data.passedCount}/${this.data.totalCount}`,
      icon: 'success'
    })
  },

  /**
   * 添加测试结果
   */
  addTestResult(name, passed, message) {
    const results = this.data.testResults
    results.push({
      name,
      passed,
      message,
      time: new Date().toLocaleTimeString()
    })

    this.setData({
      testResults: results,
      passedCount: passed ? this.data.passedCount + 1 : this.data.passedCount,
      failedCount: passed ? this.data.failedCount : this.data.failedCount + 1,
      totalCount: this.data.totalCount + 1
    })
  },

  /**
   * 测试1: 全局搜索
   */
  async testGlobalSearch() {
    const response = await request({
      url: '/search/',
      method: 'GET',
      data: { q: 'Python' }
    })

    if (response.code !== 200) {
      throw new Error(`响应码错误: ${response.code}`)
    }

    if (!response.data) {
      throw new Error('响应数据为空')
    }

    if (!response.data.total) {
      throw new Error('缺少total字段')
    }

    return true
  },

  /**
   * 测试2: 单类型搜索
   */
  async testTypeSearch() {
    const response = await request({
      url: '/search/',
      method: 'GET',
      data: {
        q: 'Python',
        type: 'blog',
        page: 1,
        page_size: 10
      }
    })

    if (response.code !== 200) {
      throw new Error(`响应码错误: ${response.code}`)
    }

    if (!response.data || !response.data.items) {
      throw new Error('缺少items字段')
    }

    if (typeof response.data.total !== 'number') {
      throw new Error('total字段类型错误')
    }

    return true
  },

  /**
   * 测试3: 排序功能
   */
  async testSortSearch() {
    const response = await request({
      url: '/search/',
      method: 'GET',
      data: {
        q: 'Python',
        type: 'blog',
        sort: 'views'
      }
    })

    if (response.code !== 200) {
      throw new Error(`响应码错误: ${response.code}`)
    }

    return true
  },

  /**
   * 测试4: 搜索建议
   */
  async testSearchSuggestions() {
    const response = await request({
      url: '/search/suggestions/',
      method: 'GET',
      data: { q: 'Py' }
    })

    if (response.code !== 200) {
      throw new Error(`响应码错误: ${response.code}`)
    }

    if (!response.data || !Array.isArray(response.data.suggestions)) {
      throw new Error('suggestions字段格式错误')
    }

    return true
  },

  /**
   * 测试5: 热门搜索词
   */
  async testHotKeywords() {
    const response = await request({
      url: '/search/hot-keywords/',
      method: 'GET'
    })

    if (response.code !== 200) {
      throw new Error(`响应码错误: ${response.code}`)
    }

    if (!response.data || !Array.isArray(response.data.items)) {
      throw new Error('items字段格式错误')
    }

    return true
  },

  /**
   * 测试6: 空关键词验证
   */
  async testEmptyKeyword() {
    const response = await request({
      url: '/search/',
      method: 'GET',
      data: { q: '' }
    })

    if (response.code !== 400) {
      throw new Error(`应该返回400错误，实际返回: ${response.code}`)
    }

    return true
  },

  /**
   * 测试7: 短关键词验证
   */
  async testShortKeyword() {
    const response = await request({
      url: '/search/',
      method: 'GET',
      data: { q: 'P' }
    })

    if (response.code !== 400) {
      throw new Error(`应该返回400错误，实际返回: ${response.code}`)
    }

    return true
  },

  /**
   * 清除测试结果
   */
  clearResults() {
    this.setData({
      testResults: [],
      passedCount: 0,
      failedCount: 0,
      totalCount: 0
    })
  },

  /**
   * 跳转到搜索页面
   */
  goToSearch() {
    wx.navigateTo({
      url: '/pages/search/search'
    })
  }
})
