/**
 * 响应处理工具
 * 统一处理API响应数据
 */

/**
 * 检查响应是否成功
 * @param {Object} response - API响应对象
 * @returns {Boolean} 是否成功
 */
function isSuccess(response) {
  return response && response.code >= 200 && response.code < 300
}

/**
 * 获取响应数据
 * @param {Object} response - API响应对象
 * @returns {*} 响应数据
 */
function getData(response) {
  return response && response.data ? response.data : null
}

/**
 * 获取错误信息
 * @param {Object} response - API响应对象
 * @returns {String} 错误信息
 */
function getErrorMessage(response) {
  return response && response.message ? response.message : '操作失败'
}

/**
 * 获取字段错误
 * @param {Object} response - API响应对象
 * @returns {Object} 字段错误对象
 */
function getFieldErrors(response) {
  return response && response.errors ? response.errors : {}
}

/**
 * 处理分页数据
 * @param {Object} response - API响应对象
 * @returns {Object} 分页数据对象 {items, total, page, pageSize, totalPages}
 */
function getPaginationData(response) {
  if (!isSuccess(response)) {
    return {
      items: [],
      total: 0,
      page: 1,
      pageSize: 20,
      totalPages: 0
    }
  }
  
  const data = getData(response)
  return {
    items: data.items || [],
    total: data.total || 0,
    page: data.page || 1,
    pageSize: data.page_size || 20,
    totalPages: data.total_pages || 0
  }
}

module.exports = {
  isSuccess,
  getData,
  getErrorMessage,
  getFieldErrors,
  getPaginationData
}
