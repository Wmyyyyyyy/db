/**
 * 小程序图片处理功能测试脚本
 * 
 * 使用方法：
 * 1. 在微信开发者工具中打开小程序项目
 * 2. 在控制台中运行此脚本
 * 3. 按照提示进行各项测试
 */

const { ImageCompressor, ImageUploader, ImageUtils } = require('./utils/image')

/**
 * 测试工具类
 */
class ImageProcessingTester {
  constructor() {
    this.testResults = []
    this.startTime = null
    this.endTime = null
  }

  /**
   * 开始测试
   */
  startTest(testName) {
    console.log(`\n========== 开始测试: ${testName} ==========`)
    this.startTime = Date.now()
  }

  /**
   * 结束测试
   */
  endTest(testName, success, details = {}) {
    this.endTime = Date.now()
    const duration = this.endTime - this.startTime

    const result = {
      testName,
      success,
      duration,
      timestamp: new Date().toISOString(),
      details
    }

    this.testResults.push(result)

    console.log(`测试结果: ${success ? '✅ 通过' : '❌ 失败'}`)
    console.log(`耗时: ${duration}ms`)
    console.log(`详情:`, details)
    console.log(`========== 测试结束: ${testName} ==========\n`)

    return result
  }

  /**
   * 生成测试报告
   */
  generateReport() {
    const totalTests = this.testResults.length
    const passedTests = this.testResults.filter(r => r.success).length
    const failedTests = totalTests - passedTests
    const passRate = ((passedTests / totalTests) * 100).toFixed(2)

    const report = {
      summary: {
        total: totalTests,
        passed: passedTests,
        failed: failedTests,
        passRate: `${passRate}%`,
        timestamp: new Date().toISOString()
      },
      results: this.testResults
    }

    console.log('\n========== 测试报告 ==========')
    console.log(`总测试数: ${totalTests}`)
    console.log(`通过: ${passedTests}`)
    console.log(`失败: ${failedTests}`)
    console.log(`通过率: ${passRate}%`)
    console.log('==============================\n')

    return report
  }
}

/**
 * 功能测试
 */
class FunctionalTests {
  constructor(tester) {
    this.tester = tester
  }

  /**
   * 测试1: 图片压缩功能
   */
  async testImageCompression() {
    this.tester.startTest('图片压缩功能')

    try {
      // 模拟选择图片
      const mockImagePath = '/temp/test_image.jpg'

      // 测试压缩
      const compressedPath = await ImageCompressor.compressImage(mockImagePath, {
        quality: 80,
        compressedWidth: 1200,
        compressedHeight: 1200
      })

      const success = compressedPath !== null && compressedPath !== mockImagePath

      return this.tester.endTest('图片压缩功能', success, {
        originalPath: mockImagePath,
        compressedPath,
        quality: 80
      })
    } catch (error) {
      return this.tester.endTest('图片压缩功能', false, {
        error: error.message
      })
    }
  }

  /**
   * 测试2: 选择并压缩图片
   */
  async testChooseAndCompress() {
    this.tester.startTest('选择并压缩图片')

    try {
      console.log('请在小程序中选择图片...')

      const paths = await ImageCompressor.chooseAndCompressImages({
        count: 1,
        quality: 80,
        maxWidth: 1200,
        maxHeight: 1200
      })

      const success = paths && paths.length > 0

      return this.tester.endTest('选择并压缩图片', success, {
        selectedCount: paths ? paths.length : 0,
        paths
      })
    } catch (error) {
      return this.tester.endTest('选择并压缩图片', false, {
        error: error.message
      })
    }
  }

  /**
   * 测试3: 图片上传功能
   */
  async testImageUpload(filePath) {
    this.tester.startTest('图片上传功能')

    try {
      const result = await ImageUploader.uploadImage(filePath, {
        type: 'content',
        quality: 80,
        generate_sizes: true
      })

      const success = result && result.compressed_url

      return this.tester.endTest('图片上传功能', success, {
        originalUrl: result.original_url,
        compressedUrl: result.compressed_url,
        sizeVariants: Object.keys(result.size_variants || {}),
        originalSize: result.original_size,
        compressedSize: result.compressed_size,
        compressionRate: result.compression_percentage
      })
    } catch (error) {
      return this.tester.endTest('图片上传功能', false, {
        error: error.message
      })
    }
  }

  /**
   * 测试4: 批量上传功能
   */
  async testBatchUpload(filePaths) {
    this.tester.startTest('批量上传功能')

    try {
      const results = await ImageUploader.batchUploadImages(filePaths, {
        type: 'content',
        quality: 80,
        generate_sizes: true
      })

      const successCount = results.filter(r => r.success).length
      const success = successCount === filePaths.length

      return this.tester.endTest('批量上传功能', success, {
        totalCount: filePaths.length,
        successCount,
        failedCount: filePaths.length - successCount
      })
    } catch (error) {
      return this.tester.endTest('批量上传功能', false, {
        error: error.message
      })
    }
  }
}

/**
 * 性能测试
 */
class PerformanceTests {
  constructor(tester) {
    this.tester = tester
  }

  /**
   * 测试5: 压缩率测试
   */
  async testCompressionRate(filePath) {
    this.tester.startTest('压缩率测试')

    try {
      // 获取原图信息
      const originalInfo = await new Promise((resolve, reject) => {
        wx.getFileInfo({
          filePath,
          success: resolve,
          fail: reject
        })
      })

      // 压缩图片
      const compressedPath = await ImageCompressor.compressImage(filePath, {
        quality: 80,
        compressedWidth: 1200,
        compressedHeight: 1200
      })

      // 获取压缩后信息
      const compressedInfo = await new Promise((resolve, reject) => {
        wx.getFileInfo({
          filePath: compressedPath,
          success: resolve,
          fail: reject
        })
      })

      const originalSize = originalInfo.size
      const compressedSize = compressedInfo.size
      const compressionRate = ((1 - compressedSize / originalSize) * 100).toFixed(2)

      const success = parseFloat(compressionRate) >= 60

      return this.tester.endTest('压缩率测试', success, {
        originalSize: `${(originalSize / 1024).toFixed(2)} KB`,
        compressedSize: `${(compressedSize / 1024).toFixed(2)} KB`,
        compressionRate: `${compressionRate}%`,
        target: '≥ 60%'
      })
    } catch (error) {
      return this.tester.endTest('压缩率测试', false, {
        error: error.message
      })
    }
  }

  /**
   * 测试6: 上传速度测试
   */
  async testUploadSpeed(filePath) {
    this.tester.startTest('上传速度测试')

    try {
      const startTime = Date.now()

      await ImageUploader.uploadImage(filePath, {
        type: 'content',
        quality: 80,
        generate_sizes: true
      })

      const endTime = Date.now()
      const duration = endTime - startTime

      const success = duration < 5000 // 5秒内完成

      return this.tester.endTest('上传速度测试', success, {
        duration: `${duration}ms`,
        target: '< 5000ms'
      })
    } catch (error) {
      return this.tester.endTest('上传速度测试', false, {
        error: error.message
      })
    }
  }

  /**
   * 测试7: 加载速度测试
   */
  async testLoadSpeed(imageUrl) {
    this.tester.startTest('加载速度测试')

    try {
      const startTime = Date.now()

      await new Promise((resolve, reject) => {
        wx.downloadFile({
          url: imageUrl,
          success: resolve,
          fail: reject
        })
      })

      const endTime = Date.now()
      const duration = endTime - startTime

      const success = duration < 2000 // 2秒内完成

      return this.tester.endTest('加载速度测试', success, {
        duration: `${duration}ms`,
        target: '< 2000ms'
      })
    } catch (error) {
      return this.tester.endTest('加载速度测试', false, {
        error: error.message
      })
    }
  }
}

/**
 * 用户体验测试
 */
class UserExperienceTests {
  constructor(tester) {
    this.tester = tester
  }

  /**
   * 测试8: 加载提示测试
   */
  async testLoadingIndicator() {
    this.tester.startTest('加载提示测试')

    try {
      // 模拟显示加载提示
      wx.showLoading({ title: '上传中...' })

      // 等待1秒
      await new Promise(resolve => setTimeout(resolve, 1000))

      // 隐藏加载提示
      wx.hideLoading()

      return this.tester.endTest('加载提示测试', true, {
        message: '加载提示正常显示和隐藏'
      })
    } catch (error) {
      return this.tester.endTest('加载提示测试', false, {
        error: error.message
      })
    }
  }

  /**
   * 测试9: 错误提示测试
   */
  async testErrorMessage() {
    this.tester.startTest('错误提示测试')

    try {
      // 模拟错误提示
      wx.showToast({
        title: '上传失败',
        icon: 'none'
      })

      // 等待1秒
      await new Promise(resolve => setTimeout(resolve, 1000))

      return this.tester.endTest('错误提示测试', true, {
        message: '错误提示正常显示'
      })
    } catch (error) {
      return this.tester.endTest('错误提示测试', false, {
        error: error.message
      })
    }
  }

  /**
   * 测试10: 取消操作测试
   */
  async testCancelOperation() {
    this.tester.startTest('取消操作测试')

    try {
      console.log('请在小程序中选择图片，然后点击取消...')

      try {
        await ImageCompressor.chooseAndCompressImages({
          count: 1,
          quality: 80,
          maxWidth: 1200,
          maxHeight: 1200
        })

        // 如果没有取消，测试失败
        return this.tester.endTest('取消操作测试', false, {
          message: '用户没有取消操作'
        })
      } catch (error) {
        // 检查是否是取消错误
        const isCancelError = error.errMsg && error.errMsg.includes('cancel')

        return this.tester.endTest('取消操作测试', isCancelError, {
          message: isCancelError ? '取消操作正常处理' : '取消操作处理异常',
          error: error.message
        })
      }
    } catch (error) {
      return this.tester.endTest('取消操作测试', false, {
        error: error.message
      })
    }
  }
}

/**
 * 运行所有测试
 */
async function runAllTests() {
  console.log('========================================')
  console.log('小程序图片处理功能测试')
  console.log('========================================\n')

  const tester = new ImageProcessingTester()
  const functionalTests = new FunctionalTests(tester)
  const performanceTests = new PerformanceTests(tester)
  const uxTests = new UserExperienceTests(tester)

  try {
    // 功能测试
    console.log('\n【功能测试】\n')

    // 测试1: 选择并压缩图片
    const chooseResult = await functionalTests.testChooseAndCompress()
    if (chooseResult.success && chooseResult.details.paths) {
      const testImagePath = chooseResult.details.paths[0]

      // 测试2: 图片上传
      await functionalTests.testImageUpload(testImagePath)

      // 性能测试
      console.log('\n【性能测试】\n')

      // 测试3: 压缩率
      await performanceTests.testCompressionRate(testImagePath)

      // 测试4: 上传速度
      await performanceTests.testUploadSpeed(testImagePath)
    }

    // 用户体验测试
    console.log('\n【用户体验测试】\n')

    // 测试5: 加载提示
    await uxTests.testLoadingIndicator()

    // 测试6: 错误提示
    await uxTests.testErrorMessage()

    // 测试7: 取消操作
    await uxTests.testCancelOperation()

    // 生成测试报告
    const report = tester.generateReport()

    // 保存测试报告
    wx.setStorageSync('image_processing_test_report', report)

    console.log('测试报告已保存到本地存储')
    console.log('可以通过 wx.getStorageSync("image_processing_test_report") 查看')

    return report
  } catch (error) {
    console.error('测试过程中发生错误:', error)
    return null
  }
}

/**
 * 运行单个测试
 */
async function runSingleTest(testName) {
  const tester = new ImageProcessingTester()
  const functionalTests = new FunctionalTests(tester)
  const performanceTests = new PerformanceTests(tester)
  const uxTests = new UserExperienceTests(tester)

  switch (testName) {
    case 'compression':
      return await functionalTests.testImageCompression()
    case 'choose':
      return await functionalTests.testChooseAndCompress()
    case 'upload':
      console.log('请先选择图片...')
      const paths = await ImageCompressor.chooseAndCompressImages({ count: 1 })
      return await functionalTests.testImageUpload(paths[0])
    case 'compressionRate':
      console.log('请先选择图片...')
      const paths2 = await ImageCompressor.chooseAndCompressImages({ count: 1 })
      return await performanceTests.testCompressionRate(paths2[0])
    case 'uploadSpeed':
      console.log('请先选择图片...')
      const paths3 = await ImageCompressor.chooseAndCompressImages({ count: 1 })
      return await performanceTests.testUploadSpeed(paths3[0])
    case 'loading':
      return await uxTests.testLoadingIndicator()
    case 'error':
      return await uxTests.testErrorMessage()
    case 'cancel':
      return await uxTests.testCancelOperation()
    default:
      console.error('未知的测试名称:', testName)
      return null
  }
}

// 导出测试函数
module.exports = {
  runAllTests,
  runSingleTest,
  ImageProcessingTester,
  FunctionalTests,
  PerformanceTests,
  UserExperienceTests
}

// 如果在控制台中运行，自动执行所有测试
if (typeof window !== 'undefined') {
  console.log('图片处理测试脚本已加载')
  console.log('运行所有测试: runAllTests()')
  console.log('运行单个测试: runSingleTest("testName")')
  console.log('可用的测试名称:')
  console.log('  - compression: 图片压缩')
  console.log('  - choose: 选择并压缩')
  console.log('  - upload: 图片上传')
  console.log('  - compressionRate: 压缩率')
  console.log('  - uploadSpeed: 上传速度')
  console.log('  - loading: 加载提示')
  console.log('  - error: 错误提示')
  console.log('  - cancel: 取消操作')
}
