export function applyTemplateStyles(html, templateName) {
  if (!html) return html

  try {
    const tempDiv = document.createElement('div')
    tempDiv.innerHTML = html
    const templateClass = templateName

    tempDiv.querySelectorAll('h1, h2, h3, h4, h5, h6').forEach(el => {
      el.classList.add(`template-${templateClass}-heading`)
    })
    tempDiv.querySelectorAll('p').forEach(el => {
      el.classList.add(`template-${templateClass}-paragraph`)
    })
    tempDiv.querySelectorAll('blockquote').forEach(el => {
      el.classList.add(`template-${templateClass}-blockquote`)
    })
    tempDiv.querySelectorAll('pre').forEach(el => {
      el.classList.add(`template-${templateClass}-code`)
    })
    tempDiv.querySelectorAll('ul, ol').forEach(el => {
      el.classList.add(`template-${templateClass}-list`)
    })
    tempDiv.querySelectorAll('img').forEach(el => {
      el.classList.add(`template-${templateClass}-image`)
    })

    return tempDiv.innerHTML
  } catch (error) {
    console.error('[applyTemplateStyles] 应用模板样式失败:', error)
    // 如果应用样式失败，返回原始 HTML
    return html
  }
}
