/**
 * 数据格式化工具
 * 标准化不同API返回的数据格式，统一时间格式化、统计数据处理
 */

const { getUserAvatarUrl, getImageUrl } = require('./image')

// 导入统一的格式化工具
const { formatTime, formatLargeNumber } = require('./format')

/**
 * 格式化数字（兼容旧接口）
 * @param {Number} num - 数字
 * @param {String} type - 格式类型 (compact, full)
 * @returns {String} 格式化后的数字
 * @deprecated 请直接使用 format.js 中的 formatLargeNumber
 */
function formatNumber(num, type = 'compact') {
  if (typeof num !== 'number' || isNaN(num)) return '0'
  
  if (type === 'compact') {
    // 使用统一的格式化函数
    return formatLargeNumber(num)
  }
  
  return num.toString()
}

/**
 * 格式化用户信息
 * @param {Object} user - 用户对象
 * @returns {Object} 格式化后的用户信息
 */
function formatUser(user) {
  if (!user) {
    return {
      id: null,
      username: '未知用户',
      displayName: '未知用户',
      avatarUrl: getUserAvatarUrl(null),
      bio: '',
      isVerified: false
    }
  }
  
  return {
    id: user.id,
    username: user.username || '未知用户',
    displayName: user.display_name || user.username || '未知用户',
    avatarUrl: getUserAvatarUrl(user),
    bio: user.bio || user.description || '',
    isVerified: user.is_verified || false,
    role: user.role || 'user',
    followersCount: formatNumber(user.followers_count || 0),
    followingCount: formatNumber(user.following_count || 0),
    contentType: 'user',
    content_type: 'user'
  }
}

/**
 * 格式化博客数据
 * @param {Object} blog - 博客对象
 * @returns {Object} 格式化后的博客数据
 */
function formatBlog(blog) {
  if (!blog) return null
  
  // 保留所有原始字段，同时添加格式化后的字段
  return {
    ...blog,
    
    // 格式化后的字段（覆盖原始字段）
    title: blog.title || '无标题',
    summary: blog.summary || blog.excerpt || '',
    content: blog.content_html || blog.content || '',
    contentMarkdown: blog.content_markdown || '',
    coverImage: getImageUrl(blog.cover_image),
    author: formatUser(blog.author || blog.user),
    tags: blog.tags || [],
    category: blog.category || null,
    
    // 统计数据
    viewCount: formatNumber(blog.view_count || 0),
    likeCount: formatNumber(blog.like_count || 0),
    commentCount: formatNumber(blog.comment_count || 0),
    collectCount: formatNumber(blog.collect_count || 0),
    
    // 交互状态
    isLiked: blog.is_liked || false,
    isCollected: blog.is_collected || false,
    isFollowing: blog.is_following || false,
    
    // 时间信息
    createdAt: blog.created_at,
    updatedAt: blog.updated_at,
    publishedAt: blog.published_at,
    createdTime: formatTime(blog.created_at),
    updatedTime: formatTime(blog.updated_at),
    
    // 状态
    status: blog.status || 'published',
    isPublished: blog.status === 'published',
    
    // 内容类型标识
    contentType: 'blog',
    content_type: 'blog',
    
    // 唯一键（使用稳定的ID，避免重复渲染）
    uniqueKey: `blog_${blog.id}`
  }
}

/**
 * 格式化问答数据
 * @param {Object} question - 问题对象
 * @returns {Object} 格式化后的问题数据
 */
function formatQuestion(question) {
  if (!question) return null
  
  // 保留所有原始字段，同时添加格式化后的字段
  return {
    ...question,
    
    // 格式化后的字段（覆盖原始字段）
    title: question.title || '无标题',
    content: question.content_html || question.content || '',
    contentMarkdown: question.content_markdown || '',
    author: formatUser(question.author || question.user),
    tags: question.tags || [],
    
    // 统计数据
    viewCount: formatNumber(question.view_count || 0),
    likeCount: formatNumber(question.like_count || 0),
    answerCount: formatNumber(question.answer_count || question.answers_count || 0),
    followCount: formatNumber(question.follow_count || 0),
    
    // 交互状态
    isLiked: question.is_liked || false,
    isFollowed: question.is_followed || false,
    
    // 问答特有字段
    hasAcceptedAnswer: question.has_accepted_answer || false,
    acceptedAnswerId: question.accepted_answer_id || null,
    bounty: question.bounty || 0,
    
    // 时间信息
    createdAt: question.created_at,
    updatedAt: question.updated_at,
    createdTime: formatTime(question.created_at),
    updatedTime: formatTime(question.updated_at),
    
    // 状态
    status: question.status || 'active',
    isActive: question.status === 'active',
    
    // 内容类型标识
    contentType: 'question',
    content_type: 'question',
    
    // 唯一键（使用稳定的ID，避免重复渲染）
    uniqueKey: `question_${question.id}`
  }
}

/**
 * 格式化专栏数据
 * @param {Object} column - 专栏对象
 * @returns {Object} 格式化后的专栏数据
 */
function formatColumn(column) {
  if (!column) return null
  
  // 保留所有原始字段，同时添加格式化后的字段
  return {
    ...column,
    
    // 格式化后的字段（覆盖原始字段）
    name: column.name || column.title || '无标题',
    title: column.name || column.title || '无标题',
    description: column.description || column.summary || '',
    coverImage: getImageUrl(column.cover_image),
    creator: formatUser(column.creator || column.author || column.user),
    
    // 统计数据
    subscriberCount: formatNumber(column.subscriber_count || column.subscribers_count || 0),
    postCount: formatNumber(column.post_count || column.posts_count || 0),
    viewCount: formatNumber(column.view_count || 0),
    
    // 交互状态
    isSubscribed: column.is_subscribed || false,
    
    // 专栏特有字段
    category: column.category || null,
    isPublic: column.is_public !== false,
    
    // 时间信息
    createdAt: column.created_at,
    updatedAt: column.updated_at,
    createdTime: formatTime(column.created_at),
    updatedTime: formatTime(column.updated_at),
    
    // 状态
    status: column.status || 'active',
    isActive: column.status === 'active',
    
    // 内容类型标识
    contentType: 'column',
    content_type: 'column',
    
    // 唯一键（使用稳定的ID，避免重复渲染）
    uniqueKey: `column_${column.id}`
  }
}

/**
 * 格式化动态数据
 * @param {Object} dynamic - 动态对象
 * @returns {Object} 格式化后的动态数据
 */
function formatDynamic(dynamic) {
  if (!dynamic) return null
  
  // 保留所有原始字段，同时添加格式化后的字段
  return {
    ...dynamic,
    
    // 格式化后的字段（覆盖原始字段）
    content: dynamic.content || '',
    images: dynamic.images || [],
    user: formatUser(dynamic.user),
    
    // 关联内容
    relatedObject: dynamic.related_object || null,
    relatedType: dynamic.related_type || null,
    relatedId: dynamic.related_id || null,
    
    // 统计数据
    viewCount: formatNumber(dynamic.view_count || 0),
    likeCount: formatNumber(dynamic.like_count || 0),
    commentCount: formatNumber(dynamic.comment_count || 0),
    shareCount: formatNumber(dynamic.share_count || 0),
    
    // 交互状态
    isLiked: dynamic.is_liked || false,
    
    // 时间信息
    createdAt: dynamic.created_at,
    updatedAt: dynamic.updated_at,
    createdTime: formatTime(dynamic.created_at),
    updatedTime: formatTime(dynamic.updated_at),
    
    // 状态
    status: dynamic.status || 'active',
    isActive: dynamic.status === 'active',
    
    // 内容类型标识
    contentType: 'dynamic',
    content_type: 'dynamic',
    
    // 唯一键（使用稳定的ID，避免重复渲染）
    uniqueKey: `dynamic_${dynamic.id}`
  }
}

/**
 * 格式化评论数据
 * @param {Object} comment - 评论对象
 * @returns {Object} 格式化后的评论数据
 */
function formatComment(comment) {
  if (!comment) return null
  
  return {
    id: comment.id,
    content: comment.content || '',
    user: formatUser(comment.user),
    
    // 统计数据
    likeCount: formatNumber(comment.like_count || 0),
    replyCount: formatNumber(comment.reply_count || 0),
    
    // 交互状态
    isLiked: comment.is_liked || false,
    
    // 评论特有字段
    parentId: comment.parent_id || null,
    isReply: !!comment.parent_id,
    
    // 时间信息
    createdAt: comment.created_at,
    updatedAt: comment.updated_at,
    createdTime: formatTime(comment.created_at),
    updatedTime: formatTime(comment.updated_at),
    
    // 状态
    status: comment.status || 'active',
    isActive: comment.status === 'active',
    
    // 内容类型标识
    contentType: 'comment',
    content_type: 'comment',
    
    // 唯一键（使用稳定的ID，避免重复渲染）
    uniqueKey: `comment_${comment.id}`
  }
}

/**
 * 根据内容类型自动格式化数据
 * @param {Object} item - 原始数据对象
 * @param {String} type - 内容类型（可选，会自动推断）
 * @returns {Object} 格式化后的数据
 */
function formatItem(item, type = null) {
  if (!item) return null
  
  // 自动推断类型
  if (!type) {
    type = item.content_type || item.type
    
    if (!type) {
      // 根据字段特征推断类型
      if (item.content_markdown || (item.title && item.author)) {
        type = 'blog'
      } else if (item.answer_count !== undefined || item.answers_count !== undefined) {
        type = 'question'
      } else if (item.subscriber_count !== undefined || item.posts_count !== undefined) {
        type = 'column'
      } else if (item.images || (item.content && !item.title)) {
        type = 'dynamic'
      } else if (item.username || item.email) {
        type = 'user'
      } else if (item.parent_id !== undefined) {
        type = 'comment'
      }
    }
  }
  
  // 根据类型格式化
  switch (type) {
    case 'blog':
      return formatBlog(item)
    case 'question':
      return formatQuestion(item)
    case 'column':
      return formatColumn(item)
    case 'dynamic':
      return formatDynamic(item)
    case 'comment':
      return formatComment(item)
    case 'user':
      return formatUser(item)
    default:
      console.warn('formatItem: 未知的内容类型', type)
      return item
  }
}

/**
 * 批量格式化数据
 * @param {Array} items - 数据数组
 * @param {String} type - 内容类型（可选）
 * @returns {Array} 格式化后的数据数组
 */
function formatItems(items, type = null) {
  if (!Array.isArray(items)) return []
  
  return items.map(item => formatItem(item, type)).filter(Boolean)
}

/**
 * 格式化分页响应数据
 * @param {Object} response - API响应数据
 * @param {String} type - 内容类型（可选）
 * @returns {Object} 格式化后的分页数据
 */
function formatPaginatedResponse(response, type = null) {
  if (!response || !response.data) {
    return {
      items: [],
      total: 0,
      page: 1,
      pageSize: 20,
      totalPages: 0,
      hasMore: false
    }
  }
  
  const data = response.data
  
  // 处理不同的响应格式
  let items = []
  if (data.items) {
    items = data.items
  } else if (Array.isArray(data)) {
    items = data
  }
  
  const formattedItems = formatItems(items, type)
  
  return {
    items: formattedItems,
    total: data.total || items.length,
    page: data.page || 1,
    pageSize: data.page_size || data.pageSize || 20,
    totalPages: data.total_pages || data.totalPages || Math.ceil((data.total || items.length) / (data.page_size || 20)),
    hasMore: data.has_more !== undefined ? data.has_more : (formattedItems.length < (data.total || items.length))
  }
}

/**
 * 格式化统计数据
 * @param {Object} stats - 统计数据对象
 * @returns {Object} 格式化后的统计数据
 */
function formatStats(stats) {
  if (!stats) return {}
  
  const formatted = {}
  
  Object.keys(stats).forEach(key => {
    const value = stats[key]
    if (typeof value === 'number') {
      formatted[key] = formatNumber(value)
      formatted[`${key}Raw`] = value
    } else {
      formatted[key] = value
    }
  })
  
  return formatted
}

module.exports = {
  formatNumber, // 保留兼容性，但建议使用 format.js
  formatUser,
  formatBlog,
  formatQuestion,
  formatColumn,
  formatDynamic,
  formatComment,
  formatItem,
  formatItems,
  formatPaginatedResponse,
  formatStats
}