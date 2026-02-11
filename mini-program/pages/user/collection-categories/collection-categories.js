// pages/user/collection-categories/collection-categories.js
const { request } = require('../../../utils/request')
const { isSuccess, getData, getErrorMessage } = require('../../../utils/response')

Page({
  data: {
    // 分类列表
    categories: [],
    
    // 加载状态
    loading: false,
    
    // 编辑模式
    editMode: false,
    
    // 当前编辑的分类
    editingCategory: null,
    
    // 显示添加/编辑对话框
    showDialog: false,
    dialogTitle: '',
    categoryName: '',
    categoryDescription: '',
    categoryColor: '#5a7d6e',
    
    // 预设颜色
    presetColors: [
      '#5a7d6e', // 禅意绿
      '#c9a961', // 雅致金
      '#6a8d9d', // 青蓝
      '#d97a6a', // 朱红
      '#8a8a7a', // 温润灰
      '#5a9d7a', // 翠绿
      '#d9a961', // 琥珀
      '#9a7d6e'  // 棕褐
    ]
  },

  onLoad() {
    this.loadCategories()
  },

  /**
   * 加载分类列表
   */
  async loadCategories() {
    if (this.data.loading) return

    this.setData({ loading: true })

    try {
      const response = await request({
        url: '/users/me/collection-categories/',
        method: 'GET'
      })

      if (isSuccess(response)) {
        const data = getData(response)
        this.setData({
          categories: data.items || []
        })
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('加载分类失败:', error)
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
    } finally {
      this.setData({ loading: false })
    }
  },

  /**
   * 显示添加分类对话框
   */
  showAddDialog() {
    this.setData({
      showDialog: true,
      dialogTitle: '添加分类',
      editingCategory: null,
      categoryName: '',
      categoryDescription: '',
      categoryColor: '#5a7d6e'
    })
  },

  /**
   * 显示编辑分类对话框
   */
  showEditDialog(e) {
    const category = e.currentTarget.dataset.category
    
    this.setData({
      showDialog: true,
      dialogTitle: '编辑分类',
      editingCategory: category,
      categoryName: category.name,
      categoryDescription: category.description || '',
      categoryColor: category.color || '#5a7d6e'
    })
  },

  /**
   * 关闭对话框
   */
  closeDialog() {
    this.setData({
      showDialog: false,
      editingCategory: null,
      categoryName: '',
      categoryDescription: '',
      categoryColor: '#5a7d6e'
    })
  },

  /**
   * 输入分类名称
   */
  onNameInput(e) {
    this.setData({
      categoryName: e.detail.value
    })
  },

  /**
   * 输入分类描述
   */
  onDescriptionInput(e) {
    this.setData({
      categoryDescription: e.detail.value
    })
  },

  /**
   * 选择颜色
   */
  selectColor(e) {
    const color = e.currentTarget.dataset.color
    this.setData({
      categoryColor: color
    })
  },

  /**
   * 保存分类
   */
  async saveCategory() {
    const { categoryName, categoryDescription, categoryColor, editingCategory } = this.data

    // 验证
    if (!categoryName.trim()) {
      wx.showToast({
        title: '请输入分类名称',
        icon: 'none'
      })
      return
    }

    wx.showLoading({ title: editingCategory ? '保存中...' : '创建中...' })

    try {
      const data = {
        name: categoryName.trim(),
        description: categoryDescription.trim(),
        color: categoryColor
      }

      let response
      if (editingCategory) {
        // 更新分类
        response = await request({
          url: `/users/me/collection-categories/${editingCategory.id}/`,
          method: 'PUT',
          data: data
        })
      } else {
        // 创建分类
        response = await request({
          url: '/users/me/collection-categories/',
          method: 'POST',
          data: data
        })
      }

      if (isSuccess(response)) {
        wx.showToast({
          title: editingCategory ? '保存成功' : '创建成功',
          icon: 'success'
        })

        // 关闭对话框
        this.closeDialog()

        // 重新加载列表
        this.loadCategories()
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('保存分类失败:', error)
      wx.showToast({
        title: '保存失败',
        icon: 'none'
      })
    } finally {
      wx.hideLoading()
    }
  },

  /**
   * 删除分类
   */
  deleteCategory(e) {
    const category = e.currentTarget.dataset.category

    wx.showModal({
      title: '确认删除',
      content: `确定要删除分类"${category.name}"吗？该分类下的收藏将移至"未分类"。`,
      confirmText: '删除',
      confirmColor: '#d97a6a',
      success: async (res) => {
        if (res.confirm) {
          await this.performDelete(category.id)
        }
      }
    })
  },

  /**
   * 执行删除
   */
  async performDelete(categoryId) {
    wx.showLoading({ title: '删除中...' })

    try {
      const response = await request({
        url: `/users/me/collection-categories/${categoryId}/`,
        method: 'DELETE'
      })

      if (isSuccess(response)) {
        wx.showToast({
          title: '删除成功',
          icon: 'success'
        })

        // 重新加载列表
        this.loadCategories()
      } else {
        wx.showToast({
          title: getErrorMessage(response),
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('删除分类失败:', error)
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
   * 查看分类下的收藏
   */
  viewCategoryCollections(e) {
    if (this.data.editMode) return

    const category = e.currentTarget.dataset.category
    wx.navigateTo({
      url: `/pages/user/collections/collections?category=${category.id}`
    })
  },

  /**
   * 下拉刷新
   */
  onPullDownRefresh() {
    this.loadCategories().then(() => {
      wx.stopPullDownRefresh()
    })
  }
})
