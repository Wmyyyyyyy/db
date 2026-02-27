import { describe, it, expect } from 'vitest'
import { sanitizeHtml } from '@/utils/sanitize'

describe('sanitize.js - HTML清理工具', () => {
  describe('sanitizeHtml', () => {
    it('应该返回空字符串当传入空值', () => {
      expect(sanitizeHtml(null)).toBe('')
      expect(sanitizeHtml(undefined)).toBe('')
      expect(sanitizeHtml('')).toBe('')
    })

    it('应该保留允许的标签', () => {
      const input = '<p>段落</p><strong>加粗</strong><em>斜体</em>'
      const output = sanitizeHtml(input)

      expect(output).toContain('<p>段落</p>')
      expect(output).toContain('<strong>加粗</strong>')
      expect(output).toContain('<em>斜体</em>')
    })

    it('应该移除不允许的标签', () => {
      const input = '<p>正常</p><script>alert("XSS")</script><p>结束</p>'
      const output = sanitizeHtml(input)

      expect(output).not.toContain('<script>')
      expect(output).not.toContain('alert("XSS")')
      expect(output).toContain('<p>正常</p>')
    })

    it('应该移除危险的脚本事件', () => {
      const input = '<p onclick="alert("XSS")">点击我</p>'
      const output = sanitizeHtml(input)

      expect(output).not.toContain('onclick')
      expect(output).not.toContain('alert')
    })

    it('应该保留允许的属性', () => {
      const input = '<a href="https://example.com" title="链接">链接</a>'
      const output = sanitizeHtml(input)

      expect(output).toContain('href="https://example.com"')
      expect(output).toContain('title="链接"')
    })

    it('应该支持标题标签', () => {
      const input = '<h1>标题1</h1><h2>标题2</h2><h3>标题3</h3>'
      const output = sanitizeHtml(input)

      expect(output).toContain('<h1>标题1</h1>')
      expect(output).toContain('<h2>标题2</h2>')
      expect(output).toContain('<h3>标题3</h3>')
    })

    it('应该支持列表标签', () => {
      const input = '<ul><li>项目1</li><li>项目2</li></ul><ol><li>有序1</li></ol>'
      const output = sanitizeHtml(input)

      expect(output).toContain('<ul>')
      expect(output).toContain('<li>')
      expect(output).toContain('<ol>')
    })

    it('应该支持表格标签', () => {
      const input = `
        <table>
          <thead><tr><th>表头</th></tr></thead>
          <tbody><tr><td>内容</td></tr></tbody>
        </table>
      `
      const output = sanitizeHtml(input)

      expect(output).toContain('<table>')
      expect(output).toContain('<thead>')
      expect(output).toContain('<tbody>')
      expect(output).toContain('<tr>')
      expect(output).toContain('<th>')
      expect(output).toContain('<td>')
    })

    it('应该支持代码块标签', () => {
      const input = '<p>行内代码：<code>const x = 1</code></p><pre>代码块</pre>'
      const output = sanitizeHtml(input)

      expect(output).toContain('<code>')
      expect(output).toContain('<pre>')
    })

    it('应该支持其他允许的标签', () => {
      const input = `
        <br/><hr/>
        <del>删除线</del><s>删除线2</s><u>下划线</u>
        <blockquote>引用</blockquote>
      `
      const output = sanitizeHtml(input)

      expect(output).toContain('<br')
      expect(output).toContain('<hr')
      expect(output).toContain('<del>')
      expect(output).toContain('<s>')
      expect(output).toContain('<u>')
      expect(output).toContain('<blockquote>')
    })

    it('应该保留图片标签及其允许的属性', () => {
      const input = '<img src="image.jpg" alt="图片" width="100" height="100" loading="lazy" />'
      const output = sanitizeHtml(input)

      expect(output).toContain('src="image.jpg"')
      expect(output).toContain('alt="图片"')
      expect(output).toContain('width="100"')
      expect(output).toContain('height="100"')
      expect(output).toContain('loading')
    })
  })
})
