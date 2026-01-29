/**
 * 统一导航工具
 * 封装页面跳转逻辑，提供统一的详情页路由处理
 */

/**
 * 跳转到详情页
 * @param {String} type - 内容类型 (blog, question, column, dynamic, user)
 * @param {Number|String} id - 内容ID
 * @param {Object} data - 额外数据（可选）
 * @param {Object} options - 跳转选项（可选）
 */
function navigateToDetail(type, id, data = {}, options = {}) {
  if (!type || !id) {
    console.error('navigateToDetail: type和id不能为空')
    return
  }

  // 构建路由映射
  const routeMap = {
    blog: '/subpages/blog/detail/detail',
    question: '/subpages/qa/detail/detail',
    column: '/subpages/column/detail/detail',
    dynamic: '/subpages/dynamic/detail/detail',
    user: '/subpages/user/profile/profile'
  }

  const basePath = routeMap[type]
  if (!basePath) {
    console.error(`navigateToDetail: 不支持的类型 ${type}`)
    return
  }

  // 构建查询参数
  const params = []
  params.push(`id=${encodeURIComponent(id.toString())}`)

  // 添加额外参数
  Object.keys(data).forEach(key => {
    if (data[key] !== undefined && data[key] !== null) {
      params.push(`${encodeURIComponent(key)}=${encodeURIComponent(data[key].toString())}`)
    }
  })

  const url = `${basePath}?${params.join('&')}`

  // 执行跳转
  const navigateMethod = options.redirect ? wx.redirectTo : wx.navigateTo

  navigateMethod({
    url,
    success: options.success,
    fail: (error) => {
      console.error('页面跳转失败:', error)
      if (options.fail) {
        options.fail(error)
      } else {
        wx.showToast({
          title: '页面跳转失败',
          icon: 'none'
        })
      }
    }
  })
}

/**
 * 跳转到博客详情页
 * @param {Number|String} blogId - 博客ID
 * @param {Object} data - 额外数据
 * @param {Object} options - 跳转选项
 */
function navigateToBlogDetail(blogId, data = {}, options = {}) {
  navigateToDetail('blog', blogId, data, options)
}

/**
 * 跳转到问答详情页
 * @param {Number|String} questionId - 问题ID
 * @param {Object} data - 额外数据
 * @param {Object} options - 跳转选项
 */
function navigateToQuestionDetail(questionId, data = {}, options = {}) {
  navigateToDetail('question', questionId, data, options)
}

/**
 * 跳转到专栏详情页
 * @param {Number|String} columnId - 专栏ID
 * @param {Object} data - 额外数据
 * @param {Object} options - 跳转选项
 */
function navigateToColumnDetail(columnId, data = {}, options = {}) {
  navigateToDetail('column', columnId, data, options)
}

/**
 * 跳转到动态详情页
 * @param {Number|String} dynamicId - 动态ID
 * @param {Object} data - 额外数据
 * @param {Object} options - 跳转选项
 */
function navigateToDynamicDetail(dynamicId, data = {}, options = {}) {
  navigateToDetail('dynamic', dynamicId, data, options)
}

/**
 * 跳转到用户主页
 * @param {Number|String} userId - 用户ID
 * @param {Object} data - 额外数据
 * @param {Object} options - 跳转选项
 */
function navigateToUserProfile(userId, data = {}, options = {}) {
  navigateToDetail('user', userId, data, options)
}

/**
 * 根据内容对象自动跳转到对应详情页
 * @param {Object} item - 内容对象
 * @param {Object} options - 跳转选项
 */
function navigateToItemDetail(item, options = {}) {
  if (!item || !item.id) {
    console.error('navigateToItemDetail: item或item.id不能为空')
    return
  }

  // 确定内容类型
  let type = item.content_type || item.type

  // 如果没有明确的类型，尝试从对象结构推断
  if (!type) {
    if (item.content_markdown || item.title) {
      type = 'blog'
    } else if (item.question || item.answers_count !== undefined) {
      type = 'question'
    } else if (item.description && item.posts_count !== undefined) {
      type = 'column'
    } else if (item.content || item.images) {
      type = 'dynamic'
    } else if (item.username || item.email) {
      type = 'user'
    }
  }

  if (!type) {
    console.error('navigateToItemDetail: 无法确定内容类型')
    return
  }

  navigateToDetail(type, item.id, {}, options)
}

/**
 * 返回上一页
 * @param {Number} delta - 返回层数，默认1
 */
function navigateBack(delta = 1) {
  wx.navigateBack({
    delta,
    fail: () => {
      // 如果返回失败（比如没有上一页），跳转到首页
      wx.switchTab({
        url: '/pages/index/index'
      })
    }
  })
}

/**
 * 跳转到首页
 */
function navigateToHome() {
  wx.switchTab({
    url: '/pages/index/index'
  })
}

/**
 * 跳转到搜索页
 * @param {String} keyword - 搜索关键词（可选）
 * @param {String} type - 搜索类型（可选）
 */
function navigateToSearch(keyword = '', type = '') {
  let url = '/pages/search/search'

  const params = []
  if (keyword) params.push(`q=${encodeURIComponent(keyword)}`)
  if (type) params.push(`type=${encodeURIComponent(type)}`)

  if (params.length > 0) {
    url += `?${params.join('&')}`
  }

  wx.navigateTo({ url })
}

/**
 * 跳转到登录页
 */
function navigateToLogin() {
  wx.navigateTo({
    url: '/pages/auth/login/login'
  })
}

/**
 * 跳转到发布页
 * @param {String} type - 发布类型 (blog, question, dynamic)
 */
function navigateToPublish(type = 'blog') {
  const routeMap = {
    blog: '/subpages/blog/publish/publish',
    question: '/subpages/qa/publish/publish',
    dynamic: '/subpages/dynamic/publish/publish'
  }

  const url = routeMap[type]
  if (!url) {
    console.error(`navigateToPublish: 不支持的发布类型 ${type}`)
    return
  }

  wx.navigateTo({ url })
}

/**
 * 预加载页面
 * @param {String} type - 内容类型
 * @param {Number|String} id - 内容ID
 */
function preloadPage(type, id) {
  const routeMap = {
    blog: '/subpages/blog/detail/detail',
    question: '/subpages/qa/detail/detail',
    column: '/subpages/column/detail/detail',
    dynamic: '/subpages/dynamic/detail/detail',
    user: '/subpages/user/profile/profile'
  }

  const url = routeMap[type]
  if (!url) {
    return
  }

  wx.preloadPage({
    url: `${url}?id=${id}`
  })
}

/**
 * 获取当前页面路径
 */
function getCurrentPagePath() {
  const pages = getCurrentPages()
  if (pages.length > 0) {
    const currentPage = pages[pages.length - 1]
    return currentPage.route
  }
  return ''
}

/**
 * 检查是否为详情页
 */
function isDetailPage() {
  const currentPath = getCurrentPagePath()
  return currentPath.includes('/detail/detail')
}

/**
 * 分享配置生成器
 * @param {Object} item - 内容对象
 * @returns {Object} 分享配置
 */
function generateShareConfig(item) {
  if (!item) {
    return {
      title: '静心启慧 - 传统文化社区',
      path: '/pages/index/index'
    }
  }

  const type = item.content_type || item.type || 'blog'
  const title = item.title || item.name || `${item.user?.username || '用户'}的${getTypeDisplayName(type)}`
  const path = getDetailPath(type, item.id)

  let imageUrl = ''
  if (item.cover_image) {
    imageUrl = item.cover_image
  } else if (item.images && item.images.length > 0) {
    imageUrl = item.images[0]
  } else if (item.user?.avatar) {
    imageUrl = item.user.avatar
  }

  return {
    title,
    path,
    imageUrl
  }
}

/**
 * 获取详情页路径
 * @param {String} type - 内容类型
 * @param {Number|String} id - 内容ID
 * @returns {String} 详情页路径
 */
function getDetailPath(type, id) {
  const routeMap = {
    blog: '/subpages/blog/detail/detail',
    question: '/subpages/qa/detail/detail',
    column: '/subpages/column/detail/detail',
    dynamic: '/subpages/dynamic/detail/detail',
    user: '/subpages/user/profile/profile'
  }

  const basePath = routeMap[type] || '/pages/index/index'
  return `${basePath}?id=${id}`
}

/**
 * 获取类型显示名称
 * @param {String} type - 内容类型
 * @returns {String} 显示名称
 */
function getTypeDisplayName(type) {
  const nameMap = {
    blog: '博客',
    question: '问题',
    column: '专栏',
    dynamic: '动态',
    user: '用户'
  }

  return nameMap[type] || '内容'
}

/**
 * 获取当前页面完整URL（包含参数）
 * @returns {String} 完整URL
 */
function getCurrentPageUrl() {
  const pages = getCurrentPages()
  if (pages.length === 0) return ''
  const currentPage = pages[pages.length - 1]
  const url = currentPage.route
  const options = currentPage.options

  let urlWithArgs = `/${url}`
  const args = []
  Object.keys(options).forEach(key => {
    args.push(`${key}=${options[key]}`)
  })

  if (args.length > 0) {
    urlWithArgs += `?${args.join('&')}`
  }

  return urlWithArgs
}

module.exports = {
  navigateToDetail,
  navigateToBlogDetail,
  navigateToQuestionDetail,
  navigateToColumnDetail,
  navigateToDynamicDetail,
  navigateToUserProfile,
  navigateToItemDetail,
  navigateBack,
  navigateToHome,
  navigateToSearch,
  navigateToLogin,
  navigateToPublish,
  preloadPage,
  getCurrentPagePath,
  isDetailPage,
  generateShareConfig,
  getDetailPath,
  getTypeDisplayName,
  getCurrentPageUrl
}