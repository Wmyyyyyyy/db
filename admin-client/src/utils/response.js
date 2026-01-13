/**
 * API响应处理工具
 * 
 * 统一处理后端API响应格式
 * 后端响应格式：{code: 200, message: 'success', data: {...}}
 * Axios拦截器已返回response.data，所以这里直接处理
 */

/**
 * 检查响应是否成功
 * @param {Object} response - API响应对象
 * @returns {boolean}
 */
export function isSuccess(response) {
  return response && response.code >= 200 && response.code < 300
}

/**
 * 获取响应数据
 * @param {Object} response - API响应对象
 * @returns {any|null} 返回数据或null
 */
export function getData(response) {
  return isSuccess(response) ? response.data : null
}

/**
 * 获取分页数据
 * @param {Object} response - API响应对象
 * @returns {Object} 包含items和total的对象
 */
export function getPaginatedData(response) {
  if (!isSuccess(response)) {
    return {
      items: [],
      total: 0,
      page: 1,
      pageSize: 20,
      totalPages: 0,
    }
  }

  const data = response.data || {}
  return {
    items: data.items || [],
    total: data.total || 0,
    page: data.page || 1,
    pageSize: data.page_size || 20,
    totalPages: data.total_pages || 0,
  }
}

/**
 * 获取错误消息
 * @param {Object} response - API响应对象
 * @returns {string} 错误消息
 */
export function getErrorMessage(response) {
  if (!response) return '请求失败'
  return response.message || '操作失败'
}

/**
 * 检查响应是否为创建成功
 * @param {Object} response - API响应对象
 * @returns {boolean}
 */
export function isCreated(response) {
  return response && (response.code === 201 || response.code === 200)
}

/**
 * 从响应中获取新创建资源的ID
 * @param {Object} response - API响应对象
 * @returns {number|string|null}
 */
export function getCreatedId(response) {
  if (!isCreated(response)) return null
  return response.data?.id || null
}

/**
 * 处理列表响应的通用方法
 * @param {Object} response - API响应对象
 * @param {Object} state - 包含items和total的响应式状态对象
 * @param {Function} onError - 错误处理回调（可选）
 */
export function handleListResponse(response, state, onError) {
  if (isSuccess(response)) {
    const { items, total } = getPaginatedData(response)
    state.items = items
    state.total = total
  } else if (onError) {
    onError(getErrorMessage(response))
  }
}

/**
 * 处理详情响应的通用方法
 * @param {Object} response - API响应对象
 * @param {Object} state - 响应式状态对象
 * @param {Function} onError - 错误处理回调（可选）
 */
export function handleDetailResponse(response, state, onError) {
  if (isSuccess(response)) {
    Object.assign(state, getData(response))
  } else if (onError) {
    onError(getErrorMessage(response))
  }
}
