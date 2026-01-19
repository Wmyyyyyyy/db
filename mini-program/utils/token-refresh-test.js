/**
 * Token自动刷新机制测试
 * 
 * 测试场景：
 * 1. 检测token过期
 * 2. 自动刷新token
 * 3. 刷新失败时引导重新登录
 */

const { isTokenExpired, refreshToken } = require('./auth')

/**
 * 测试token过期检测
 */
function testTokenExpiration() {
  console.log('=== 测试token过期检测 ===')
  
  // 测试1: 无token
  wx.removeStorageSync('token')
  console.log('无token时:', isTokenExpired()) // 应该返回true
  
  // 测试2: 有效token（需要实际的token）
  // 这里只是示例，实际需要有效的JWT token
  const validToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoxLCJleHAiOjk5OTk5OTk5OTl9.xxx'
  wx.setStorageSync('token', validToken)
  console.log('有效token时:', isTokenExpired()) // 应该返回false
  
  // 测试3: 过期token
  const expiredToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoxLCJleHAiOjF9.xxx'
  wx.setStorageSync('token', expiredToken)
  console.log('过期token时:', isTokenExpired()) // 应该返回true
}

/**
 * 测试token自动刷新
 */
async function testTokenRefresh() {
  console.log('=== 测试token自动刷新 ===')
  
  try {
    const result = await refreshToken()
    console.log('刷新结果:', result)
    
    if (result.success) {
      console.log('✓ Token刷新成功')
      console.log('新token:', wx.getStorageSync('token'))
    } else {
      console.log('✗ Token刷新失败')
    }
  } catch (error) {
    console.error('刷新异常:', error)
  }
}

/**
 * 运行所有测试
 */
function runTests() {
  console.log('开始测试token自动刷新机制...\n')
  
  testTokenExpiration()
  
  console.log('\n')
  
  // 注意：这个测试需要有效的token和后端支持
  // testTokenRefresh()
  
  console.log('\n测试完成')
}

module.exports = {
  runTests,
  testTokenExpiration,
  testTokenRefresh
}
