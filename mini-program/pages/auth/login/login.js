// 登录页面逻辑
const { login } = require('../../../utils/auth')
const { isSuccess, getData, getErrorMessage } = require('../../../utils/response')

Page({
  data: {
    agreed: true,
    loading: false,
    errorMessage: ''
  },

  /**
   * 页面加载
   */
  onLoad(options) {
    // 检查是否已登录
    const token = wx.getStorageSync('token')
    if (token) {
      // 已登录，跳转到首页
      wx.switchTab({
        url: '/pages/index/index'
      })
    }
  },

  /**
   * 处理微信登录
   */
  async handleWechatLogin(e) {
    // 检查是否同意协议
    if (!this.data.agreed) {
      this.setData({
        errorMessage: '请先同意用户协议和隐私政策'
      })
      return
    }

    // 清除错误信息
    this.setData({
      errorMessage: '',
      loading: true
    })

    try {
      // 调用微信登录
      const loginRes = await wx.login()
      
      if (!loginRes.code) {
        throw new Error('获取微信登录凭证失败')
      }

      // 调用后端登录接口
      const response = await login(loginRes.code)

      if (isSuccess(response)) {
        const data = getData(response)
        
        // 保存token和用户信息
        wx.setStorageSync('token', data.token)
        wx.setStorageSync('user', data.user)

        // 显示成功提示
        wx.showToast({
          title: '登录成功',
          icon: 'success',
          duration: 1500
        })

        // 延迟跳转到首页
        setTimeout(() => {
          wx.switchTab({
            url: '/pages/index/index'
          })
        }, 1500)
      } else {
        // 登录失败
        const errorMsg = getErrorMessage(response)
        this.setData({
          errorMessage: errorMsg
        })
      }
    } catch (error) {
      console.error('登录失败:', error)
      this.setData({
        errorMessage: error.message || '登录失败，请重试'
      })
    } finally {
      this.setData({
        loading: false
      })
    }
  },

  /**
   * 协议勾选变化
   */
  onAgreementChange(e) {
    this.setData({
      agreed: e.detail.value.includes('agree'),
      errorMessage: ''
    })
  },

  /**
   * 显示隐私政策
   */
  showPrivacy() {
    wx.navigateTo({
      url: '/pages/agreement/privacy'
    })
  },

  /**
   * 显示用户协议
   */
  showTerms() {
    wx.navigateTo({
      url: '/pages/agreement/terms'
    })
  }
})
