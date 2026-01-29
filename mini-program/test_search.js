/**
 * 小程序搜索功能测试脚本
 * 
 * 使用方法：
 * 1. 在微信开发者工具中打开小程序项目
 * 2. 在控制台中复制粘贴此脚本并运行
 * 3. 或者在搜索页面的 onLoad 中调用测试函数
 */

// 测试配置
const TEST_CONFIG = {
  baseUrl: 'http://localhost:8000/api/v1',
  testKeyword: 'Python',
  testTypes: ['blog', 'question', 'column', 'user']
}

/**
 * 测试1: 全局搜索（不分页）
 */
async function testGlobalSearch() {
  console.log('='.repeat(60))
  console.log('测试1: 全局搜索（不分页）')
  console.log('='.repeat(60))
  
  return new Promise((resolve, reject) => {
    wx.request({
      url: `${TEST_CONFIG.baseUrl}/search/`,
      method: 'GET',
      data: {
        q: TEST_CONFIG.testKeyword
      },
      success: (res) => {
        console.log('✓ 请求成功')
        console.log('状态码:', res.statusCode)
        console.log('响应数据:', res.data)
        
        if (res.statusCode === 200 && res.data.code === 200) {
          const data = res.data.data
          console.log('\n结果统计:')
          console.log('  - 博客数量:', data.blogs?.length || 0)
          console.log('  - 问题数量:', data.questions?.length || 0)
          console.log('  - 专栏数量:', data.columns?.length || 0)
          console.log('  - 用户数量:', data.users?.length || 0)
          console.log('\n总计:')
          console.log('  - 博客总数:', data.total?.blogs || 0)
          console.log('  - 问题总数:', data.total?.questions || 0)
          console.log('  - 专栏总数:', data.total?.columns || 0)
          console.log('  - 用户总数:', data.total?.users || 0)
          resolve(res.data)
        } else {
          console.error('✗ 请求失败:', res.data.message)
          reject(res.data)
        }
      },
      fail: (err) => {
        console.error('✗ 网络请求失败:', err)
        reject(err)
      }
    })
  })
}

/**
 * 测试2: 单类型搜索（带分页）
 */
async function testTypeSearch(type = 'blog') {
  console.log('\n' + '='.repeat(60))
  console.log(`测试2: 单类型搜索（${type}，带分页）`)
  console.log('='.repeat(60))
  
  return new Promise((resolve, reject) => {
    wx.request({
      url: `${TEST_CONFIG.baseUrl}/search/`,
      method: 'GET',
      data: {
        q: TEST_CONFIG.testKeyword,
        type: type,
        page: 1,
        page_size: 10
      },
      success: (res) => {
        console.log('✓ 请求成功')
        console.log('状态码:', res.statusCode)
        
        if (res.statusCode === 200 && res.data.code === 200) {
          const data = res.data.data
          console.log('\n分页信息:')
          console.log('  - 当前页数据:', data.items?.length || 0)
          console.log('  - 总记录数:', data.total || 0)
          console.log('  - 当前页码:', data.page || 0)
          console.log('  - 每页数量:', data.page_size || 0)
          console.log('  - 总页数:', data.total_pages || 0)
          
          if (data.items && data.items.length > 0) {
            console.log('\n前3条结果:')
            data.items.slice(0, 3).forEach((item, index) => {
              console.log(`  ${index + 1}. ${item.title || item.name || item.username}`)
            })
          }
          resolve(res.data)
        } else {
          console.error('✗ 请求失败:', res.data.message)
          reject(res.data)
        }
      },
      fail: (err) => {
        console.error('✗ 网络请求失败:', err)
        reject(err)
      }
    })
  })
}

/**
 * 测试3: 排序功能
 */
async function testSortSearch() {
  console.log('\n' + '='.repeat(60))
  console.log('测试3: 排序搜索（按浏览量）')
  console.log('='.repeat(60))
  
  return new Promise((resolve, reject) => {
    wx.request({
      url: `${TEST_CONFIG.baseUrl}/search/`,
      method: 'GET',
      data: {
        q: TEST_CONFIG.testKeyword,
        type: 'blog',
        sort: 'views',
        page: 1,
        page_size: 5
      },
      success: (res) => {
        console.log('✓ 请求成功')
        
        if (res.statusCode === 200 && res.data.code === 200) {
          const data = res.data.data
          console.log('\n结果数量:', data.items?.length || 0)
          
          if (data.items && data.items.length > 0) {
            console.log('\n按浏览量排序的结果:')
            data.items.forEach((item, index) => {
              console.log(`  ${index + 1}. ${item.title} - ${item.view_count || 0} 次浏览`)
            })
          }
          resolve(res.data)
        } else {
          console.error('✗ 请求失败:', res.data.message)
          reject(res.data)
        }
      },
      fail: (err) => {
        console.error('✗ 网络请求失败:', err)
        reject(err)
      }
    })
  })
}

/**
 * 测试4: 搜索建议
 */
async function testSearchSuggestions() {
  console.log('\n' + '='.repeat(60))
  console.log('测试4: 搜索建议')
  console.log('='.repeat(60))
  
  return new Promise((resolve, reject) => {
    wx.request({
      url: `${TEST_CONFIG.baseUrl}/search/suggestions/`,
      method: 'GET',
      data: {
        q: 'Py'
      },
      success: (res) => {
        console.log('✓ 请求成功')
        
        if (res.statusCode === 200 && res.data.code === 200) {
          const data = res.data.data
          console.log('\n建议数量:', data.suggestions?.length || 0)
          
          if (data.suggestions && data.suggestions.length > 0) {
            console.log('\n搜索建议:')
            data.suggestions.forEach((item, index) => {
              console.log(`  ${index + 1}. ${item.text} (${item.type}) - ${item.count || 0}`)
            })
          }
          resolve(res.data)
        } else {
          console.error('✗ 请求失败:', res.data.message)
          reject(res.data)
        }
      },
      fail: (err) => {
        console.error('✗ 网络请求失败:', err)
        reject(err)
      }
    })
  })
}

/**
 * 测试5: 热门搜索词
 */
async function testHotKeywords() {
  console.log('\n' + '='.repeat(60))
  console.log('测试5: 热门搜索词')
  console.log('='.repeat(60))
  
  return new Promise((resolve, reject) => {
    wx.request({
      url: `${TEST_CONFIG.baseUrl}/search/hot-keywords/`,
      method: 'GET',
      success: (res) => {
        console.log('✓ 请求成功')
        
        if (res.statusCode === 200 && res.data.code === 200) {
          const data = res.data.data
          console.log('\n热门搜索词数量:', data.items?.length || 0)
          
          if (data.items && data.items.length > 0) {
            console.log('\n热门搜索词:')
            data.items.forEach((item, index) => {
              console.log(`  ${index + 1}. ${item.keyword} - ${item.count} 次搜索 (${item.trend})`)
            })
          }
          resolve(res.data)
        } else {
          console.error('✗ 请求失败:', res.data.message)
          reject(res.data)
        }
      },
      fail: (err) => {
        console.error('✗ 网络请求失败:', err)
        reject(err)
      }
    })
  })
}

/**
 * 测试6: 空关键词验证
 */
async function testEmptyKeyword() {
  console.log('\n' + '='.repeat(60))
  console.log('测试6: 空关键词验证')
  console.log('='.repeat(60))
  
  return new Promise((resolve, reject) => {
    wx.request({
      url: `${TEST_CONFIG.baseUrl}/search/`,
      method: 'GET',
      data: {
        q: ''
      },
      success: (res) => {
        console.log('状态码:', res.statusCode)
        
        if (res.data.code === 400) {
          console.log('✓ 正确返回400错误')
          console.log('错误消息:', res.data.message)
          resolve(res.data)
        } else {
          console.error('✗ 应该返回400错误')
          reject(res.data)
        }
      },
      fail: (err) => {
        console.error('✗ 网络请求失败:', err)
        reject(err)
      }
    })
  })
}

/**
 * 测试7: 短关键词验证
 */
async function testShortKeyword() {
  console.log('\n' + '='.repeat(60))
  console.log('测试7: 短关键词验证（1个字符）')
  console.log('='.repeat(60))
  
  return new Promise((resolve, reject) => {
    wx.request({
      url: `${TEST_CONFIG.baseUrl}/search/`,
      method: 'GET',
      data: {
        q: 'P'
      },
      success: (res) => {
        console.log('状态码:', res.statusCode)
        
        if (res.data.code === 400) {
          console.log('✓ 正确返回400错误')
          console.log('错误消息:', res.data.message)
          resolve(res.data)
        } else {
          console.error('✗ 应该返回400错误')
          reject(res.data)
        }
      },
      fail: (err) => {
        console.error('✗ 网络请求失败:', err)
        reject(err)
      }
    })
  })
}

/**
 * 运行所有测试
 */
async function runAllTests() {
  console.log('\n' + '='.repeat(60))
  console.log('开始运行小程序搜索功能测试')
  console.log('='.repeat(60))
  
  const results = {
    passed: 0,
    failed: 0,
    total: 0
  }
  
  try {
    // 测试1: 全局搜索
    results.total++
    try {
      await testGlobalSearch()
      results.passed++
    } catch (error) {
      results.failed++
      console.error('测试1失败:', error)
    }
    
    // 测试2: 单类型搜索
    results.total++
    try {
      await testTypeSearch('blog')
      results.passed++
    } catch (error) {
      results.failed++
      console.error('测试2失败:', error)
    }
    
    // 测试3: 排序功能
    results.total++
    try {
      await testSortSearch()
      results.passed++
    } catch (error) {
      results.failed++
      console.error('测试3失败:', error)
    }
    
    // 测试4: 搜索建议
    results.total++
    try {
      await testSearchSuggestions()
      results.passed++
    } catch (error) {
      results.failed++
      console.error('测试4失败:', error)
    }
    
    // 测试5: 热门搜索词
    results.total++
    try {
      await testHotKeywords()
      results.passed++
    } catch (error) {
      results.failed++
      console.error('测试5失败:', error)
    }
    
    // 测试6: 空关键词验证
    results.total++
    try {
      await testEmptyKeyword()
      results.passed++
    } catch (error) {
      results.failed++
      console.error('测试6失败:', error)
    }
    
    // 测试7: 短关键词验证
    results.total++
    try {
      await testShortKeyword()
      results.passed++
    } catch (error) {
      results.failed++
      console.error('测试7失败:', error)
    }
    
    // 输出测试结果
    console.log('\n' + '='.repeat(60))
    console.log('测试完成')
    console.log('='.repeat(60))
    console.log(`总测试数: ${results.total}`)
    console.log(`通过: ${results.passed}`)
    console.log(`失败: ${results.failed}`)
    console.log(`成功率: ${((results.passed / results.total) * 100).toFixed(2)}%`)
    
    if (results.failed === 0) {
      console.log('\n✓ 所有测试通过！')
    } else {
      console.log('\n✗ 部分测试失败，请检查错误信息')
    }
    
  } catch (error) {
    console.error('测试运行失败:', error)
  }
}

/**
 * 快速测试（只测试核心功能）
 */
async function quickTest() {
  console.log('\n' + '='.repeat(60))
  console.log('快速测试 - 核心功能')
  console.log('='.repeat(60))
  
  try {
    // 测试全局搜索
    await testGlobalSearch()
    
    // 测试单类型搜索
    await testTypeSearch('blog')
    
    console.log('\n✓ 快速测试完成')
  } catch (error) {
    console.error('✗ 快速测试失败:', error)
  }
}

// 导出测试函数
module.exports = {
  runAllTests,
  quickTest,
  testGlobalSearch,
  testTypeSearch,
  testSortSearch,
  testSearchSuggestions,
  testHotKeywords,
  testEmptyKeyword,
  testShortKeyword
}

// 如果在控制台直接运行，执行所有测试
if (typeof wx !== 'undefined') {
  console.log('检测到微信小程序环境')
  console.log('使用方法:')
  console.log('1. 运行所有测试: runAllTests()')
  console.log('2. 快速测试: quickTest()')
  console.log('3. 单独测试: testGlobalSearch(), testTypeSearch("blog"), 等')
}
