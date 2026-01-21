/**
 * Image 工具函数单元测试
 */

const { expect } = require('chai')
const sinon = require('sinon')

// 模拟微信小程序环境
global.wx = {
  chooseImage: sinon.stub(),
  getImageInfo: sinon.stub(),
  compressImage: sinon.stub(),
  previewImage: sinon.stub(),
  saveImageToPhotosAlbum: sinon.stub(),
  getSetting: sinon.stub(),
  authorize: sinon.stub(),
  openSetting: sinon.stub(),
  showModal: sinon.stub(),
  showToast: sinon.stub(),
  getStorageSync: sinon.stub(),
  setStorageSync: sinon.stub(),
  removeStorageSync: sinon.stub(),
  getStorageInfoSync: sinon.stub()
}

// 模拟getApp
global.getApp = sinon.stub().returns({
  globalData: {
    apiBaseUrl: 'http://localhost:8000/api/v1'
  }
})

// 引入工具函数
const imageUtils = require('./image.js')

describe('Image Utils', () => {
  beforeEach(() => {
    // 重置所有 stub
    sinon.resetHistory()
  })

  afterEach(() => {
    sinon.restore()
  })

  describe('compressImage', () => {
    it('应该压缩图片', async () => {
      const mockImageInfo = {
        width: 2000,
        height: 1500
      }
      
      const mockCompressResult = {
        tempFilePath: '/compressed/image.jpg'
      }
      
      wx.getImageInfo.callsArgWith(0, mockImageInfo)
      wx.compressImage.callsArgWith(0, mockCompressResult)
      
      const result = await imageUtils.compressImage('/original/image.jpg', 80, 1200, 1200)
      
      expect(result).to.equal('/compressed/image.jpg')
      expect(wx.getImageInfo.calledOnce).to.be.true
      expect(wx.compressImage.calledOnce).to.be.true
    })

    it('应该计算正确的压缩尺寸', async () => {
      const mockImageInfo = {
        width: 2400,
        height: 1800
      }
      
      wx.getImageInfo.callsArgWith(0, mockImageInfo)
      wx.compressImage.callsArgWith(0, { tempFilePath: '/compressed.jpg' })
      
      await imageUtils.compressImage('/image.jpg', 80, 1200, 1200)
      
      const compressArgs = wx.compressImage.getCall(0).args[0]
      expect(compressArgs.compressedWidth).to.equal(1200)
      expect(compressArgs.compressedHeight).to.equal(900) // 保持宽高比
    })

    it('应该处理压缩失败', async () => {
      wx.getImageInfo.callsArgWith(0, { width: 1000, height: 800 })
      wx.compressImage.callsArgWith(0, { fail: new Error('Compress failed') })
      
      const result = await imageUtils.compressImage('/image.jpg')
      
      expect(result).to.equal('/image.jpg') // 返回原图
    })

    it('应该处理获取图片信息失败', async () => {
      wx.getImageInfo.callsArgWith(0, { fail: new Error('Get info failed') })
      
      try {
        await imageUtils.compressImage('/image.jpg')
        expect.fail('Should have thrown an error')
      } catch (error) {
        expect(error.message).to.equal('Get info failed')
      }
    })
  })

  describe('compressImages', () => {
    it('应该批量压缩图片', async () => {
      wx.getImageInfo.callsArgWith(0, { width: 1000, height: 800 })
      wx.compressImage.callsArgWith(0, { tempFilePath: '/compressed.jpg' })
      
      const filePaths = ['/img1.jpg', '/img2.jpg']
      const results = await imageUtils.compressImages(filePaths)
      
      expect(results).to.have.length(2)
      expect(results[0]).to.equal('/compressed.jpg')
      expect(results[1]).to.equal('/compressed.jpg')
    })

    it('应该处理部分压缩失败', async () => {
      wx.getImageInfo.onFirstCall().callsArgWith(0, { width: 1000, height: 800 })
      wx.getImageInfo.onSecondCall().callsArgWith(0, { fail: new Error('Failed') })
      wx.compressImage.callsArgWith(0, { tempFilePath: '/compressed.jpg' })
      
      const filePaths = ['/img1.jpg', '/img2.jpg']
      const results = await imageUtils.compressImages(filePaths)
      
      expect(results).to.have.length(2)
      expect(results[0]).to.equal('/compressed.jpg')
      expect(results[1]).to.equal('/img2.jpg') // 失败时返回原图
    })
  })

  describe('chooseAndCompressImages', () => {
    it('应该选择并压缩图片', async () => {
      const mockChooseResult = {
        tempFilePaths: ['/temp1.jpg', '/temp2.jpg']
      }
      
      wx.chooseImage.callsArgWith(0, mockChooseResult)
      wx.getImageInfo.callsArgWith(0, { width: 1000, height: 800 })
      wx.compressImage.callsArgWith(0, { tempFilePath: '/compressed.jpg' })
      
      const results = await imageUtils.chooseAndCompressImages(2, ['compressed'], ['album'])
      
      expect(results).to.have.length(2)
      expect(wx.chooseImage.calledOnce).to.be.true
      
      const chooseArgs = wx.chooseImage.getCall(0).args[0]
      expect(chooseArgs.count).to.equal(2)
      expect(chooseArgs.sizeType).to.deep.equal(['compressed'])
      expect(chooseArgs.sourceType).to.deep.equal(['album'])
    })

    it('应该处理选择图片失败', async () => {
      wx.chooseImage.callsArgWith(0, { fail: new Error('Choose failed') })
      
      try {
        await imageUtils.chooseAndCompressImages()
        expect.fail('Should have thrown an error')
      } catch (error) {
        expect(error.message).to.equal('Choose failed')
      }
    })

    it('应该处理压缩失败时返回原图', async () => {
      const mockChooseResult = {
        tempFilePaths: ['/temp.jpg']
      }
      
      wx.chooseImage.callsArgWith(0, mockChooseResult)
      wx.getImageInfo.callsArgWith(0, { fail: new Error('Compress failed') })
      
      const results = await imageUtils.chooseAndCompressImages()
      
      expect(results).to.deep.equal(['/temp.jpg'])
    })
  })

  describe('previewImage', () => {
    it('应该预览图片', () => {
      const current = 'current.jpg'
      const urls = ['img1.jpg', 'img2.jpg', 'img3.jpg']
      
      imageUtils.previewImage(current, urls)
      
      expect(wx.previewImage.calledOnce).to.be.true
      const args = wx.previewImage.getCall(0).args[0]
      expect(args.current).to.equal(current)
      expect(args.urls).to.deep.equal(urls)
    })
  })

  describe('saveImageToPhotosAlbum', () => {
    it('应该保存已授权的图片', async () => {
      wx.getSetting.callsArgWith(0, {
        authSetting: {
          'scope.writePhotosAlbum': true
        }
      })
      wx.saveImageToPhotosAlbum.callsArgWith(0, {})
      
      const result = await imageUtils.saveImageToPhotosAlbum('/image.jpg')
      
      expect(result).to.be.true
      expect(wx.saveImageToPhotosAlbum.calledOnce).to.be.true
      expect(wx.showToast.calledWith({
        title: '保存成功',
        icon: 'success'
      })).to.be.true
    })

    it('应该请求授权并保存', async () => {
      wx.getSetting.callsArgWith(0, {
        authSetting: {}
      })
      wx.authorize.callsArgWith(0, {})
      wx.saveImageToPhotosAlbum.callsArgWith(0, {})
      
      const result = await imageUtils.saveImageToPhotosAlbum('/image.jpg')
      
      expect(result).to.be.true
      expect(wx.authorize.calledWith({
        scope: 'scope.writePhotosAlbum'
      })).to.be.true
    })

    it('应该处理授权失败', async () => {
      wx.getSetting.callsArgWith(0, {
        authSetting: {}
      })
      wx.authorize.callsArgWith(0, { fail: new Error('Auth failed') })
      wx.showModal.callsArgWith(0, { confirm: false })
      
      try {
        await imageUtils.saveImageToPhotosAlbum('/image.jpg')
        expect.fail('Should have thrown an error')
      } catch (error) {
        expect(error.message).to.equal('用户拒绝授权')
      }
    })

    it('应该引导用户打开设置', async () => {
      wx.getSetting.callsArgWith(0, {
        authSetting: {}
      })
      wx.authorize.callsArgWith(0, { fail: new Error('Auth failed') })
      wx.showModal.callsArgWith(0, { confirm: true })
      wx.openSetting.callsArgWith(0, {
        authSetting: {
          'scope.writePhotosAlbum': true
        }
      })
      wx.saveImageToPhotosAlbum.callsArgWith(0, {})
      
      const result = await imageUtils.saveImageToPhotosAlbum('/image.jpg')
      
      expect(result).to.be.true
      expect(wx.openSetting.calledOnce).to.be.true
    })

    it('应该处理保存失败', async () => {
      wx.getSetting.callsArgWith(0, {
        authSetting: {
          'scope.writePhotosAlbum': true
        }
      })
      wx.saveImageToPhotosAlbum.callsArgWith(0, { fail: new Error('Save failed') })
      
      try {
        await imageUtils.saveImageToPhotosAlbum('/image.jpg')
        expect.fail('Should have thrown an error')
      } catch (error) {
        expect(error.message).to.equal('Save failed')
      }
      
      expect(wx.showToast.calledWith({
        title: '保存失败',
        icon: 'none'
      })).to.be.true
    })
  })

  describe('getImageInfo', () => {
    it('应该获取图片信息', async () => {
      const mockInfo = {
        width: 1000,
        height: 800,
        path: '/image.jpg'
      }
      
      wx.getImageInfo.callsArgWith(0, mockInfo)
      
      const result = await imageUtils.getImageInfo('/image.jpg')
      
      expect(result).to.deep.equal(mockInfo)
    })

    it('应该处理获取失败', async () => {
      wx.getImageInfo.callsArgWith(0, { fail: new Error('Get info failed') })
      
      try {
        await imageUtils.getImageInfo('/image.jpg')
        expect.fail('Should have thrown an error')
      } catch (error) {
        expect(error.message).to.equal('Get info failed')
      }
    })
  })

  describe('getThumbnailUrl', () => {
    it('应该生成缩略图URL', () => {
      const url = 'https://example.com/image.jpg'
      const result = imageUtils.getThumbnailUrl(url, 300, 300)
      
      expect(result).to.equal('https://example.com/image.jpg?imageView2/1/w/300/h/300/q/85')
    })

    it('应该处理已有参数的URL', () => {
      const url = 'https://example.com/image.jpg?param=value'
      const result = imageUtils.getThumbnailUrl(url, 200, 200)
      
      expect(result).to.equal('https://example.com/image.jpg?param=value&imageView2/1/w/200/h/200/q/85')
    })

    it('应该处理本地图片', () => {
      const url = 'wxfile://tmp/image.jpg'
      const result = imageUtils.getThumbnailUrl(url)
      
      expect(result).to.equal(url)
    })

    it('应该处理空URL', () => {
      expect(imageUtils.getThumbnailUrl('')).to.equal('')
      expect(imageUtils.getThumbnailUrl(null)).to.equal('')
    })
  })

  describe('getImageUrl', () => {
    it('应该返回完整URL', () => {
      const url = 'https://example.com/image.jpg'
      const result = imageUtils.getImageUrl(url)
      
      expect(result).to.equal(url)
    })

    it('应该拼接相对路径', () => {
      const url = '/media/image.jpg'
      const result = imageUtils.getImageUrl(url)
      
      expect(result).to.equal('http://localhost:8000/media/image.jpg')
    })

    it('应该处理本地图片', () => {
      const url = 'wxfile://tmp/image.jpg'
      const result = imageUtils.getImageUrl(url)
      
      expect(result).to.equal(url)
    })

    it('应该返回默认图片', () => {
      const result = imageUtils.getImageUrl('', '/default.jpg')
      
      expect(result).to.equal('/default.jpg')
    })

    it('应该处理没有前缀斜杠的路径', () => {
      const url = 'media/image.jpg'
      const result = imageUtils.getImageUrl(url)
      
      expect(result).to.equal('http://localhost:8000/media/image.jpg')
    })
  })

  describe('getDefaultAvatar', () => {
    it('应该返回默认头像路径', () => {
      const result = imageUtils.getDefaultAvatar()
      
      expect(result).to.equal('/assets/images/default-avatar.png')
    })
  })

  describe('getUserAvatarUrl', () => {
    it('应该返回用户头像URL', () => {
      const user = {
        avatar_url: '/avatars/user.jpg'
      }
      
      const result = imageUtils.getUserAvatarUrl(user)
      
      expect(result).to.equal('http://localhost:8000/avatars/user.jpg')
    })

    it('应该返回默认头像', () => {
      const result = imageUtils.getUserAvatarUrl(null)
      
      expect(result).to.equal('/assets/images/default-avatar.png')
    })

    it('应该处理没有头像的用户', () => {
      const user = { id: 1, username: 'test' }
      const result = imageUtils.getUserAvatarUrl(user)
      
      expect(result).to.equal('/assets/images/default-avatar.png')
    })
  })

  describe('imageCache', () => {
    beforeEach(() => {
      wx.getStorageSync.returns(null)
      wx.getStorageInfoSync.returns({ keys: [] })
    })

    it('应该设置缓存', () => {
      imageUtils.imageCache.set('test_key', 'test_url')
      
      expect(wx.setStorageSync.calledOnce).to.be.true
      const args = wx.setStorageSync.getCall(0).args
      expect(args[0]).to.equal('img_cache_test_key')
      expect(args[1]).to.have.property('url', 'test_url')
      expect(args[1]).to.have.property('expiry')
    })

    it('应该获取有效缓存', () => {
      const cacheData = {
        url: 'cached_url',
        expiry: Date.now() + 1000000
      }
      
      wx.getStorageSync.withArgs('img_cache_test_key').returns(cacheData)
      
      const result = imageUtils.imageCache.get('test_key')
      
      expect(result).to.equal('cached_url')
    })

    it('应该删除过期缓存', () => {
      const expiredData = {
        url: 'expired_url',
        expiry: Date.now() - 1000
      }
      
      wx.getStorageSync.withArgs('img_cache_test_key').returns(expiredData)
      
      const result = imageUtils.imageCache.get('test_key')
      
      expect(result).to.be.null
      expect(wx.removeStorageSync.calledWith('img_cache_test_key')).to.be.true
    })

    it('应该移除指定缓存', () => {
      imageUtils.imageCache.remove('test_key')
      
      expect(wx.removeStorageSync.calledWith('img_cache_test_key')).to.be.true
    })

    it('应该清理所有缓存', () => {
      wx.getStorageInfoSync.returns({
        keys: ['img_cache_key1', 'img_cache_key2', 'other_key']
      })
      
      imageUtils.imageCache.clear()
      
      expect(wx.removeStorageSync.calledWith('img_cache_key1')).to.be.true
      expect(wx.removeStorageSync.calledWith('img_cache_key2')).to.be.true
      expect(wx.removeStorageSync.calledWith('other_key')).to.be.false
    })

    it('应该清理过期缓存', () => {
      wx.getStorageInfoSync.returns({
        keys: ['img_cache_key1', 'img_cache_key2']
      })
      wx.getStorageSync.withArgs('img_cache_key1').returns({
        expiry: Date.now() - 1000 // 过期
      })
      wx.getStorageSync.withArgs('img_cache_key2').returns({
        expiry: Date.now() + 1000000 // 未过期
      })
      
      imageUtils.imageCache.clearExpired()
      
      expect(wx.removeStorageSync.calledWith('img_cache_key1')).to.be.true
      expect(wx.removeStorageSync.calledWith('img_cache_key2')).to.be.false
    })

    it('应该检查缓存数量限制', () => {
      const keys = []
      for (let i = 0; i < 110; i++) {
        keys.push(`img_cache_key${i}`)
      }
      
      wx.getStorageInfoSync.returns({ keys })
      
      // 模拟缓存数据
      keys.forEach((key, index) => {
        wx.getStorageSync.withArgs(key).returns({
          timestamp: index
        })
      })
      
      imageUtils.imageCache.checkCacheLimit()
      
      // 应该删除最旧的缓存项
      expect(wx.removeStorageSync.callCount).to.be.greaterThan(0)
    })

    it('应该获取缓存统计', () => {
      wx.getStorageInfoSync.returns({
        keys: ['img_cache_key1', 'img_cache_key2']
      })
      wx.getStorageSync.withArgs('img_cache_key1').returns({
        url: 'url1',
        expiry: Date.now() + 1000000
      })
      wx.getStorageSync.withArgs('img_cache_key2').returns({
        url: 'url2',
        expiry: Date.now() - 1000 // 过期
      })
      
      const stats = imageUtils.imageCache.getStats()
      
      expect(stats.totalCount).to.equal(2)
      expect(stats.expiredCount).to.equal(1)
      expect(stats.maxCount).to.equal(100)
    })

    it('应该处理缓存操作异常', () => {
      wx.setStorageSync.throws(new Error('Storage error'))
      
      // 不应该抛出异常
      expect(() => {
        imageUtils.imageCache.set('test_key', 'test_url')
      }).to.not.throw()
    })
  })

  describe('imagePreloader', () => {
    it('应该添加预加载任务', () => {
      const urls = ['img1.jpg', 'img2.jpg']
      
      imageUtils.imagePreloader.add(urls, { priority: 1 })
      
      expect(imageUtils.imagePreloader.preloadQueue).to.have.length(2)
      expect(imageUtils.imagePreloader.preloadQueue[0].priority).to.equal(1)
    })

    it('应该按优先级排序', () => {
      imageUtils.imagePreloader.clear()
      
      imageUtils.imagePreloader.add('low.jpg', { priority: 1 })
      imageUtils.imagePreloader.add('high.jpg', { priority: 5 })
      imageUtils.imagePreloader.add('medium.jpg', { priority: 3 })
      
      expect(imageUtils.imagePreloader.preloadQueue[0].url).to.equal('high.jpg')
      expect(imageUtils.imagePreloader.preloadQueue[1].url).to.equal('medium.jpg')
      expect(imageUtils.imagePreloader.preloadQueue[2].url).to.equal('low.jpg')
    })

    it('应该避免重复添加', () => {
      imageUtils.imagePreloader.clear()
      
      imageUtils.imagePreloader.add('same.jpg')
      imageUtils.imagePreloader.add('same.jpg')
      
      expect(imageUtils.imagePreloader.preloadQueue).to.have.length(1)
    })

    it('应该清空队列', () => {
      imageUtils.imagePreloader.add('test.jpg')
      imageUtils.imagePreloader.clear()
      
      expect(imageUtils.imagePreloader.preloadQueue).to.have.length(0)
    })
  })
})