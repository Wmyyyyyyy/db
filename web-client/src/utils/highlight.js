/**
 * 搜索关键词高亮工具
 */

/**
 * 高亮文本中的关键词
 * @param {string} text - 原始文本
 * @param {string} keyword - 搜索关键词
 * @param {number} maxLength - 最大长度
 * @returns {string} 高亮后的HTML
 */
export function highlightKeyword(text, keyword, maxLength = 200) {
  if (!text || !keyword) return text
  
  // 转义特殊字符
  const escapedKeyword = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  
  // 创建正则表达式（不区分大小写）
  const regex = new RegExp(`(${escapedKeyword})`, 'gi')
  
  // 查找关键词位置
  const match = text.match(regex)
  if (!match) {
    // 如果没有匹配，返回截断的文本
    return text.length > maxLength ? text.substring(0, maxLength) + '...' : text
  }
  
  // 获取关键词周围的文本
  const index = text.toLowerCase().indexOf(keyword.toLowerCase())
  const start = Math.max(0, index - 50)
  const end = Math.min(text.length, index + keyword.length + 150)
  
  let snippet = text.substring(start, end)
  if (start > 0) snippet = '...' + snippet
  if (end < text.length) snippet = snippet + '...'
  
  // 高亮关键词
  return snippet.replace(regex, '<mark class="search-highlight">$1</mark>')
}

/**
 * 在搜索建议中高亮匹配部分
 * @param {string} text - 建议文本
 * @param {string} keyword - 输入的关键词
 * @returns {string} 高亮后的HTML
 */
export function highlightSuggestion(text, keyword) {
  if (!text || !keyword) return text
  
  const escapedKeyword = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const regex = new RegExp(`(${escapedKeyword})`, 'gi')
  
  return text.replace(regex, '<strong class="suggestion-highlight">$1</strong>')
}
