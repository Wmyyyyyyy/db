// subpages/dynamic/publish/publish.js
const app = getApp()
const { isLoggedIn } = require('../../../utils/auth')
const { isSuccess, getErrorMessage } = require('../../../utils/response')

Page({
  data: {
    content: '',
    maxLength: 500,
    images: [],
    selectedTopic: null,
    location: null,
    hotTopics: [],
    showTopicPicker: false,
    canPublish: false,
    publishing: false,
    isFocused: false,
    draftSaved: false,
    lastSaveTime: null
  },

  // 自动保存定时器
  autoSaveTimer: null,

  onLoad() {
    // 检查登录状态
    if (!isLoggedIn()) {
      wx.showModal({
        title: '提示',
        content: '请先登录',
        success: (res) => {
          if (res.confirm) {
            wx.navigateTo({
              url: '/pages/auth/login/login'
            })
          } else {
            wx.navigateBack()
          }
        }
      })
      return
    }

    // 加载热门话题
    this.loadHotTopics()
    
    // 恢复草稿
    this.loadDraft()
    
    // 启动自动保存
    this.startAutoSave()
  },

  onUnload() {
    // 清除自动保存定时器
    if (this.autoSaveTimer) {
      clearInterval(this.autoSaveTimer)
    }
  },

  /**
   * 加载热门话题
   */
  async loadHotTopics() {
    try {
      // TODO: 从API加载热门话题
      // 临时数据
      this.setData({
        hotTopics: [
          { id: 1, name: '传统文化', count: 1234 },
          { id: 2, name: '诗词歌赋', count: 856 },
          { id: 3, name: '书法艺术', count: 645 },
          { id: 4, name: '国学经典', count: 523 },
          { id: 5, name: '茶道文化', count: 412 }
        ]
      })
    } catch (error) {
      console.error('加载热门话题失败:', error)
    }
  },

  /**
   * 返回
   */
  goBack() {
    if (this.data.content || this.data.images.length > 0) {
      wx.showModal({
        title: '提示',
        content: '内容尚未发布，是否保存为草稿？',
        confirmText: '保存',
        cancelText: '放弃',
        success: (res) => {
          if (res.confirm) {
            this.saveDraft()
            wx.showToast({
              title: '草稿已保存',
              icon: 'success',
              duration: 1500
            })
            setTimeout(() => {
              wx.navigateBack()
            }, 1500)
          } else {
            // 清除草稿
            this.clearDraft()
            wx.navigateBack()
          }
        }
      })
    } else {
      wx.navigateBack()
    }
  },

  /**
   * 文本输入
   */
  onContentInput(e) {
    this.setData({
      content: e.detail.value
    })
    this.checkCanPublish()
  },

  /**
   * 文本框聚焦
   */
  onContentFocus() {
    this.setData({ isFocused: true })
  },

  /**
   * 文本框失焦
   */
  onContentBlur() {
    this.setData({ isFocused: false })
  },

  /**
   * 检查是否可以发布
   */
  checkCanPublish() {
    const { content, images } = this.data
    const canPublish = content.trim().length > 0 || images.length > 0
    this.setData({ canPublish })
  },

  /**
   * 选择图片（只支持图片，不支持视频）
   */
  chooseImage() {
    const maxCount = 9 - this.data.images.length
    
    if (maxCount <= 0) {
      wx.showToast({
        title: '最多只能选择9张图片',
        icon: 'none'
      })
      return
    }
    
    wx.chooseMedia({
      count: maxCount,
      mediaType: ['image'], // 只支持图片
      sourceType: ['album', 'camera'],
      camera: 'back',
      success: (res) => {
        const tempFiles = res.tempFiles
        
        // 检查是否选择了视频
        const hasVideo = tempFiles.some(file => file.fileType === 'video')
        if (hasVideo) {
          wx.showToast({
            title: '暂不支持上传视频',
            icon: 'none',
            duration: 2000
          })
          // 过滤掉视频，只保留图片
          const imageFiles = tempFiles.filter(file => file.fileType === 'image')
          if (imageFiles.length === 0) {
            return
          }
          tempFiles.length = 0
          tempFiles.push(...imageFiles)
        }
        
        const newImages = tempFiles.map(file => ({
          url: file.tempFilePath,
          size: file.size
        }))
        
        this.setData({
          images: [...this.data.images, ...newImages]
        })
        this.checkCanPublish()
      }
    })
  },

  /**
   * 预览图片
   */
  previewImage(e) {
    const index = e.currentTarget.dataset.index
    const urls = this.data.images.map(item => item.url)
    
    wx.previewImage({
      current: urls[index],
      urls: urls
    })
  },

  /**
   * 删除图片
   */
  deleteImage(e) {
    const index = e.currentTarget.dataset.index
    const images = this.data.images
    images.splice(index, 1)
    
    this.setData({ images })
    this.checkCanPublish()
  },

  /**
   * 显示话题选择器
   */
  showTopicPicker() {
    this.setData({ showTopicPicker: true })
  },

  /**
   * 隐藏话题选择器
   */
  hideTopicPicker() {
    this.setData({ showTopicPicker: false })
  },

  /**
   * 选择话题
   */
  selectTopic(e) {
    const topic = e.currentTarget.dataset.topic
    this.setData({
      selectedTopic: topic,
      showTopicPicker: false
    })
  },

  /**
   * 移除话题
   */
  removeTopic() {
    this.setData({ selectedTopic: null })
  },

  /**
   * 显示位置选择器
   */
  showLocationPicker() {
    wx.chooseLocation({
      success: (res) => {
        this.setData({
          location: {
            name: res.name,
            address: res.address,
            latitude: res.latitude,
            longitude: res.longitude
          }
        })
      },
      fail: (err) => {
        if (err.errMsg.includes('auth deny')) {
          wx.showModal({
            title: '需要位置权限',
            content: '请在设置中开启位置权限',
            confirmText: '去设置',
            success: (res) => {
              if (res.confirm) {
                wx.openSetting()
              }
            }
          })
        }
      }
    })
  },

  /**
   * 移除位置
   */
  removeLocation() {
    this.setData({ location: null })
  },

  /**
   * 压缩图片
   */
  async compressImage(filePath) {
    return new Promise((resolve, reject) => {
      wx.getImageInfo({
        src: filePath,
        success: (info) => {
          // 如果图片尺寸较小，不压缩
          if (info.width * info.height < 1024 * 1024) {
            resolve(filePath)
            return
          }
          
          // 计算压缩比例
          const maxSize = 1920
          let width = info.width
          let height = info.height
          
          if (width > maxSize || height > maxSize) {
            if (width > height) {
              height = Math.round(height * maxSize / width)
              width = maxSize
            } else {
              width = Math.round(width * maxSize / height)
              height = maxSize
            }
          }
          
          // 压缩图片
          wx.compressImage({
            src: filePath,
            quality: 80,
            compressedWidth: width,
            compressedHeight: height,
            success: (res) => {
              resolve(res.tempFilePath)
            },
            fail: (err) => {
              console.warn('图片压缩失败，使用原图:', err)
              resolve(filePath)
            }
          })
        },
        fail: (err) => {
          console.error('获取图片信息失败:', err)
          reject(err)
        }
      })
    })
  },

  /**
   * 上传图片
   */
  async uploadImage(filePath) {
    // 先压缩
    const compressedPath = await this.compressImage(filePath)
    
    return new Promise((resolve, reject) => {
      wx.uploadFile({
        url: `${app.globalData.apiUrl}/upload/image/`,
        filePath: compressedPath,
        name: 'file',
        header: {
          'Authorization': `Bearer ${wx.getStorageSync('token')}`
        },
        success: (res) => {
          try {
            const data = JSON.parse(res.data)
            if (data.code === 200) {
              resolve(data.data.url)
            } else {
              reject(new Error(data.message || '上传失败'))
            }
          } catch (error) {
            reject(new Error('解析响应失败'))
          }
        },
        fail: reject
      })
    })
  },

  /**
   * 发布动态
   */
  async handlePublish() {
    if (!this.data.canPublish) {
      return
    }
    
    // 显示加载
    this.setData({ publishing: true })
    
    try {
      // 1. 上传图片
      const imageUrls = []
      for (const image of this.data.images) {
        try {
          const url = await this.uploadImage(image.url)
          imageUrls.push(url)
        } catch (error) {
          console.error('图片上传失败:', error)
          throw new Error('图片上传失败，请重试')
        }
      }
      
      // 2. 构建发布数据
      const publishData = {
        content: this.data.content.trim(),
        images: imageUrls,
        topic_id: this.data.selectedTopic?.id,
        location: this.data.location ? {
          name: this.data.location.name,
          latitude: this.data.location.latitude,
          longitude: this.data.location.longitude
        } : null
      }
      
      // 3. 调用API发布
      const { createDynamic } = require('../../../api/dynamic')
      const response = await createDynamic(publishData)
      
      if (isSuccess(response)) {
        // 清除草稿
        this.clearDraft()
        
        wx.showToast({
          title: '发布成功',
          icon: 'success'
        })
        
        // 延迟返回，让用户看到成功提示
        setTimeout(() => {
          wx.navigateBack()
        }, 1500)
      } else {
        throw new Error(getErrorMessage(response))
      }
      
    } catch (error) {
      console.error('发布失败:', error)
      wx.showToast({
        title: error.message || '发布失败',
        icon: 'none',
        duration: 2000
      })
    } finally {
      this.setData({ publishing: false })
    }
  },

  /**
   * 阻止事件冒泡
   */
  stopPropagation() {
    // 阻止事件冒泡
  },

  /**
   * 启动自动保存
   */
  startAutoSave() {
    // 每30秒自动保存一次
    this.autoSaveTimer = setInterval(() => {
      if (this.data.content || this.data.images.length > 0) {
        this.saveDraft()
      }
    }, 30000)
  },

  /**
   * 保存草稿
   */
  saveDraft() {
    try {
      const draft = {
        content: this.data.content,
        images: this.data.images,
        selectedTopic: this.data.selectedTopic,
        location: this.data.location,
        saveTime: Date.now()
      }
      
      wx.setStorageSync('dynamic_draft', draft)
      
      this.setData({
        draftSaved: true,
        lastSaveTime: new Date().toLocaleTimeString('zh-CN', { 
          hour: '2-digit', 
          minute: '2-digit' 
        })
      })
      
      // 3秒后隐藏保存提示
      setTimeout(() => {
        this.setData({ draftSaved: false })
      }, 3000)
      
      console.log('草稿已保存')
    } catch (error) {
      console.error('保存草稿失败:', error)
    }
  },

  /**
   * 加载草稿
   */
  loadDraft() {
    try {
      const draft = wx.getStorageSync('dynamic_draft')
      
      if (draft && draft.saveTime) {
        // 检查草稿是否在24小时内
        const now = Date.now()
        const dayInMs = 24 * 60 * 60 * 1000
        
        if (now - draft.saveTime < dayInMs) {
          wx.showModal({
            title: '发现草稿',
            content: '检测到未发布的草稿，是否恢复？',
            confirmText: '恢复',
            cancelText: '放弃',
            success: (res) => {
              if (res.confirm) {
                this.setData({
                  content: draft.content || '',
                  images: draft.images || [],
                  selectedTopic: draft.selectedTopic || null,
                  location: draft.location || null
                })
                this.checkCanPublish()
                
                wx.showToast({
                  title: '草稿已恢复',
                  icon: 'success'
                })
              } else {
                // 清除草稿
                wx.removeStorageSync('dynamic_draft')
              }
            }
          })
        } else {
          // 草稿过期，清除
          wx.removeStorageSync('dynamic_draft')
        }
      }
    } catch (error) {
      console.error('加载草稿失败:', error)
    }
  },

  /**
   * 清除草稿
   */
  clearDraft() {
    try {
      wx.removeStorageSync('dynamic_draft')
      console.log('草稿已清除')
    } catch (error) {
      console.error('清除草稿失败:', error)
    }
  }
})
