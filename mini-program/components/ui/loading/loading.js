/**
 * Loading 加载组件
 * 
 * 提供三种加载状态展示：全屏加载、局部加载和骨架屏
 * 
 * @component
 * @example
 * // 全屏加载
 * <loading show="{{loading}}" type="fullscreen" message="加载中..." />
 * 
 * // 局部加载
 * <loading show="{{loading}}" type="inline" />
 * 
 * // 骨架屏
 * <loading show="{{loading}}" type="skeleton" />
 */
Component({
  /**
   * 组件属性
   */
  properties: {
    /**
     * 是否显示加载状态
     * @type {boolean}
     * @default false
     */
    show: {
      type: Boolean,
      value: false
    },

    /**
     * 加载类型
     * @type {string}
     * @default 'fullscreen'
     * @description 支持 'fullscreen'（全屏）, 'inline'（局部）, 'skeleton'（骨架屏）
     */
    type: {
      type: String,
      value: 'fullscreen'
    },

    /**
     * 加载提示文字
     * @type {string}
     * @default ''
     */
    message: {
      type: String,
      value: ''
    }
  },

  /**
   * 组件数据
   */
  data: {},

  /**
   * 组件方法
   */
  methods: {}
})
