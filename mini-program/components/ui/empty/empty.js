/**
 * Empty 空状态组件
 * 
 * 提供无数据、网络错误和搜索无结果三种空状态展示
 * 
 * @component
 * @example
 * // 无数据状态
 * <empty type="no-data" message="暂无数据" />
 * 
 * // 网络错误状态
 * <empty 
 *   type="network-error" 
 *   message="网络连接失败" 
 *   description="请检查网络设置后重试"
 *   show-button
 *   button-text="重新加载"
 *   bind:buttonTap="handleRetry"
 * />
 * 
 * // 搜索无结果状态
 * <empty type="no-result" message="未找到相关内容" />
 */
Component({
  /**
   * 组件属性
   */
  properties: {
    /**
     * 空状态类型
     * @type {string}
     * @default 'no-data'
     * @description 支持 'no-data'（无数据）, 'network-error'（网络错误）, 'no-result'（无结果）
     */
    type: {
      type: String,
      value: 'no-data'
    },

    /**
     * 主要消息
     * @type {string}
     * @default ''
     * @description 如果不提供，将使用默认消息
     */
    message: {
      type: String,
      value: ''
    },

    /**
     * 描述信息
     * @type {string}
     * @default ''
     */
    description: {
      type: String,
      value: ''
    },

    /**
     * 是否显示操作按钮
     * @type {boolean}
     * @default false
     */
    showButton: {
      type: Boolean,
      value: false
    },

    /**
     * 按钮文字
     * @type {string}
     * @default '重新加载'
     */
    buttonText: {
      type: String,
      value: '重新加载'
    }
  },

  /**
   * 组件数据
   */
  data: {
    /**
     * 默认消息映射
     */
    defaultMessages: {
      'no-data': '暂无数据',
      'network-error': '网络连接失败',
      'no-result': '未找到相关内容'
    }
  },

  /**
   * 组件生命周期
   */
  lifetimes: {
    /**
     * 组件创建时设置默认消息
     */
    attached() {
      this.setDefaultMessage()
    }
  },

  /**
   * 组件方法
   */
  methods: {
    /**
     * 设置默认消息
     * 
     * 如果没有提供 message 属性，使用类型对应的默认消息
     */
    setDefaultMessage() {
      if (!this.data.message) {
        const defaultMessage = this.data.defaultMessages[this.data.type] || '暂无数据'
        this.setData({
          defaultMessage
        })
      }
    },

    /**
     * 处理按钮点击
     * 
     * 触发 buttonTap 事件通知父组件
     */
    handleButtonTap() {
      this.triggerEvent('buttonTap')
    }
  }
})
