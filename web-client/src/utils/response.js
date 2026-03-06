/**
 * Shared helpers for normalized API responses.
 */

export function isSuccess(response) {
  return response && response.code >= 200 && response.code < 300
}

export function getData(response) {
  return isSuccess(response) ? response.data : null
}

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

function unwrapResponsePayload(response) {
  if (!response) return null
  return response.response?.data || response.data || response
}

function isPlainObject(value) {
  return Object.prototype.toString.call(value) === '[object Object]'
}

function normalizeMessageValue(value) {
  if (typeof value === 'string') return value

  if (Array.isArray(value)) {
    return value
      .map(item => normalizeMessageValue(item))
      .filter(Boolean)
      .join('; ')
  }

  return ''
}

function shouldIgnoreValidationKey(key) {
  return ['code', 'status', 'data', 'message'].includes(key)
}

function collectValidationEntries(value, path, fieldErrors, generalMessages) {
  if (typeof value === 'string') {
    if (path) {
      fieldErrors[path] = value
    } else {
      generalMessages.push(value)
    }
    return
  }

  if (Array.isArray(value)) {
    const message = normalizeMessageValue(value)
    if (!message) return

    if (path) {
      fieldErrors[path] = message
    } else {
      generalMessages.push(message)
    }
    return
  }

  if (!isPlainObject(value)) return

  Object.entries(value).forEach(([key, nestedValue]) => {
    if (shouldIgnoreValidationKey(key)) return

    if (key === 'non_field_errors' || key === 'detail') {
      collectValidationEntries(nestedValue, '', fieldErrors, generalMessages)
      return
    }

    const nextPath = path ? `${path}.${key}` : key
    collectValidationEntries(nestedValue, nextPath, fieldErrors, generalMessages)
  })
}

export function normalizeValidationError(response) {
  const payload = unwrapResponsePayload(response)
  if (!payload) {
    return {
      message: '',
      fieldErrors: {},
      generalMessages: [],
      hasFieldErrors: false,
    }
  }

  const validationSource = isPlainObject(payload?.errors) ? payload.errors : payload
  const fieldErrors = {}
  const generalMessages = []

  collectValidationEntries(validationSource, '', fieldErrors, generalMessages)

  const message =
    normalizeMessageValue(payload?.message) ||
    normalizeMessageValue(payload?.detail) ||
    generalMessages[0] ||
    Object.values(fieldErrors)[0] ||
    ''

  return {
    message,
    fieldErrors,
    generalMessages,
    hasFieldErrors: Object.keys(fieldErrors).length > 0,
  }
}

export function getErrorMessage(response) {
  if (!response) return '请求失败'

  const normalized = normalizeValidationError(response)
  return normalized.message || response.message || '操作失败'
}

export function isCreated(response) {
  return response && (response.code === 201 || response.code === 200)
}

export function getCreatedId(response) {
  if (!isCreated(response)) return null
  return response.data?.id || null
}

export function handleListResponse(response, state, onError) {
  if (isSuccess(response)) {
    const { items, total } = getPaginatedData(response)
    state.items = items
    state.total = total
  } else if (onError) {
    onError(getErrorMessage(response))
  }
}

export function handleDetailResponse(response, state, onError) {
  if (isSuccess(response)) {
    Object.assign(state, getData(response))
  } else if (onError) {
    onError(getErrorMessage(response))
  }
}
