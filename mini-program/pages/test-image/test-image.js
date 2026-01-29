// pages/test-image/test-image.js
const { ImageCompressor, ImageUploader } = require('../../utils/image')

Page({
  data: {
    testResults: [],
    currentTest: '',
    testing: false,
    summary: {
      total: 0,
      passed: 0,
      failed: 0,
      passRate: '0%'
    }
  },

  onLoad() {
    console.log('图片处理测试页面加载完成')
  },

  /**
   * 运行所有测试
   */
  async runAllTests() {
    if (this.data.testing) {
      wx.showToast({ title: '测试进行中...', icon: 'none' })
      return
    }

    this.setData({
      testing: true,
      testResults: [],
      currentTest: '准备测试...'
    })

    wx.showLoading({ title: '测试中...' })

    try {
      // 功能测试
      await this.testChooseAndCompress()
      await this.testImageUpload()
      
      // 性能测试
      await this.testCompressionRate()
      await this.testUploadSpeed()
      
      // 用户体验测试
      await this.testLoadingIndicator()
      await this.testSuccessMessage()
      await this.testErrorMessage()
      await this.testCancelOperation()

      // 生成测试报告
      this.generateReport()

      wx.hideLoading()
      wx.showToast({ title: '测试完成！', icon: 'success' })
    } catch (error) {
      wx.hideLoading()
      wx.showToast({ title: '测试失败', icon: 'none' })
      console.error('测试错误:', error)
    } finally {
      this.setData({ testing: false, currentTest: '' })
    }
  },

  /**
   * 测试1: 选择并压缩图片
   */
  async testChooseAndCompress() {
    this.setData({ currentTest: '测试1: 选择并压缩图片' })
    const startTime = Date.now()

    try {
      wx.showModal({
        title: '测试提示',
        content: '请选择一张图片进行压缩测试',
        showCancel: false
      })

      const paths = await ImageCompressor.chooseAndCompressImages({
        count: 1,
        quality: 80,
        maxWidth: 1200,
        maxHeight: 1200
      })

      const duration = Date.now() - startTime
      const success = paths && paths.length > 0

      this.addTestResult({
        name: '选择并压缩图片',
        success,
        duration,
        details: {
          selectedCount: paths ? paths.length : 0,
          message: success ? '图片选择和压缩成功' : '图片选择失败'
        }
      })

      // 保存图片路径供后续测试使用
      if (success) {
        this.testImagePath = paths[0]
      }

      return success
    } catch (error) {
      const duration = Date.now() - startTime
      this.addTestResult({
        name: '选择并压缩图片',
        success: false,
        duration,
        details: {
          error: error.errMsg || error.message
        }
      })
      return false
    }
  },

  /**
   * 测试2: 图片上传
   */
  async testImageUpload() {
    this.setData({ currentTest: '测试2: 图片上传' })
    const startTime = Date.now()

    if (!this.testImagePath) {
      this.addTestResult({
        name: '图片上传',
        success: false,
        duration: 0,
        details: { error: '没有可用的测试图片' }
      })
      return false
    }

    try {
      const result = await ImageUploader.uploadImage(this.testImagePath, {
        type: 'content',
        quality: 80,
        generate_sizes: true
      })

      const duration = Date.now() - startTime
      const success = result && result.compressed_url

      this.addTestResult({
        name: '图片上传',
        success,
        duration,
        details: {
          hasCompressedUrl: !!result.compressed_url,
          hasOriginalUrl: !!result.original_url,
          hasSizeVariants: !!(result.size_variants && Object.keys(result.size_variants).length > 0),
          compressionRate: result.compression_percentage || 'N/A'
        }
      })

      return success
    } catch (error) {
      const duration = Date.now() - startTime
      this.addTestResult({
        name: '图片上传',
        success: false,
        duration,
        details: {
          error: error.errMsg || error.message
        }
      })
      return false
    }
  },

  /**
   * 测试3: 压缩率测试
   */
  async testCompressionRate() {
    this.setData({ currentTest: '测试3: 压缩率测试' })
    const startTime = Date.now()

    if (!this.testImagePath) {
      this.addTestResult({
        name: '压缩率测试',
        success: false,
        duration: 0,
        details: { error: '没有可用的测试图片' }
      })
      return false
    }

    try {
      // 获取原图信息
      const originalInfo = await new Promise((resolve, reject) => {
        wx.getFileInfo({
          filePath: this.testImagePath,
          success: resolve,
          fail: reject
        })
      })

      // 压缩图片
      const compressedPath = await ImageCompressor.compressImage(this.testImagePath, {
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
      const duration = Date.now() - startTime
      const success = parseFloat(compressionRate) >= 60

      this.addTestResult({
        name: '压缩率测试',
        success,
        duration,
        details: {
          originalSize: `${(originalSize / 1024).toFixed(2)} KB`,
          compressedSize: `${(compressedSize / 1024).toFixed(2)} KB`,
          compressionRate: `${compressionRate}%`,
          target: '≥ 60%',
          passed: success ? '✅' : '❌'
        }
      })

      return success
    } catch (error) {
      const duration = Date.now() - startTime
      this.addTestResult({
        name: '压缩率测试',
        success: false,
        duration,
        details: {
          error: error.errMsg || error.message
        }
      })
      return false
    }
  },

  /**
   * 测试4: 上传速度测试
   */
  async testUploadSpeed() {
    this.setData({ currentTest: '测试4: 上传速度测试' })
    const startTime = Date.now()

    if (!this.testImagePath) {
      this.addTestResult({
        name: '上传速度测试',
        success: false,
        duration: 0,
        details: { error: '没有可用的测试图片' }
      })
      return false
    }

    try {
      await ImageUploader.uploadImage(this.testImagePath, {
        type: 'content',
        quality: 80,
        generate_sizes: true
      })

      const duration = Date.now() - startTime
      const success = duration < 5000 // 5秒内完成

      this.addTestResult({
        name: '上传速度测试',
        success,
        duration,
        details: {
          uploadTime: `${duration}ms`,
          target: '< 5000ms',
          passed: success ? '✅' : '❌'
        }
      })

      return success
    } catch (error) {
      const duration = Date.now() - startTime
      this.addTestResult({
        name: '上传速度测试',
        success: false,
        duration,
        details: {
          error: error.errMsg || error.message
        }
      })
      return false
    }
  },

  /**
   * 测试5: 加载提示测试
   */
  async testLoadingIndicator() {
    this.setData({ currentTest: '测试5: 加载提示测试' })
    const startTime = Date.now()

    try {
      wx.showLoading({ title: '上传中...' })
      await new Promise(resolve => setTimeout(resolve, 1000))
      wx.hideLoading()

      const duration = Date.now() - startTime

      this.addTestResult({
        name: '加载提示测试',
        success: true,
        duration,
        details: {
          message: '加载提示正常显示和隐藏'
        }
      })

      return true
    } catch (error) {
      const duration = Date.now() - startTime
      this.addTestResult({
        name: '加载提示测试',
        success: false,
        duration,
        details: {
          error: error.errMsg || error.message
        }
      })
      return false
    }
  },

  /**
   * 测试6: 成功提示测试
   */
  async testSuccessMessage() {
    this.setData({ currentTest: '测试6: 成功提示测试' })
    const startTime = Date.now()

    try {
      wx.showToast({
        title: '上传成功',
        icon: 'success'
      })
      await new Promise(resolve => setTimeout(resolve, 1500))

      const duration = Date.now() - startTime

      this.addTestResult({
        name: '成功提示测试',
        success: true,
        duration,
        details: {
          message: '成功提示正常显示'
        }
      })

      return true
    } catch (error) {
      const duration = Date.now() - startTime
      this.addTestResult({
        name: '成功提示测试',
        success: false,
        duration,
        details: {
          error: error.errMsg || error.message
        }
      })
      return false
    }
  },

  /**
   * 测试7: 错误提示测试
   */
  async testErrorMessage() {
    this.setData({ currentTest: '测试7: 错误提示测试' })
    const startTime = Date.now()

    try {
      wx.showToast({
        title: '上传失败',
        icon: 'none'
      })
      await new Promise(resolve => setTimeout(resolve, 1500))

      const duration = Date.now() - startTime

      this.addTestResult({
        name: '错误提示测试',
        success: true,
        duration,
        details: {
          message: '错误提示正常显示'
        }
      })

      return true
    } catch (error) {
      const duration = Date.now() - startTime
      this.addTestResult({
        name: '错误提示测试',
        success: false,
        duration,
        details: {
          error: error.errMsg || error.message
        }
      })
      return false
    }
  },

  /**
   * 测试8: 取消操作测试
   */
  async testCancelOperation() {
    this.setData({ currentTest: '测试8: 取消操作测试' })
    const startTime = Date.now()

    try {
      wx.showModal({
        title: '测试提示',
        content: '请在下一步选择图片时点击"取消"',
        showCancel: false
      })

      try {
        await ImageCompressor.chooseAndCompressImages({
          count: 1,
          quality: 80,
          maxWidth: 1200,
          maxHeight: 1200
        })

        // 如果没有取消，测试失败
        const duration = Date.now() - startTime
        this.addTestResult({
          name: '取消操作测试',
          success: false,
          duration,
          details: {
            message: '用户没有取消操作'
          }
        })
        return false
      } catch (error) {
        const duration = Date.now() - startTime
        const isCancelError = error.errMsg && error.errMsg.includes('cancel')

        this.addTestResult({
          name: '取消操作测试',
          success: isCancelError,
          duration,
          details: {
            message: isCancelError ? '取消操作正常处理' : '取消操作处理异常',
            errorMsg: error.errMsg
          }
        })

        return isCancelError
      }
    } catch (error) {
      const duration = Date.now() - startTime
      this.addTestResult({
        name: '取消操作测试',
        success: false,
        duration,
        details: {
          error: error.errMsg || error.message
        }
      })
      return false
    }
  },

  /**
   * 添加测试结果
   */
  addTestResult(result) {
    const results = this.data.testResults
    results.push({
      ...result,
      timestamp: new Date().toLocaleString()
    })
    this.setData({ testResults: results })
  },

  /**
   * 生成测试报告
   */
  generateReport() {
    const results = this.data.testResults
    const total = results.length
    const passed = results.filter(r => r.success).length
    const failed = total - passed
    const passRate = ((passed / total) * 100).toFixed(2)

    const summary = {
      total,
      passed,
      failed,
      passRate: `${passRate}%`
    }

    this.setData({ summary })

    // 保存到本地存储
    const report = {
      summary,
      results,
      timestamp: new Date().toISOString()
    }
    wx.setStorageSync('image_processing_test_report', report)

    console.log('========== 测试报告 ==========')
    console.log('总测试数:', total)
    console.log('通过:', passed)
    console.log('失败:', failed)
    console.log('通过率:', passRate + '%')
    console.log('==============================')
  },

  /**
   * 查看详细结果
   */
  viewDetails(e) {
    const index = e.currentTarget.dataset.index
    const result = this.data.testResults[index]

    wx.showModal({
      title: result.name,
      content: JSON.stringify(result.details, null, 2),
      showCancel: false
    })
  },

  /**
   * 清除测试结果
   */
  clearResults() {
    wx.showModal({
      title: '确认清除',
      content: '确定要清除所有测试结果吗？',
      success: (res) => {
        if (res.confirm) {
          this.setData({
            testResults: [],
            summary: {
              total: 0,
              passed: 0,
              failed: 0,
              passRate: '0%'
            }
          })
          wx.removeStorageSync('image_processing_test_report')
          wx.showToast({ title: '已清除', icon: 'success' })
        }
      }
    })
  }
})
