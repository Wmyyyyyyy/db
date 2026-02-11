/**
 * API响应处理工具
 * 
 * 适配新的 request.js 拦截器逻辑
 * request.js 拦截器现在：
 * 1. 成功(code=200): 返回 response.data (数据载荷)
 * 2. 失败(code!=200): 返回 Promise.reject
 */

/**
 * 获取分页数据
 * @param {Object} data - 数据载荷 (包含 items, total 等)
 * @returns {Object} 包含items和total的对象
 */
export function getPaginatedData(data) {
  if (!data) {
    return {
      items: [],
      total: 0,
      page: 1,
      pageSize: 20,
      totalPages: 0,
    }
  }

  // 兼容直接返回数组的情况
  if (Array.isArray(data)) {
    return {
      items: data,
      total: data.length,
      page: 1,
      pageSize: data.length,
      totalPages: 1
    }
  }

  return {
    items: data.items || [],
    total: data.total || 0,
    page: data.page || 1,
    pageSize: data.page_size || 20,
    totalPages: data.total_pages || 0,
  }
}

/**
 * 从响应中获取新创建资源的ID
 * @param {Object} data - 数据载荷
 * @returns {number|string|null}
 */
export function getCreatedId(data) {
  return data?.id || null
}

/**
 * 处理列表响应的通用方法
 * @param {Object} data - 数据载荷
 * @param {Object} state - 包含items和total的响应式状态对象
 * @param {Function} onError - 错误处理回调（可选，通常不需要了）
 */
export function handleListResponse(data, state, onError) {
  try {
    const { items, total } = getPaginatedData(data)
    state.items = items
    state.total = total
  } catch (err) {
    console.error('Handle list response error:', err)
    if (onError) onError(err.message)
  }
}

/**
 * 处理详情响应的通用方法
 * @param {Object} data - 数据载荷
 * @param {Object} state - 响应式状态对象
 * @param {Function} onError - 错误处理回调（可选）
 */
export function handleDetailResponse(data, state, onError) {
  if (data) {
    Object.assign(state, data)
  } else if (onError) {
    onError('No data received')
  }
}
