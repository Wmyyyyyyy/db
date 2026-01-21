// pages/test-debug/test-debug.js
const { getBlogDetail } = require('../../api/blog')
const { isSuccess, getData, getErrorMessage } = require('../../utils/response')

Page({
  data: {
    testResults: []
  },

  onLoad() {
    console.log('=== 测试页面加载 ===')
    this.runTests()
  },

  async runTests() {
    console.log('=== 开始运行测试 ===')
    
    // 测试1: 检查app初始化
    this.addTestResult('检查App初始化', this.testAppInit())
    
    // 测试2: 检查网络配置
    this.addTestResult('检查网络配置', this.testNetworkConfig())
    
    // 测试3: 测试简单API调用
    await this.testApiCall()
    
    // 测试4: 测试页面跳转
    this.testNavigation()
  },

  testAppInit() {
    const app = getApp()
    if (!app) {
      return { success: false, message: 'App实例不存在' }
    }
    
    if (!app.globalData) {
      return { success: false, message: 'globalData不存在' }
    }
    
    if (!app.globalData.isInitialized) {
      return { success: false, message: 'App未初始化' }
    }
    
    return { 
      success: true, 
      message: 'App初始化正常',
      data: {
        apiBaseUrl: app.globalData.apiBaseUrl,
        token: app.globalData.token ? '已设置' : '未设置'
      }
    }
  },

  testNetworkConfig() {
    const app = getApp()
    const config = require('../../config/index')
    
    return {
      success: true,
      message: '网络配置检查',
      data: {
        configApiBaseUrl: config.apiBaseUrl,
        globalApiBaseUrl: app.globalData.apiBaseUrl,
        match: config.apiBaseUrl === app.globalData.apiBaseUrl
      }
    }
  },

  async testApiCall() {
    try {
      console.log('=== 测试API调用 ===')
      
      // 测试一个简单的API调用
      const response = await getBlogDetail(1)
      
      this.addTestResult('API调用测试', {
        success: true,
        message: 'API调用成功',
        data: {
          isSuccess: isSuccess(response),
          response: response
        }
      })
    } catch (error) {
      console.error('API调用测试失败:', error)
      this.addTestResult('API调用测试', {
        success: false,
        message: 'API调用失败',
        data: error
      })
    }
  },

  testNavigation() {
    // 测试页面跳转功能
    wx.navigateTo({
      url: '/subpages/blog/detail/detail?id=1',
      success: () => {
        console.log('页面跳转测试成功')
        this.addTestResult('页面跳转测试', {
          success: true,
          message: '页面跳转成功'
        })
      },
      fail: (err) => {
        console.error('页面跳转测试失败:', err)
        this.addTestResult('页面跳转测试', {
          success: false,
          message: '页面跳转失败',
          data: err
        })
      }
    })
  },

  addTestResult(testName, result) {
    console.log(`测试结果 - ${testName}:`, result)
    
    const testResults = [...this.data.testResults]
    testResults.push({
      name: testName,
      ...result,
      timestamp: new Date().toLocaleTimeString()
    })
    
    this.setData({ testResults })
  },

  // 手动测试按钮
  manualTestApi() {
    console.log('=== 手动测试API ===')
    this.testApiCall()
  },

  manualTestNavigation() {
    console.log('=== 手动测试页面跳转 ===')
    wx.navigateTo({
      url: '/subpages/blog/detail/detail?id=1'
    })
  }
})