// components/search-bar/search-bar.js
Component({
  /**
   * 组件的属性列表
   */
  properties: {
    placeholder: {
      type: String,
      value: '搜索博客、问答、专栏...'
    }
  },

  /**
   * 组件的初始数据
   */
  data: {
    
  },

  /**
   * 组件的方法列表
   */
  methods: {
    /**
     * 处理点击事件
     */
    handleTap() {
      // 跳转到搜索页面
      wx.navigateTo({
        url: '/pages/search/search'
      })
    }
  }
})
