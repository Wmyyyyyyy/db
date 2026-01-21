/**
 * LazyImage 组件单元测试
 */

const { expect } = require('chai')
const sinon = require('sinon')

// 模拟微信小程序环境
global.wx = {
  getStorageSync: sinon.stub(),
  setStorageSync: sinon.stub(),
  removeStorageSync: sinon.stub(),
  getStorageInfoSync: sinon.stub().returns({ keys: [] })
}

// 模拟组件环境
global.Component = (options) => {
  return {
    properties: options.properties,
    data: options.data,
    methods: options.methods,
    lifetimes: options.lifetimes,
    setData: sinon.stub(),
    triggerEvent: sinon.stub()
  }
}

// 引入组件
const LazyImageComponent = require('./lazy-image.js')

describe('LazyImage Component', () => {
  let component
  let mockSetData
  let mockTriggerEvent

  beforeEach(() => {
    // 重置所有 stub
    sinon.resetHistory()
    
    // 创建组件实例
    component = LazyImageComponent
    mockSetData = sinon.stub()
    mockTriggerEvent = sinon.stub()
    
    // 模拟组件方法
    component.setData = mockSetData
    component.triggerEvent = mockTriggerEvent
    component.properties = {
      src: '',
      mode: 'aspectFill',
      width: '100%',
      height: '200rpx',
      placeholder: '',
      errorImage: '',
      lazyLoad: true,
      showLoading: true,
      enableCache: true,
      sizeType: '',
      fadeIn: true
    }
    component.data = {
      actualSrc: '',
      placeholderSrc: '',
      errorSrc: '',
      loading: false,
      loaded: false,
      error: false,
      cacheKey: ''
    }
  })

  afterEach(() => {
    sinon.restore()
  })

  describe('初始化', () => {
    it('应该正确初始化组件', () => {
      // 执行初始化
      component.methods.initComponent.call(component)
      
      // 验证设置了占位图和错误图
      expect(mockSetData.calledOnce).to.be.true
      const setDataArgs = mockSetData.getCall(0).args[0]
      expect(setDataArgs).to.have.property('placeholderSrc')
      expect(setDataArgs).to.have.property('errorSrc')
    })

    it('应该使用默认配置', () => {
      const { lazyLoadConfig } = require('../../utils/image')
      
      component.methods.initComponent.call(component)
      
      const setDataArgs = mockSetData.getCall(0).args[0]
      expect(setDataArgs.placeholderSrc).to.equal(lazyLoadConfig.placeholder)
      expect(setDataArgs.errorSrc).to.equal(lazyLoadConfig.errorImage)
    })
  })

  describe('图片源处理', () => {
    it('应该处理空图片源', () => {
      component.properties.src = ''
      
      component.methods.processSrc.call(component)
      
      expect(mockSetData.calledOnce).to.be.true
      const setDataArgs = mockSetData.getCall(0).args[0]
      expect(setDataArgs.actualSrc).to.equal('')
      expect(setDataArgs.loaded).to.be.false
      expect(setDataArgs.error).to.be.false
      expect(setDataArgs.loading).to.be.false
    })

    it('应该处理有效图片源', () => {
      component.properties.src = 'https://example.com/image.jpg'
      component.properties.enableCache = false
      
      component.methods.processSrc.call(component)
      
      expect(mockSetData.calledOnce).to.be.true
      const setDataArgs = mockSetData.getCall(0).args[0]
      expect(setDataArgs.actualSrc).to.include('https://example.com/image.jpg')
      expect(setDataArgs.loading).to.be.true
      expect(setDataArgs.loaded).to.be.false
      expect(setDataArgs.error).to.be.false
    })

    it('应该生成缓存键', () => {
      const src = 'https://example.com/image.jpg'
      const cacheKey = component.methods.generateCacheKey.call(component, src)
      
      expect(cacheKey).to.be.a('string')
      expect(cacheKey).to.match(/^img_\d+$/)
    })
  })

  describe('缓存管理', () => {
    it('应该正确获取缓存', () => {
      const cacheKey = 'test_key'
      const cachedData = {
        src: 'https://example.com/cached.jpg',
        expiry: Date.now() + 1000000 // 未过期
      }
      
      wx.getStorageSync.withArgs(`lazy_image_${cacheKey}`).returns(cachedData)
      
      const result = component.methods.getCachedImage.call(component, cacheKey)
      
      expect(result).to.equal(cachedData.src)
    })

    it('应该处理过期缓存', () => {
      const cacheKey = 'test_key'
      const expiredData = {
        src: 'https://example.com/expired.jpg',
        expiry: Date.now() - 1000 // 已过期
      }
      
      wx.getStorageSync.withArgs(`lazy_image_${cacheKey}`).returns(expiredData)
      
      const result = component.methods.getCachedImage.call(component, cacheKey)
      
      expect(result).to.be.null
      expect(wx.removeStorageSync.calledWith(`lazy_image_${cacheKey}`)).to.be.true
    })

    it('应该正确设置缓存', () => {
      const cacheKey = 'test_key'
      const src = 'https://example.com/image.jpg'
      
      component.methods.cacheImage.call(component, cacheKey, src)
      
      expect(wx.setStorageSync.calledOnce).to.be.true
      const args = wx.setStorageSync.getCall(0).args
      expect(args[0]).to.equal(`lazy_image_${cacheKey}`)
      expect(args[1]).to.have.property('src', src)
      expect(args[1]).to.have.property('expiry')
    })
  })

  describe('图片加载事件', () => {
    beforeEach(() => {
      component.data = {
        actualSrc: 'https://example.com/image.jpg',
        cacheKey: 'test_key'
      }
    })

    it('应该处理图片加载成功', () => {
      const mockEvent = {
        detail: { width: 100, height: 100 }
      }
      
      component.methods.onImageLoad.call(component, mockEvent)
      
      // 验证状态更新
      expect(mockSetData.calledOnce).to.be.true
      const setDataArgs = mockSetData.getCall(0).args[0]
      expect(setDataArgs.loading).to.be.false
      expect(setDataArgs.loaded).to.be.true
      expect(setDataArgs.error).to.be.false
      
      // 验证事件触发
      expect(mockTriggerEvent.calledWith('load')).to.be.true
    })

    it('应该处理图片加载失败', () => {
      const mockEvent = {
        detail: { errMsg: 'load failed' }
      }
      
      component.methods.onImageError.call(component, mockEvent)
      
      // 验证状态更新
      expect(mockSetData.calledOnce).to.be.true
      const setDataArgs = mockSetData.getCall(0).args[0]
      expect(setDataArgs.loading).to.be.false
      expect(setDataArgs.loaded).to.be.false
      expect(setDataArgs.error).to.be.true
      
      // 验证事件触发
      expect(mockTriggerEvent.calledWith('error')).to.be.true
    })
  })

  describe('缓存清理', () => {
    it('应该清理过期缓存', () => {
      const mockKeys = [
        'lazy_image_key1',
        'lazy_image_key2',
        'other_key'
      ]
      
      wx.getStorageInfoSync.returns({ keys: mockKeys })
      wx.getStorageSync.withArgs('lazy_image_key1').returns({
        expiry: Date.now() - 1000 // 过期
      })
      wx.getStorageSync.withArgs('lazy_image_key2').returns({
        expiry: Date.now() + 1000000 // 未过期
      })
      
      component.methods.cleanExpiredCache.call(component)
      
      // 验证只删除过期的缓存
      expect(wx.removeStorageSync.calledWith('lazy_image_key1')).to.be.true
      expect(wx.removeStorageSync.calledWith('lazy_image_key2')).to.be.false
      expect(wx.removeStorageSync.calledWith('other_key')).to.be.false
    })
  })

  describe('属性观察器', () => {
    it('应该响应src属性变化', () => {
      const processSrcSpy = sinon.spy(component.methods, 'processSrc')
      
      // 模拟属性变化
      component.methods.onSrcChange.call(component)
      
      expect(processSrcSpy.calledOnce).to.be.true
    })
  })

  describe('错误处理', () => {
    it('应该处理缓存操作异常', () => {
      wx.getStorageSync.throws(new Error('Storage error'))
      
      // 不应该抛出异常
      expect(() => {
        component.methods.getCachedImage.call(component, 'test_key')
      }).to.not.throw()
    })

    it('应该处理设置缓存异常', () => {
      wx.setStorageSync.throws(new Error('Storage error'))
      
      // 不应该抛出异常
      expect(() => {
        component.methods.cacheImage.call(component, 'test_key', 'test_src')
      }).to.not.throw()
    })
  })
})