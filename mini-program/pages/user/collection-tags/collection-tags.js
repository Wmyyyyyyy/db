// pages/user/collection-tags/collection-tags.js
const { request } = require('../../../utils/request')
const { isSuccess, getData, getErrorMessage } = require('../../../utils/response')

Page({
  data: {
    // 标签列表
    tags: [],
    
    // 加载状态
    loading: false,
    
    // 编辑模式
    editMode: false,
    
    // 当前编辑的标签
    editingTag: null,
    
    // 显示添加/编辑对话框
    showDialog: false,
    dialogTitle: '',
    tagName: '',
    tagColor: '#5a7d6e',
    
    // 预设颜色
    presetColors: [
      '#5a7d6e', // 禅意绿
      '#c9a961', // 雅致金
      '#6a8d9d', // 青蓝
      '#d97a6a', // 朱红
      '#8a8a7a', // 温润灰
      '#5a9d7a', // 翠绿
      '#d9a961', // 琥珀
      '#9a7d6e', // 棕褐
      '#7a8d9d', // 灰蓝
      '#9d7a8a', // 紫灰
      '#7d9a6e', // 草绿
      '#9d8a6e'  // 土黄
    ]
  },

  onLoad() {
    this.loadTags()
  },

  /**
   * 加载标签列表
   */
  async loadTags() {
    if (this.data.loading) return

    this.setData({ loading: true })

    try {
      const response = await request({
        url: '/users/me/collection-tags/',
        method: 'GET'
      })

      if (isSuccess(response)) {
        const data = getData(response)
        this.setData({
          tags: data.items || []
        })
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('加载标签失败:', error)
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
    } finally {
      this.setData({ loading: false })
    }
  },

  /**
   * 显示添加标签对话框
   */
  showAddDialog() {
    this.setData({
      showDialog: true,
      dialogTitle: '添加标签',
      editingTag: null,
      tagName: '',
      tagColor: '#5a7d6e'
    })
  },

  /**
   * 显示编辑标签对话框
   */
  showEditDialog(e) {
    const tag = e.currentTarget.dataset.tag
    
    this.setData({
      showDialog: true,
      dialogTitle: '编辑标签',
      editingTag: tag,
      tagName: tag.name,
      tagColor: tag.color || '#5a7d6e'
    })
  },

  /**
   * 关闭对话框
   */
  closeDialog() {
    this.setData({
      showDialog: false,
      editingTag: null,
      tagName: '',
      tagColor: '#5a7d6e'
    })
  },

  /**
   * 输入标签名称
   */
  onNameInput(e) {
    this.setData({
      tagName: e.detail.value
    })
  },

  /**
   * 选择颜色
   */
  selectColor(e) {
    const color = e.currentTarget.dataset.color
    this.setData({
      tagColor: color
    })
  },

  /**
   * 保存标签
   */
  async saveTag() {
    const { tagName, tagColor, editingTag } = this.data

    // 验证
    if (!tagName.trim()) {
      wx.showToast({
        title: '请输入标签名称',
        icon: 'none'
      })
      return
    }

    wx.showLoading({ title: editingTag ? '保存中...' : '创建中...' })

    try {
      const data = {
        name: tagName.trim(),
        color: tagColor
      }

      let response
      if (editingTag) {
        // 更新标签
        response = await request({
          url: `/users/me/collection-tags/${editingTag.id}/`,
          method: 'PUT',
          data: data
        })
      } else {
        // 创建标签
        response = await request({
          url: '/users/me/collection-tags/',
          method: 'POST',
          data: data
        })
      }

      if (isSuccess(response)) {
        wx.showToast({
          title: editingTag ? '保存成功' : '创建成功',
          icon: 'success'
        })

        // 关闭对话框
        this.closeDialog()

        // 重新加载列表
        this.loadTags()
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('保存标签失败:', error)
      wx.showToast({
        title: '保存失败',
        icon: 'none'
      })
    } finally {
      wx.hideLoading()
    }
  },

  /**
   * 删除标签
   */
  deleteTag(e) {
    const tag = e.currentTarget.dataset.tag

    wx.showModal({
      title: '确认删除',
      content: `确定要删除标签"${tag.name}"吗？该标签将从所有收藏中移除。`,
      confirmText: '删除',
      confirmColor: '#d97a6a',
      success: async (res) => {
        if (res.confirm) {
          await this.performDelete(tag.id)
        }
      }
    })
  },

  /**
   * 执行删除
   */
  async performDelete(tagId) {
    wx.showLoading({ title: '删除中...' })

    try {
      const response = await request({
        url: `/users/me/collection-tags/${tagId}/`,
        method: 'DELETE'
      })

      if (isSuccess(response)) {
        wx.showToast({
          title: '删除成功',
          icon: 'success'
        })

        // 重新加载列表
        this.loadTags()
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('删除标签失败:', error)
      wx.showToast({
        title: '删除失败',
        icon: 'none'
      })
    } finally {
      wx.hideLoading()
    }
  },

  /**
   * 切换编辑模式
   */
  toggleEditMode() {
    this.setData({
      editMode: !this.data.editMode
    })
  },

  /**
   * 查看标签下的收藏
   */
  viewTagCollections(e) {
    if (this.data.editMode) return

    const tag = e.currentTarget.dataset.tag
    wx.navigateTo({
      url: `/pages/user/collections/collections?tag=${tag.id}`
    })
  },

  /**
   * 下拉刷新
   */
  onPullDownRefresh() {
    this.loadTags().then(() => {
      wx.stopPullDownRefresh()
    })
  }
})
