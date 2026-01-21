/**
 * 图片URL修复验证脚本
 */

// 模拟微信小程序环境
global.wx = {
  getStorageSync: () => null,
  setStorageSync: () => {},
  removeStorageSync: () => {},
  getStorageInfoSync: () => ({ keys: [] })
}

// 模拟 getApp
global.getApp = () => ({
  globalData: {
    apiBaseUrl: 'http://localhost:8000/api/v1',
    imageBaseUrl: 'http://localhost:8000',
    isInitialized: true
  }
})

// 引入图片工具
const imageUtils = require('./utils/image.js')

console.log('=== 图片URL修复验证 ===\n')

// 测试用例
const testCases = [
  {
    name: '完整URL（HTTPS）',
    input: 'https://example.com/image.jpg',
    expected: 'https://example.com/image.jpg'
  },
  {
    name: '完整URL（HTTP）',
    input: 'http://example.com/image.jpg',
    expected: 'http://example.com/image.jpg'
  },
  {
    name: '微信本地文件',
    input: 'wxfile://tmp/image.jpg',
    expected: 'wxfile://tmp/image.jpg'
  },
  {
    name: '小程序本地资源（assets）',
    input: '/assets/images/logo.png',
    expected: '/assets/images/logo.png'
  },
  {
    name: '小程序本地资源（images）',
    input: '/images/icon.png',
    expected: '/images/icon.png'
  },
  {
    name: '服务器相对路径（带斜杠）',
    input: '/media/uploads/image.jpg',
    expected: 'http://localhost:8000/media/uploads/image.jpg'
  },
  {
    name: '服务器相对路径（不带斜杠）',
    input: 'media/uploads/image.jpg',
    expected: 'http://localhost:8000/media/uploads/image.jpg'
  },
  {
    name: '空URL',
    input: '',
    expected: '/assets/images/default-image.png'
  },
  {
    name: 'null URL',
    input: null,
    expected: '/assets/images/default-image.png'
  },
  {
    name: 'undefined URL',
    input: undefined,
    expected: '/assets/images/default-image.png'
  }
]

// 运行测试
let passCount = 0
let failCount = 0

testCases.forEach((testCase, index) => {
  const result = imageUtils.getImageUrl(testCase.input)
  const passed = result === testCase.expected
  
  if (passed) {
    passCount++
    console.log(`✓ 测试 ${index + 1}: ${testCase.name}`)
    console.log(`  输入: ${testCase.input}`)
    console.log(`  输出: ${result}`)
  } else {
    failCount++
    console.log(`✗ 测试 ${index + 1}: ${testCase.name}`)
    console.log(`  输入: ${testCase.input}`)
    console.log(`  期望: ${testCase.expected}`)
    console.log(`  实际: ${result}`)
  }
  console.log('')
})

// 测试其他函数
console.log('=== 测试其他函数 ===\n')

// 测试 getUserAvatarUrl
const avatarUrl = imageUtils.getUserAvatarUrl('/media/avatars/user1.jpg')
console.log(`getUserAvatarUrl('/media/avatars/user1.jpg'):`)
console.log(`  结果: ${avatarUrl}`)
console.log(`  期望: http://localhost:8000/media/avatars/user1.jpg`)
console.log(`  ${avatarUrl === 'http://localhost:8000/media/avatars/user1.jpg' ? '✓' : '✗'}`)
console.log('')

// 测试 getUserAvatarUrl（空值）
const defaultAvatar = imageUtils.getUserAvatarUrl('')
console.log(`getUserAvatarUrl(''):`)
console.log(`  结果: ${defaultAvatar}`)
console.log(`  期望: /assets/images/default-avatar.png`)
console.log(`  ${defaultAvatar === '/assets/images/default-avatar.png' ? '✓' : '✗'}`)
console.log('')

// 测试 getDefaultAvatar
const avatar = imageUtils.getDefaultAvatar()
console.log(`getDefaultAvatar():`)
console.log(`  结果: ${avatar}`)
console.log(`  期望: /assets/images/default-avatar.png`)
console.log(`  ${avatar === '/assets/images/default-avatar.png' ? '✓' : '✗'}`)
console.log('')

// 测试 getDefaultCover
const cover = imageUtils.getDefaultCover()
console.log(`getDefaultCover():`)
console.log(`  结果: ${cover}`)
console.log(`  期望: /assets/images/default-cover.png`)
console.log(`  ${cover === '/assets/images/default-cover.png' ? '✓' : '✗'}`)
console.log('')

// 测试 getDefaultImage
const image = imageUtils.getDefaultImage()
console.log(`getDefaultImage():`)
console.log(`  结果: ${image}`)
console.log(`  期望: /assets/images/default-image.png`)
console.log(`  ${image === '/assets/images/default-image.png' ? '✓' : '✗'}`)
console.log('')

// 测试 lazyLoadConfig
console.log(`lazyLoadConfig:`)
console.log(`  placeholder: ${imageUtils.lazyLoadConfig.placeholder}`)
console.log(`  errorImage: ${imageUtils.lazyLoadConfig.errorImage}`)
console.log(`  fadeInDuration: ${imageUtils.lazyLoadConfig.fadeInDuration}`)
console.log(`  threshold: ${imageUtils.lazyLoadConfig.threshold}`)
console.log('')

// 总结
console.log('=== 测试总结 ===')
console.log(`总计: ${testCases.length} 个测试`)
console.log(`通过: ${passCount} 个`)
console.log(`失败: ${failCount} 个`)
console.log(`成功率: ${((passCount / testCases.length) * 100).toFixed(2)}%`)

if (failCount === 0) {
  console.log('\n✓ 所有测试通过！图片URL修复成功！')
  process.exit(0)
} else {
  console.log('\n✗ 部分测试失败，请检查修复代码')
  process.exit(1)
}
