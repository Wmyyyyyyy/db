// 登录页面逻辑
const { login } = require('../../../utils/auth')
const { isSuccess, getData, getErrorMessage } = require('../../../utils/response')

Page({
  data: {
    // 登录方式：wechat 或 account
    loginType: 'wechat',

    // 账号登录表单
    username: '',
    password: '',
    showPassword: false,
    canLogin: false,

    // 协议和状态
    agreed: false,  // 默认不勾选协议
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

    // 如果有指定登录类型
    if (options.type) {
      this.setData({
        loginType: options.type
      })
    }

    // 保存重定向URL
    if (options.redirect) {
      console.log('接收到重定向URL:', decodeURIComponent(options.redirect))
      this.redirectUrl = decodeURIComponent(options.redirect)
    }
  },

  /**
   * 切换登录方式
   */
  switchLoginType(e) {
    const type = e.currentTarget.dataset.type
    this.setData({
      loginType: type,
      errorMessage: ''
    })
  },

  /**
   * 用户名输入
   */
  onUsernameInput(e) {
    this.setData({
      username: e.detail.value.trim()
    })
    this.checkCanLogin()
  },

  /**
   * 密码输入
   */
  onPasswordInput(e) {
    this.setData({
      password: e.detail.value
    })
    this.checkCanLogin()
  },

  /**
   * 切换密码显示
   */
  togglePassword() {
    this.setData({
      showPassword: !this.data.showPassword
    })
  },

  /**
   * 检查是否可以登录
   */
  checkCanLogin() {
    const { username, password } = this.data
    this.setData({
      canLogin: username.length > 0 && password.length > 0
    })
  },

  /**
   * 处理账号密码登录
   */
  async handleAccountLogin() {
    if (!this.data.canLogin || this.data.loading) return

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
      const app = getApp()

      // 调用登录API
      const response = await wx.request({
        url: `${app.globalData.apiBaseUrl}/auth/login/`,
        method: 'POST',
        data: {
          username: this.data.username,
          password: this.data.password
        },
        header: {
          'Content-Type': 'application/json'
        }
      })

      const data = response.data

      if (isSuccess(data)) {
        const result = getData(data)

        // 保存token和用户信息到storage
        wx.setStorageSync('token', result.token)
        wx.setStorageSync('userInfo', result.user)

        // 保存到全局数据
        app.globalData.token = result.token
        app.globalData.userInfo = result.user

        // 显示成功提示
        wx.showToast({
          title: '登录成功',
          icon: 'success',
          duration: 1500
        })

        // 延迟跳转
        setTimeout(() => {
          if (this.redirectUrl) {
            // 如果是tab页，需要用switchTab
            const tabPages = ['/pages/index/index', '/pages/discover/discover', '/pages/notification/list/list', '/pages/user/profile/profile']
            const isTab = tabPages.some(page => this.redirectUrl.split('?')[0] === page)

            if (isTab) {
              wx.switchTab({ url: this.redirectUrl })
            } else {
              wx.redirectTo({ url: this.redirectUrl })
            }
          } else {
            wx.switchTab({
              url: '/pages/index/index'
            })
          }
        }, 1500)
      } else {
        // 登录失败
        const errorMsg = getErrorMessage(data)
        this.setData({
          errorMessage: errorMsg
        })
      }
    } catch (error) {
      console.error('登录失败:', error)
      this.setData({
        errorMessage: '登录失败，请检查网络连接后重试'
      })
    } finally {
      this.setData({
        loading: false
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

        // 获取app实例
        const app = getApp()

        // 保存token和用户信息到storage
        wx.setStorageSync('token', data.token)
        wx.setStorageSync('userInfo', data.user)

        // 保存到全局数据
        app.globalData.token = data.token
        app.globalData.userInfo = data.user

        // 显示成功提示
        wx.showToast({
          title: '登录成功',
          icon: 'success',
          duration: 1500
        })

        // 延迟跳转
        setTimeout(() => {
          if (this.redirectUrl) {
            const tabPages = ['/pages/index/index', '/pages/discover/discover', '/pages/notification/list/list', '/pages/user/profile/profile']
            const isTab = tabPages.some(page => this.redirectUrl.split('?')[0] === page)

            if (isTab) {
              wx.switchTab({ url: this.redirectUrl })
            } else {
              wx.redirectTo({ url: this.redirectUrl })
            }
          } else {
            wx.switchTab({
              url: '/pages/index/index'
            })
          }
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
      url: '/pages/agreement/privacy/privacy'
    })
  },

  /**
   * 显示用户协议
   */
  showTerms() {
    wx.navigateTo({
      url: '/pages/agreement/terms/terms'
    })
  },

  /**
   * 跳转到注册页
   */
  goToRegister() {
    wx.navigateTo({
      url: '/pages/auth/register/register'
    })
  }
})
