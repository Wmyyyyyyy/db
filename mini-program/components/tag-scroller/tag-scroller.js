// 标签滚动组件
Component({
  /**
   * 组件的属性列表
   */
  properties: {
    // 标签数据
    tags: {
      type: Array,
      value: []
    },
    // 当前选中的标签
    activeTag: {
      type: String,
      value: 'recommend'
    }
  },

  /**
   * 组件的初始数据
   */
  data: {
    // 默认标签数据
    defaultTags: [
      { id: 'recommend', name: '推荐' },
      { id: 'blog', name: '博客' },
      { id: 'question', name: '问答' },
      { id: 'column', name: '专栏' },
      { id: 'dynamic', name: '动态' },
      { id: 'hot', name: '热门' },
      { id: 'following', name: '关注' }
    ]
  },

  /**
   * 组件生命周期
   */
  lifetimes: {
    attached() {
      console.log('tag-scroller: 组件attached')
      console.log('tag-scroller: 接收到的tags数据:', this.properties.tags)
      console.log('tag-scroller: 接收到的activeTag:', this.properties.activeTag)
    },
    
    ready() {
      console.log('tag-scroller: 组件ready')
      console.log('tag-scroller: 当前data:', this.data)
    }
  },

  /**
   * 监听属性变化
   */
  observers: {
    'tags': function(newTags) {
      console.log('tag-scroller: tags属性变化:', newTags)
    },
    'activeTag': function(newActiveTag) {
      console.log('tag-scroller: activeTag属性变化:', newActiveTag)
    }
  },

  /**
   * 组件的方法列表
   */
  methods: {
    /**
     * 处理标签点击
     */
    handleTagTap(e) {
      console.log('tag-scroller: handleTagTap被调用')
      console.log('tag-scroller: 事件对象:', e)
      console.log('tag-scroller: currentTarget:', e.currentTarget)
      console.log('tag-scroller: dataset:', e.currentTarget.dataset)
      
      const tag = e.currentTarget.dataset.tag
      console.log('tag-scroller: 点击的标签:', tag)
      
      if (!tag) {
        console.error('tag-scroller: 无法获取标签ID')
        return
      }
      
      // 触发change事件，传递选中的标签
      console.log('tag-scroller: 准备触发change事件，数据:', { tag })
      
      try {
        this.triggerEvent('change', { tag })
        console.log('tag-scroller: change事件已触发')
      } catch (error) {
        console.error('tag-scroller: 触发事件失败:', error)
      }
    },

    /**
     * 测试方法：直接触发事件
     */
    testTriggerEvent() {
      console.log('tag-scroller: 测试触发事件')
      this.triggerEvent('change', { tag: 'blog' })
    }
  }
})
