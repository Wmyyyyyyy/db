// pages/auth/register/register.js
const { isSuccess, getData, getErrorMessage, getFieldErrors } = require('../../../utils/response')

Page({
  data: {
    // 表单数据
    username: '',
    nickname: '',
    email: '',
    password: '',
    confirmPassword: '',
    
    // 显示密码
    showPassword: false,
    showConfirmPassword: false,
    
    // 提示信息
    usernameHint: '',
    emailHint: '',
    passwordHint: '',
    confirmPasswordHint: '',
    errorMessage: '',
    
    // 协议同意
    agreed: false,
    
    // 状态
    loading: false,
    canSubmit: false
  },

  /**
   * 页面加载
   */
  onLoad(options) {
    // 检查是否已登录
    const token = wx.getStorageSync('token')
    if (token) {
      wx.switchTab({
        url: '/pages/index/index'
      })
    }
  },

  /**
   * 用户名输入
   */
  onUsernameInput(e) {
    const username = e.detail.value.trim()
    this.setData({ username })
    
    // 验证用户名
    if (username.length > 0 && username.length < 3) {
      this.setData({ usernameHint: '用户名至少3个字符' })
    } else if (username.length > 20) {
      this.setData({ usernameHint: '用户名最多20个字符' })
    } else if (username && !/^[a-zA-Z0-9_]+$/.test(username)) {
      this.setData({ usernameHint: '用户名只能包含字母、数字和下划线' })
    } else {
      this.setData({ usernameHint: '' })
    }
    
    this.checkCanSubmit()
  },

  /**
   * 昵称输入
   */
  onNicknameInput(e) {
    this.setData({ nickname: e.detail.value.trim() })
  },

  /**
   * 邮箱输入
   */
  onEmailInput(e) {
    const email = e.detail.value.trim()
    this.setData({ email })
    
    // 验证邮箱格式
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this.setData({ emailHint: '请输入有效的邮箱地址' })
    } else {
      this.setData({ emailHint: '' })
    }
    
    this.checkCanSubmit()
  },

  /**
   * 密码输入
   */
  onPasswordInput(e) {
    const password = e.detail.value
    this.setData({ password })
    
    // 验证密码强度
    if (password.length > 0 && password.length < 6) {
      this.setData({ passwordHint: '密码至少6个字符' })
    } else {
      this.setData({ passwordHint: '' })
    }
    
    // 检查确认密码
    if (this.data.confirmPassword && password !== this.data.confirmPassword) {
      this.setData({ confirmPasswordHint: '两次输入的密码不一致' })
    } else {
      this.setData({ confirmPasswordHint: '' })
    }
    
    this.checkCanSubmit()
  },

  /**
   * 确认密码输入
   */
  onConfirmPasswordInput(e) {
    const confirmPassword = e.detail.value
    this.setData({ confirmPassword })
    
    // 检查密码是否一致
    if (confirmPassword && confirmPassword !== this.data.password) {
      this.setData({ confirmPasswordHint: '两次输入的密码不一致' })
    } else {
      this.setData({ confirmPasswordHint: '' })
    }
    
    this.checkCanSubmit()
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
   * 切换确认密码显示
   */
  toggleConfirmPassword() {
    this.setData({
      showConfirmPassword: !this.data.showConfirmPassword
    })
  },

  /**
   * 检查是否可以提交
   */
  checkCanSubmit() {
    const { username, email, password, confirmPassword, agreed, usernameHint, emailHint, passwordHint, confirmPasswordHint } = this.data
    
    const canSubmit = 
      username.length >= 3 &&
      email.length > 0 &&
      password.length >= 6 &&
      confirmPassword === password &&
      agreed &&
      !usernameHint &&
      !emailHint &&
      !passwordHint &&
      !confirmPasswordHint
    
    this.setData({ canSubmit })
  },

  /**
   * 协议勾选变化
   */
  onAgreementChange(e) {
    this.setData({
      agreed: e.detail.value.includes('agree'),
      errorMessage: ''
    })
    this.checkCanSubmit()
  },

  /**
   * 处理注册
   */
  async handleRegister() {
    if (!this.data.canSubmit || this.data.loading) return
    
    // 清除错误信息
    this.setData({
      errorMessage: '',
      loading: true
    })

    try {
      const app = getApp()
      
      // 构建注册数据
      const registerData = {
        username: this.data.username,
        email: this.data.email,
        password: this.data.password
      }
      
      // 如果有昵称，添加到数据中
      if (this.data.nickname) {
        registerData.nickname = this.data.nickname
      }

      // 调用注册API
      const response = await wx.request({
        url: `${app.globalData.apiBaseUrl}/auth/register/`,
        method: 'POST',
        data: registerData,
        header: {
          'Content-Type': 'application/json'
        }
      })

      const data = response.data

      if (isSuccess(data)) {
        const result = getData(data)
        
        // 保存token和用户信息
        wx.setStorageSync('token', result.token)
        wx.setStorageSync('user', result.user)
        
        // 更新全局数据
        app.globalData.token = result.token
        app.globalData.userInfo = result.user

        // 显示成功提示
        wx.showToast({
          title: '注册成功',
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
        // 注册失败，显示错误信息
        const errorMsg = getErrorMessage(data)
        const fieldErrors = getFieldErrors(data)
        
        // 显示字段错误
        if (fieldErrors.username) {
          this.setData({ usernameHint: fieldErrors.username[0] })
        }
        if (fieldErrors.email) {
          this.setData({ emailHint: fieldErrors.email[0] })
        }
        if (fieldErrors.password) {
          this.setData({ passwordHint: fieldErrors.password[0] })
        }
        
        this.setData({
          errorMessage: errorMsg
        })
      }
    } catch (error) {
      console.error('注册失败:', error)
      this.setData({
        errorMessage: '注册失败，请检查网络连接后重试'
      })
    } finally {
      this.setData({
        loading: false
      })
    }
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
   * 跳转到登录页
   */
  goToLogin() {
    wx.redirectTo({
      url: '/pages/auth/login/login'
    })
  }
})
