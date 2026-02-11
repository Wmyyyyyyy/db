/**
 * Model层统一导出
 * 
 * 使用方式：
 * ```javascript
 * const { Blog, User, Column, Dynamic, Chat } = require('../../models/index')
 * 
 * // 或者单独导入
 * const Blog = require('../../models/blog')
 * const Chat = require('../../models/chat')
 * ```
 */

const Blog = require('./blog')
const User = require('./user')
const Column = require('./column')
const Dynamic = require('./dynamic')
const Chat = require('./chat')

module.exports = {
  Blog,
  User,
  Column,
  Dynamic,
  Chat
}
