const { formatRelativeTime } = require('../../utils/format')
const { isLoggedIn, getCurrentUser } = require('../../utils/auth')
const { likeDynamic, deleteDynamic } = require('../../api/dynamic')
const { isSuccess, getData, getErrorMessage } = require('../../utils/response')
const { getUserAvatarUrl, getImageUrl } = require('../../utils/image')
const { formatDynamic } = require('../../utils/data-formatter')

Component({
  properties: {
    dynamic: {
      type: Object,
      value: {},
      observer: function(newVal) {
        if (newVal && newVal.id) {
          // 使用格式化函数确保数据被正确处理
          const formattedDynamic = formatDynamic(newVal);
          
          // 将格式化后的数据设置到 data 中
          this.setData({
            formattedDynamic: formattedDynamic
          })
          
          // 检查是否是作者
          if (formattedDynamic && formattedDynamic.user && isLoggedIn()) {
            const currentUser = getCurrentUser()
            this.setData({
              isAuthor: currentUser && currentUser.id === formattedDynamic.user.id
            })
          }
        }
      }
    }
  },

  data: {
    isAuthor: false,
    formattedDynamic: null
  },

  methods: {
    // 点击卡片跳转到详情页
    handleTap() {
      const { formattedDynamic } = this.data
      if (formattedDynamic && formattedDynamic.id) {
        wx.navigateTo({
          url: `/subpages/dynamic/detail/detail?id=${formattedDynamic.id}`
        })
      }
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

      const { formattedDynamic } = this.data
      const originalLiked = formattedDynamic.isLiked
      const originalCount = formattedDynamic.likeCount

      // 乐观更新UI
      this.setData({
        'formattedDynamic.isLiked': !originalLiked,
        'formattedDynamic.likeCount': originalLiked ? originalCount - 1 : originalCount + 1
      })

      try {
        const response = await likeDynamic(formattedDynamic.id)
        
        if (isSuccess(response)) {
          const data = getData(response)
          this.setData({
            'formattedDynamic.isLiked': data.liked,
            'formattedDynamic.likeCount': data.like_count
          })
        } else {
          // 失败时回滚
          this.setData({
            'formattedDynamic.isLiked': originalLiked,
            'formattedDynamic.likeCount': originalCount
          })
          wx.showToast({
            title: getErrorMessage(response),
            icon: 'none'
          })
        }
      } catch (error) {
        // 失败时回滚
        this.setData({
          'formattedDynamic.isLiked': originalLiked,
          'formattedDynamic.likeCount': originalCount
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
      const { formattedDynamic } = this.data
      const images = formattedDynamic.images

      wx.previewImage({
        current: images[index],
        urls: images
      })
    },

    // 点击关联内容
    handleRelatedContent(e) {
      e.stopPropagation()
      const { formattedDynamic } = this.data
      
      if (formattedDynamic.relatedType === 'blog' && formattedDynamic.relatedObject) {
        wx.navigateTo({
          url: `/subpages/blog/detail/detail?id=${formattedDynamic.relatedObject.id}`
        })
      } else if (formattedDynamic.relatedType === 'question' && formattedDynamic.relatedObject) {
        wx.navigateTo({
          url: `/subpages/qa/detail/detail?id=${formattedDynamic.relatedObject.id}`
        })
      } else if (formattedDynamic.relatedType === 'follow' && formattedDynamic.relatedObject) {
        wx.navigateTo({
          url: `/subpages/user/profile/profile?id=${formattedDynamic.relatedObject.id}`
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
              const response = await deleteDynamic(this.data.formattedDynamic.id)
              
              if (isSuccess(response)) {
                wx.hideLoading()
                wx.showToast({
                  title: '删除成功',
                  icon: 'success'
                })
                
                // 通知父组件刷新列表
                this.triggerEvent('delete', { id: this.data.formattedDynamic.id })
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
