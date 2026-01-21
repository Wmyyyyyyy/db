const { formatRelativeTime } = require('../../utils/format')
const { isLoggedIn, getCurrentUser } = require('../../utils/auth')
const { likeDynamic, deleteDynamic } = require('../../api/dynamic')
const { isSuccess, getData, getErrorMessage } = require('../../utils/response')
const { getUserAvatarUrl, getImageUrl } = require('../../utils/image')

Component({
  properties: {
    dynamic: {
      type: Object,
      value: {},
      observer: function(newVal) {
        if (newVal && newVal.created_at) {
          this.setData({
            'dynamic.created_at': formatRelativeTime(newVal.created_at)
          })
        }
        
        // 处理用户头像
        if (newVal && newVal.user) {
          this.setData({
            userAvatarUrl: getUserAvatarUrl(newVal.user)
          })
        }
        
        // 处理动态图片URL
        if (newVal && newVal.images && Array.isArray(newVal.images)) {
          const processedImages = newVal.images.map(imageUrl => getImageUrl(imageUrl))
          this.setData({
            'dynamic.images': processedImages
          })
        }
        
        // 检查是否是作者
        if (newVal && newVal.user && isLoggedIn()) {
          const currentUser = getCurrentUser()
          this.setData({
            isAuthor: currentUser && currentUser.id === newVal.user.id
          })
        }
      }
    }
  },

  data: {
    isAuthor: false,
    userAvatarUrl: ''
  },

  methods: {
    // 点击卡片跳转到详情页
    handleTap() {
      wx.navigateTo({
        url: `/subpages/dynamic/detail/detail?id=${this.data.dynamic.id}`
      })
    },

    // 点赞/取消点赞
    async handleLike(e) {
      e.stopPropagation()
      
      if (!isLoggedIn()) {
        wx.showToast({
          title: '请先登录',
          icon: 'none'
        })
        return
      }

      const dynamic = this.data.dynamic
      const originalLiked = dynamic.is_liked
      const originalCount = dynamic.like_count

      // 乐观更新UI
      this.setData({
        'dynamic.is_liked': !originalLiked,
        'dynamic.like_count': originalLiked ? originalCount - 1 : originalCount + 1
      })

      try {
        const response = await likeDynamic(dynamic.id)
        
        if (isSuccess(response)) {
          const data = getData(response)
          this.setData({
            'dynamic.is_liked': data.liked,
            'dynamic.like_count': data.like_count
          })
        } else {
          // 失败时回滚
          this.setData({
            'dynamic.is_liked': originalLiked,
            'dynamic.like_count': originalCount
          })
          wx.showToast({
            title: getErrorMessage(response),
            icon: 'none'
          })
        }
      } catch (error) {
        // 失败时回滚
        this.setData({
          'dynamic.is_liked': originalLiked,
          'dynamic.like_count': originalCount
        })
        wx.showToast({
          title: '操作失败',
          icon: 'none'
        })
      }
    },

    // 预览图片
    handlePreviewImage(e) {
      e.stopPropagation()
      const index = e.currentTarget.dataset.index
      const images = this.data.dynamic.images

      wx.previewImage({
        current: images[index],
        urls: images
      })
    },

    // 点击关联内容
    handleRelatedContent(e) {
      e.stopPropagation()
      const dynamic = this.data.dynamic
      
      if (dynamic.type === 'blog' && dynamic.content_object_data) {
        wx.navigateTo({
          url: `/subpages/blog/detail/detail?id=${dynamic.content_object_data.id}`
        })
      } else if (dynamic.type === 'question' && dynamic.content_object_data) {
        wx.navigateTo({
          url: `/subpages/qa/detail/detail?id=${dynamic.content_object_data.id}`
        })
      } else if (dynamic.type === 'follow' && dynamic.content_object_data) {
        wx.navigateTo({
          url: `/subpages/user/profile/profile?id=${dynamic.content_object_data.id}`
        })
      }
    },

    // 删除动态
    handleDelete(e) {
      e.stopPropagation()
      
      wx.showModal({
        title: '确认删除',
        content: '确定要删除这条动态吗？',
        success: async (res) => {
          if (res.confirm) {
            wx.showLoading({ title: '删除中...' })
            
            try {
              const response = await deleteDynamic(this.data.dynamic.id)
              
              if (isSuccess(response)) {
                wx.hideLoading()
                wx.showToast({
                  title: '删除成功',
                  icon: 'success'
                })
                
                // 通知父组件刷新列表
                this.triggerEvent('delete', { id: this.data.dynamic.id })
              } else {
                wx.hideLoading()
                wx.showToast({
                  title: getErrorMessage(response),
                  icon: 'none'
                })
              }
            } catch (error) {
              wx.hideLoading()
              wx.showToast({
                title: '删除失败',
                icon: 'none'
              })
            }
          }
        }
      })
    }
  }
})
