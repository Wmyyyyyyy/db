// 账号绑定页面逻辑
const { bindAccount } = require('../../../utils/auth')
const { isSuccess, getData, getErrorMessage } = require('../../../utils/response')

Page({
  data: {
    username: '',
    password: '',
    loading: false,
    errorMessage: ''
  },

  /**
   * 用户名输入
   */
  onUsernameInput(e) {
    this.setData({
      username: e.detail.value,
      errorMessage: ''
    })
  },

  /**
   * 密码输入
   */
  onPasswordInput(e) {
    this.setData({
      password: e.detail.value,
      errorMessage: ''
    })
  },

  /**
   * 处理绑定
   */
  async handleBind() {
    const { username, password } = this.data

    // 验证输入
    if (!username || !password) {
      this.setData({
        errorMessage: '请输入用户名和密码'
      })
      return
    }

    if (username.length < 3) {
      this.setData({
        errorMessage: '用户名至少3个字符'
      })
      return
    }

    if (password.length < 6) {
      this.setData({
        errorMessage: '密码至少6个字符'
      })
      return
    }

    this.setData({
      loading: true,
      errorMessage: ''
    })

    try {
      const result = await bindAccount(username, password)

      if (result.success) {
        wx.showToast({
          title: '绑定成功',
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
        this.setData({
          errorMessage: result.message || '绑定失败，请检查用户名和密码'
        })
      }
    } catch (error) {
      console.error('绑定失败:', error)
      this.setData({
        errorMessage: error.message || '绑定失败，请重试'
      })
    } finally {
      this.setData({
        loading: false
      })
    }
  },

  /**
   * 跳过绑定
   */
  handleSkip() {
    wx.showModal({
      title: '提示',
      content: '暂不绑定将无法在Web端登录，确定要跳过吗？',
      confirmText: '确定跳过',
      cancelText: '继续绑定',
      success: (res) => {
        if (res.confirm) {
          wx.switchTab({
            url: '/pages/index/index'
          })
        }
      }
    })
  }
})
