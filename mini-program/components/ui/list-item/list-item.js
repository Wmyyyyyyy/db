/**
 * List-Item 列表项组件
 * 
 * 统一的列表项样式，支持图标、箭头和副标题
 * 
 * @component
 * @example
 * // 基础列表项
 * <list-item title="标题" />
 * 
 * // 带图标
 * <list-item title="个人信息" icon="👤" />
 * 
 * // 带箭头
 * <list-item title="设置" arrow bind:tap="handleTap" />
 * 
 * // 带副标题
 * <list-item title="用户名" subtitle="admin" />
 * 
 * // 带右侧文字
 * <list-item title="语言" right-text="简体中文" arrow />
 * 
 * // 自定义右侧内容
 * <list-item title="通知">
 *   <switch slot="right" checked="{{true}}" />
 * </list-item>
 */
Component({
  /**
   * 组件属性
   */
  properties: {
    /**
     * 标题
     * @type {string}
     * @default ''
     */
    title: {
      type: String,
      value: ''
    },

    /**
     * 副标题
     * @type {string}
     * @default ''
     */
    subtitle: {
      type: String,
      value: ''
    },

    /**
     * 左侧图标
     * @type {string}
     * @default ''
     * @description 可以是 emoji 或图标字符
     */
    icon: {
      type: String,
      value: ''
    },

    /**
     * 右侧文字
     * @type {string}
     * @default ''
     */
    rightText: {
      type: String,
      value: ''
    },

    /**
     * 是否显示右侧箭头
     * @type {boolean}
     * @default false
     */
    arrow: {
      type: Boolean,
      value: false
    }
  },

  /**
   * 组件数据
   */
  data: {},

  /**
   * 组件方法
   */
  methods: {
    /**
     * 处理列表项点击
     * 
     * 触发 tap 事件通知父组件
     */
    handleTap() {
      this.triggerEvent('tap')
    }
  }
})
