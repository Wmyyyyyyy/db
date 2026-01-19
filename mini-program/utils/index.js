/**
 * 工具函数统一导出
 */

const request = require('./request')
const response = require('./response')
const auth = require('./auth')
const format = require('./format')

module.exports = {
  // 请求相关
  ...request,
  
  // 响应处理
  ...response,
  
  // 认证相关
  ...auth,
  
  // 格式化相关
  ...format
}
