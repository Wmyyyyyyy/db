// components/ui/progress-bar/progress-bar.js
Component({
  /**
   * 组件的属性列表
   */
  properties: {
    // 是否显示
    show: {
      type: Boolean,
      value: false
    },
    // 进度百分比 (0-100)
    progress: {
      type: Number,
      value: 0,
      observer: function(newVal) {
        // 确保进度在0-100之间
        if (newVal < 0) {
          this.setData({ progress: 0 })
        } else if (newVal > 100) {
          this.setData({ progress: 100 })
        }
      }
    },
    // 是否显示百分比文字
    showPercent: {
      type: Boolean,
      value: false
    },
    // 是否为不确定进度（显示动画）
    indeterminate: {
      type: Boolean,
      value: false
    },
    // 自动隐藏延迟（毫秒），0表示不自动隐藏
    autoHideDelay: {
      type: Number,
      value: 500
    },
    // 主题：primary(绿色), warning(琥珀), danger(红色), info(青蓝)
    theme: {
      type: String,
      value: 'primary'
    }
  },

  /**
   * 组件的初始数据
   */
  data: {
    animating: false
  },

  /**
   * 组件的方法列表
   */
  methods: {
    /**
     * 开始加载
     */
    start() {
      this.setData({
        show: true,
        animating: true,
        progress: 0
      })
    },

    /**
     * 更新进度
     * @param {Number} progress - 进度百分比
     */
    update(progress) {
      this.setData({
        progress: Math.min(100, Math.max(0, progress))
      })
    },

    /**
     * 完成加载
     */
    finish() {
      this.setData({
        progress: 100
      })

      // 延迟隐藏
      if (this.properties.autoHideDelay > 0) {
        setTimeout(() => {
          this.hide()
        }, this.properties.autoHideDelay)
      }
    },

    /**
     * 隐藏进度条
     */
    hide() {
      this.setData({
        show: false
      })

      // 等待动画完成后重置状态
      setTimeout(() => {
        this.setData({
          animating: false,
          progress: 0
        })
      }, 300)
    },

    /**
     * 重置进度条
     */
    reset() {
      this.setData({
        show: false,
        animating: false,
        progress: 0
      })
    }
  },

  /**
   * 组件生命周期
   */
  lifetimes: {
    attached() {
      // 组件实例被放入页面节点树时执行
    },
    detached() {
      // 组件实例被从页面节点树移除时执行
      this.reset()
    }
  }
})
