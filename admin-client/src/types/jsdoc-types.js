/**
 * @fileoverview 通用类型定义
 * 为整个项目提供 JSDoc 类型定义
 */

/**
 * API 响应基础结构
 * @typedef {Object} ApiResponse
 * @property {number} code - 响应码
 * @property {string} message - 响应消息
 * @property {*} data - 响应数据
 */

/**
 * 分页参数
 * @typedef {Object} PageParams
 * @property {number} page - 页码
 * @property {number} page_size - 每页数量
 */

/**
 * 分页响应数据
 * @typedef {Object} PaginatedResponse
 * @property {Array} items - 数据列表
 * @property {number} total - 总记录数
 * @property {number} page - 当前页码
 * @property {number} page_size - 每页数量
 * @property {number} total_pages - 总页数
 */

/**
 * 用户对象
 * @typedef {Object} User
 * @property {number} id - 用户 ID
 * @property {string} username - 用户名
 * @property {string} email - 邮箱
 * @property {string} [real_name] - 真实姓名
 * @property {string} [nickname] - 昵称
 * @property {string} role - 角色：admin | user
 * @property {string} status - 状态：active | disabled | deleted
 * @property {string} created_at - 创建时间
 * @property {string} [updated_at] - 更新时间
 */

/**
 * 博客文章对象
 * @typedef {Object} BlogPost
 * @property {number} id - 博客 ID
 * @property {string} title - 标题
 * @property {string} content - 内容
 * @property {string} status - 状态：published | draft | deleted
 * @property {number} author_id - 作者 ID
 * @property {User} [author] - 作者信息
 * @property {number} view_count - 浏览量
 * @property {number} comment_count - 评论数
 * @property {string} [published_at] - 发布时间
 * @property {string} created_at - 创建时间
 * @property {string} updated_at - 更新时间
 */

/**
 * 专栏对象
 * @typedef {Object} Column
 * @property {number} id - 专栏 ID
 * @property {string} name - 专栏名称
 * @property {string} [description] - 描述
 * @property {number} author_id - 作者 ID
 * @property {User} [author] - 作者信息
 * @property {number} post_count - 文章数
 * @property {number} subscriber_count - 订阅数
 * @property {boolean} is_recommended - 是否推荐
 * @property {string} created_at - 创建时间
 */

/**
 * 标签对象
 * @typedef {Object} Tag
 * @property {number} id - 标签 ID
 * @property {string} name - 标签名称
 * @property {number} usage_count - 使用次数
 * @property {string} created_at - 创建时间
 */

/**
 * 公告对象
 * @typedef {Object} Announcement
 * @property {number} id - 公告 ID
 * @property {string} title - 标题
 * @property {string} content - 内容
 * @property {string} type - 类型：notice | warning | important
 * @property {string} status - 状态：published | draft
 * @property {string} start_time - 开始时间
 * @property {string} end_time - 结束时间
 * @property {string} created_at - 创建时间
 */

/**
 * 举报对象
 * @typedef {Object} Report
 * @property {number} id - 举报 ID
 * @property {string} content_type - 举报类型
 * @property {number} target_id - 目标 ID
 * @property {string} reason - 举报原因
 * @property {string} status - 状态：pending | reviewing | resolved | rejected
 * @property {User} [reporter] - 举报人
 * @property {string} created_at - 创建时间
 */

/**
 * 反馈对象
 * @typedef {Object} Feedback
 * @property {number} id - 反馈 ID
 * @property {string} content - 反馈内容
 * @property {string} [contact] - 联系方式
 * @property {string} status - 状态：pending | processed | ignored
 * @property {string} created_at - 创建时间
 */

/**
 * 敏感词对象
 * @typedef {Object} SensitiveWord
 * @property {number} id - 敏感词 ID
 * @property {string} word - 敏感词
 * @property {string} type - 类型
 * @property {string} created_at - 创建时间
 */

/**
 * 通知对象
 * @typedef {Object} Notification
 * @property {number} id - 通知 ID
 * @property {number} user_id - 用户 ID
 * @property {string} type - 通知类型
 * @property {string} title - 标题
 * @property {string} content - 内容
 * @property {string} status - 状态：read | unread
 * @property {string} created_at - 创建时间
 */

/**
 * 系统日志对象
 * @typedef {Object} SystemLog
 * @property {number} id - 日志 ID
 * @property {string} type - 日志类型
 * @property {string} action - 操作
 * @property {number} [user_id] - 用户 ID
 * @property {string} [ip_address] - IP 地址
 * @property {Object} [details] - 详细信息
 * @property {string} created_at - 创建时间
 */

/**
 * 统计信息对象
 * @typedef {Object} Statistics
 * @property {number} total_users - 总用户数
 * @property {number} total_posts - 总文章数
 * @property {number} total_comments - 总评论数
 * @property {number} total_views - 总浏览量
 * @property {Object} growth_data - 增长数据
 */

/**
 * 筛选条件基础类型
 * @typedef {Object} BaseFilter
 * @property {string} [search] - 搜索关键词
 * @property {string} [status] - 状态筛选
 * @property {string} [start_date] - 开始日期
 * @property {string} [end_date] - 结束日期
 */

/**
 * 列表加载选项
 * @typedef {Object} ListLoadOptions
 * @property {Function} api - API 函数
 * @property {Object} [defaultFilter] - 默认筛选条件
 * @property {string} [loadingMessage] - 加载提示
 * @property {Function} [onError] - 错误回调
 */

/**
 * 操作结果
 * @typedef {Object} ActionResult
 * @property {boolean} success - 是否成功
 * @property {string} [message] - 消息
 * @property {*} [data] - 返回数据
 */

/**
 * 表单验证规则
 * @typedef {Object} FormRule
 * @property {boolean} [required] - 是否必填
 * @property {string} [message] - 验证失败消息
 * @property {string} [trigger] - 触发方式
 * @property {number} [min] - 最小长度
 * @property {number} [max] - 最大长度
 * @property {string} [pattern] - 正则表达式
 * @property {Function} [validator] - 自定义验证器
 */

/**
 * 表格列配置
 * @typedef {Object} TableColumn
 * @property {string} prop - 字段名
 * @property {string} label - 列标题
 * @property {string|number} [width] - 列宽
 * @property {string} [align] - 对齐方式
 * @property {boolean} [sortable] - 是否可排序
 * @property {Function} [formatter] - 格式化函数
 */

/**
 * 分页配置
 * @typedef {Object} PaginationConfig
 * @property {number} page - 当前页码
 * @property {number} page_size - 每页数量
 * @property {number} total - 总记录数
 */

/**
 * 排序配置
 * @typedef {Object} SortConfig
 * @property {string} field - 排序字段
 * @property {string} order - 排序方向：asc | desc
 */

/**
 * 导出所有类型
 */
export {
  ApiResponse,
  PaginatedResponse,
  User,
  BlogPost,
  Column,
  Tag,
  Announcement,
  Report,
  Feedback,
  SensitiveWord,
  Notification,
  SystemLog,
  Statistics,
  BaseFilter,
  ListLoadOptions,
  ActionResult,
  FormRule,
  TableColumn,
  PaginationConfig,
  SortConfig,
};
