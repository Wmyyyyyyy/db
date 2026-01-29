/**
 * Toast 提示组件
 * 
 * 提供成功、错误、警告和信息四种提示类型
 * 
 * @component
 * @example
 * // 成功提示
 * <toast show="{{showToast}}" type="success" message="操作成功" duration="{{2000}}" />
 * 
 * // 错误提示
 * <toast show="{{showToast}}" type="error" message="操作失败" />
 * 
 * // 警告提示
 * <toast show="{{showToast}}" type="warning" message="请注意" />
 * 
 * // 信息提示
 * <toast show="{{showToast}}" type="info" message="提示信息" />
 */
Component({
  /**
   * 组件属性
   */
  properties: {
    /**
     * 是否显示提示
     * @type {boolean}
     * @default false
     */
    show: {
      type: Boolean,
      value: false,
      observer: 'onShowChange'
    },

    /**
     * 提示类型
     * @type {string}
     * @default 'success'
     * @description 支持 'success'（成功）, 'error'（错误）, 'warning'（警告）, 'info'（信息）
     */
    type: {
      type: String,
      value: 'success'
    },

    /**
     * 提示消息
     * @type {string}
     * @default ''
     */
    message: {
      type: String,
      value: ''
    },

    /**
     * 显示时长（毫秒）
     * @type {number}
     * @default 2000
     * @description 设置为0则不自动关闭
     */
    duration: {
      type: Number,
      value: 2000
    },

    /**
     * 是否允许点击遮罩关闭
     * @type {boolean}
     * @default true
     */
    maskClosable: {
      type: Boolean,
      value: true
    }
  },

  /**
   * 组件数据
   */
  data: {},

  /**
   * 组件生命周期
   */
  lifetimes: {
    /**
     * 组件卸载时清理定时器
     */
    detached() {
      this.clearTimer()
    }
  },

  /**
   * 组件方法
   */
  methods: {
    /**
     * 监听 show 属性变化
     * 
     * @param {boolean} newVal - 新值
     */
    onShowChange(newVal) {
      if (newVal && this.data.duration > 0) {
        this.startTimer()
      } else {
        this.clearTimer()
      }
    },

    /**
     * 启动自动关闭定时器
     */
    startTimer() {
      this.clearTimer()
      this.timer = setTimeout(() => {
        this.handleClose()
      }, this.data.duration)
    },

    /**
     * 清除定时器
     */
    clearTimer() {
      if (this.timer) {
        clearTimeout(this.timer)
        this.timer = null
      }
    },

    /**
     * 处理遮罩点击
     */
    handleMaskTap() {
      if (this.data.maskClosable) {
        this.handleClose()
      }
    },

    /**
     * 关闭提示
     * 
     * 触发 close 事件通知父组件
     */
    handleClose() {
      this.clearTimer()
      this.triggerEvent('close')
    }
  }
})
