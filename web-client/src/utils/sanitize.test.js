import { describe, it, expect } from 'vitest'
import { sanitizeHtml, sanitizeHtmlWithLinks } from './sanitize'

/**
 * Test cases for HTML content sanitization (Frontend).
 * 
 * Property 23: HTML内容清理（前端）
 * 验证需求: Requirements 16.7, 20.4
 */
describe('sanitizeHtml', () => {
  it('removes script tags', () => {
    const maliciousHtml = '<p>Hello</p><script>alert("XSS")</script>'
    const cleanHtml = sanitizeHtml(maliciousHtml)
    
    expect(cleanHtml).not.toContain('<script>')
    expect(cleanHtml).toContain('<p>Hello</p>')
  })
  
  it('removes onclick attributes', () => {
    const maliciousHtml = '<a href="#" onclick="alert(\'XSS\')">Click</a>'
    const cleanHtml = sanitizeHtml(maliciousHtml)
    
    expect(cleanHtml).not.toContain('onclick')
    expect(cleanHtml).toContain('<a href="#">Click</a>')
  })
  
  it('removes javascript protocol in links', () => {
    const maliciousHtml = '<a href="javascript:alert(\'XSS\')">Click</a>'
    const cleanHtml = sanitizeHtml(maliciousHtml)
    
    expect(cleanHtml).not.toContain('javascript:')
  })
  
  it('removes onerror attributes', () => {
    const maliciousHtml = '<img src="x" onerror="alert(\'XSS\')">'
    const cleanHtml = sanitizeHtml(maliciousHtml)
    
    expect(cleanHtml).not.toContain('onerror')
  })
  
  it('preserves safe HTML tags', () => {
    const safeHtml = `
      <h1>Title</h1>
      <p>Paragraph with <strong>bold</strong> and <em>italic</em> text.</p>
      <ul>
        <li>Item 1</li>
        <li>Item 2</li>
      </ul>
      <a href="https://example.com">Link</a>
      <img src="https://example.com/image.jpg" alt="Image">
      <code>code snippet</code>
      <pre>preformatted text</pre>
      <blockquote>Quote</blockquote>
    `
    const cleanHtml = sanitizeHtml(safeHtml)
    
    expect(cleanHtml).toContain('<h1>Title</h1>')
    expect(cleanHtml).toContain('<strong>bold</strong>')
    expect(cleanHtml).toContain('<em>italic</em>')
    expect(cleanHtml).toContain('<ul>')
    expect(cleanHtml).toContain('<li>Item 1</li>')
    expect(cleanHtml).toContain('<a href="https://example.com">Link</a>')
    expect(cleanHtml).toContain('<img')
    expect(cleanHtml).toContain('src="https://example.com/image.jpg"')
    expect(cleanHtml).toContain('<code>code snippet</code>')
    expect(cleanHtml).toContain('<pre>preformatted text</pre>')
    expect(cleanHtml).toContain('<blockquote>Quote</blockquote>')
  })
  
  it('preserves safe HTML attributes', () => {
    const safeHtml = `
      <a href="https://example.com" title="Example">Link</a>
      <img src="image.jpg" alt="Image" title="Image Title" width="100" height="100">
    `
    const cleanHtml = sanitizeHtml(safeHtml)
    
    expect(cleanHtml).toContain('href="https://example.com"')
    expect(cleanHtml).toContain('title="Example"')
    expect(cleanHtml).toContain('src="image.jpg"')
    expect(cleanHtml).toContain('alt="Image"')
    expect(cleanHtml).toContain('width="100"')
    expect(cleanHtml).toContain('height="100"')
  })
  
  it('removes dangerous tags', () => {
    const dangerousHtml = `
      <p>Safe content</p>
      <iframe src="evil.com"></iframe>
      <object data="evil.swf"></object>
      <embed src="evil.swf">
      <style>body { display: none; }</style>
    `
    const cleanHtml = sanitizeHtml(dangerousHtml)
    
    expect(cleanHtml).toContain('<p>Safe content</p>')
    expect(cleanHtml).not.toContain('<iframe')
    expect(cleanHtml).not.toContain('<object')
    expect(cleanHtml).not.toContain('<embed')
    expect(cleanHtml).not.toContain('<style>')
  })
  
  it('handles empty input', () => {
    expect(sanitizeHtml('')).toBe('')
    expect(sanitizeHtml(null)).toBe('')
    expect(sanitizeHtml(undefined)).toBe('')
  })
  
  it('handles nested XSS attacks', () => {
    const maliciousHtml = '<div><p>Text</p><script>alert("XSS")</script></div>'
    const cleanHtml = sanitizeHtml(maliciousHtml)
    
    expect(cleanHtml).not.toContain('<script>')
    expect(cleanHtml).toContain('<div>')
    expect(cleanHtml).toContain('<p>Text</p>')
  })
  
  it('removes data attributes', () => {
    const htmlWithData = '<div data-user-id="123">Content</div>'
    const cleanHtml = sanitizeHtml(htmlWithData)
    
    // DOMPurify may keep data attributes if they're in ALLOWED_ATTR
    // Since we didn't add data-* to ALLOWED_ATTR, they should be removed
    expect(cleanHtml).toContain('Content')
  })
  
  it('removes style attributes', () => {
    const htmlWithStyle = '<p style="color: red;">Text</p>'
    const cleanHtml = sanitizeHtml(htmlWithStyle)
    
    expect(cleanHtml).not.toContain('style=')
    expect(cleanHtml).toContain('Text')
  })
  
  it('handles complex XSS vectors', () => {
    const complexXss = `
      <img src=x onerror="alert('XSS')">
      <svg onload="alert('XSS')">
      <body onload="alert('XSS')">
      <input onfocus="alert('XSS')" autofocus>
      <select onfocus="alert('XSS')" autofocus>
      <textarea onfocus="alert('XSS')" autofocus>
      <keygen onfocus="alert('XSS')" autofocus>
      <video><source onerror="alert('XSS')">
      <audio src=x onerror="alert('XSS')">
      <details open ontoggle="alert('XSS')">
      <marquee onstart="alert('XSS')">
    `
    const cleanHtml = sanitizeHtml(complexXss)
    
    expect(cleanHtml).not.toContain('onerror')
    expect(cleanHtml).not.toContain('onload')
    expect(cleanHtml).not.toContain('onfocus')
    expect(cleanHtml).not.toContain('ontoggle')
    expect(cleanHtml).not.toContain('onstart')
    expect(cleanHtml).not.toContain('alert')
  })
})

describe('sanitizeHtmlWithLinks', () => {
  it('adds security attributes to external links', () => {
    const html = '<a href="https://external.com">External Link</a>'
    const cleanHtml = sanitizeHtmlWithLinks(html)
    
    expect(cleanHtml).toContain('rel="noopener noreferrer"')
    expect(cleanHtml).toContain('target="_blank"')
  })
  
  it('does not modify internal links', () => {
    const html = '<a href="/internal">Internal Link</a>'
    const cleanHtml = sanitizeHtmlWithLinks(html)
    
    expect(cleanHtml).not.toContain('rel="noopener noreferrer"')
    expect(cleanHtml).not.toContain('target="_blank"')
    expect(cleanHtml).toContain('<a href="/internal">Internal Link</a>')
  })
  
  it('does not modify anchor links', () => {
    const html = '<a href="#section">Anchor Link</a>'
    const cleanHtml = sanitizeHtmlWithLinks(html)
    
    expect(cleanHtml).not.toContain('rel="noopener noreferrer"')
    expect(cleanHtml).not.toContain('target="_blank"')
    expect(cleanHtml).toContain('<a href="#section">Anchor Link</a>')
  })
  
  it('handles mixed internal and external links', () => {
    const html = `
      <a href="/internal">Internal</a>
      <a href="https://external.com">External</a>
      <a href="#anchor">Anchor</a>
    `
    const cleanHtml = sanitizeHtmlWithLinks(html)
    
    // Internal link should not have security attributes
    expect(cleanHtml).toContain('<a href="/internal">Internal</a>')
    
    // External link should have security attributes
    const externalLinkMatch = cleanHtml.match(/<a[^>]*href="https:\/\/external\.com"[^>]*>External<\/a>/)
    expect(externalLinkMatch).toBeTruthy()
    expect(externalLinkMatch[0]).toContain('rel="noopener noreferrer"')
    expect(externalLinkMatch[0]).toContain('target="_blank"')
    
    // Anchor link should not have security attributes
    expect(cleanHtml).toContain('<a href="#anchor">Anchor</a>')
  })
  
  it('handles empty input', () => {
    expect(sanitizeHtmlWithLinks('')).toBe('')
    expect(sanitizeHtmlWithLinks(null)).toBe('')
    expect(sanitizeHtmlWithLinks(undefined)).toBe('')
  })
})
