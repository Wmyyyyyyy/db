const DEFAULT_SLUG_LENGTH = 60

function toNonEmptyString(value) {
  if (typeof value !== 'string') return ''
  return value.trim()
}

function sanitizeId(value) {
  if (value === null || value === undefined) return ''

  const numeric = Number.parseInt(String(value), 10)
  if (Number.isFinite(numeric) && numeric > 0) {
    return String(numeric)
  }

  return String(value).trim().replace(/[/?#]/g, '')
}

function pickFirstNonEmpty(values) {
  for (const value of values) {
    const normalized = toNonEmptyString(value)
    if (normalized) return normalized
  }
  return ''
}

export function toSlug(value, maxLength = DEFAULT_SLUG_LENGTH) {
  const source = toNonEmptyString(value)
  if (!source) return ''

  const slug = source
    .normalize('NFKC')
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()

  if (!slug) return ''
  if (slug.length <= maxLength) return slug
  return slug.slice(0, maxLength).replace(/-+$/g, '')
}

function buildNamedDetailLocation(name, id, slugText) {
  const normalizedId = sanitizeId(id)
  if (!normalizedId) return null

  const slug = toSlug(slugText)
  return {
    name,
    params: slug ? { id: normalizedId, slug } : { id: normalizedId },
  }
}

function buildDetailPath(basePath, location) {
  if (!location?.params?.id) return basePath

  const id = encodeURIComponent(String(location.params.id))
  const slug = location.params.slug
    ? `/${encodeURIComponent(String(location.params.slug))}`
    : ''
  return `${basePath}/${id}${slug}`
}

export function toBlogDetailLocation(blogOrId, fallbackTitle = '') {
  if (blogOrId && typeof blogOrId === 'object') {
    const blogId = blogOrId.id ?? blogOrId.blog_id ?? blogOrId.content_id ?? blogOrId.content?.id
    const title = pickFirstNonEmpty([
      fallbackTitle,
      blogOrId.slug,
      blogOrId.title,
      blogOrId.name,
      blogOrId.content?.title,
    ])
    return buildNamedDetailLocation('BlogDetail', blogId, title)
  }

  return buildNamedDetailLocation('BlogDetail', blogOrId, fallbackTitle)
}

export function toColumnDetailLocation(columnOrId, fallbackName = '') {
  if (columnOrId && typeof columnOrId === 'object') {
    const columnId =
      columnOrId.id ?? columnOrId.column_id ?? columnOrId.content_id ?? columnOrId.content?.id
    const name = pickFirstNonEmpty([
      fallbackName,
      columnOrId.slug,
      columnOrId.name,
      columnOrId.title,
      columnOrId.content?.name,
      columnOrId.content?.title,
    ])
    return buildNamedDetailLocation('ColumnDetail', columnId, name)
  }

  return buildNamedDetailLocation('ColumnDetail', columnOrId, fallbackName)
}

export function toDynamicDetailLocation(dynamicOrId, fallbackText = '') {
  if (dynamicOrId && typeof dynamicOrId === 'object') {
    const dynamicId = dynamicOrId.id ?? dynamicOrId.dynamic_id ?? dynamicOrId.content_id
    const text = pickFirstNonEmpty([
      fallbackText,
      dynamicOrId.slug,
      dynamicOrId.title,
      dynamicOrId.content,
      dynamicOrId.summary,
    ])
    return buildNamedDetailLocation('DynamicDetail', dynamicId, text)
  }

  return buildNamedDetailLocation('DynamicDetail', dynamicOrId, fallbackText)
}

export function toBlogPath(blogOrId, fallbackTitle = '') {
  return buildDetailPath('/blog', toBlogDetailLocation(blogOrId, fallbackTitle))
}

export function toColumnPath(columnOrId, fallbackName = '') {
  return buildDetailPath('/columns', toColumnDetailLocation(columnOrId, fallbackName))
}

export function toDynamicPath(dynamicOrId, fallbackText = '') {
  return buildDetailPath('/dynamics', toDynamicDetailLocation(dynamicOrId, fallbackText))
}
