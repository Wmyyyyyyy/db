/**
 * Vditor 排版引擎单元测试
 */

import { describe, it, expect } from 'vitest'
import { AutoFormatEngine, quickFormat } from '../vditor-formatter'

describe('AutoFormatEngine', () => {
  describe('基础功能', () => {
    it('应该能创建排版引擎实例', () => {
      const formatter = new AutoFormatEngine()
      expect(formatter).toBeDefined()
      expect(formatter.template).toBe('default')
    })

    it('应该能加载默认配置', () => {
      const formatter = new AutoFormatEngine()
      expect(formatter.config).toBeDefined()
      expect(formatter.config.text).toBeDefined()
      expect(formatter.config.image).toBeDefined()
      expect(formatter.config.layout).toBeDefined()
    })

    it('应该拒绝无效的输入', () => {
      const formatter = new AutoFormatEngine()
      expect(() => formatter.format(null)).toThrow()
      expect(() => formatter.format(undefined)).toThrow()
      expect(() => formatter.format(123)).toThrow()
    })
  })

  describe('标题格式化', () => {
    it('应该正确格式化 H2 标题', () => {
      const formatter = new AutoFormatEngine()
      const input = '## 这是标题'
      const output = formatter.formatHeadings(input)
      expect(output).toContain('## 这是标题')
      expect(output.trim().startsWith('\n')).toBe(true)
    })

    it('应该正确格式化 H3 标题', () => {
      const formatter = new AutoFormatEngine()
      const input = '### 这是子标题'
      const output = formatter.formatHeadings(input)
      expect(output).toContain('### 这是子标题')
    })

    it('应该清理标题前后的多余空格', () => {
      const formatter = new AutoFormatEngine()
      const input = '##   标题有多余空格   '
      const output = formatter.formatHeadings(input)
      expect(output).toContain('## 标题有多余空格')
    })
  })

  describe('段落格式化', () => {
    it('应该在段落之间添加适当的间距', () => {
      const formatter = new AutoFormatEngine()
      const input = '第一段\n第二段\n第三段'
      const output = formatter.formatParagraphs(input)
      const lines = output.split('\n')
      // 检查是否有空行分隔
      expect(lines.length).toBeGreaterThan(3)
    })

    it('不应该处理代码块内的内容', () => {
      const formatter = new AutoFormatEngine()
      const input = '```\n代码行1\n代码行2\n```'
      const output = formatter.formatParagraphs(input)
      expect(output).toContain('代码行1')
      expect(output).toContain('代码行2')
    })
  })

  describe('图片格式化', () => {
    it('应该为没有 alt 的图片添加默认 alt', () => {
      const formatter = new AutoFormatEngine()
      const input = '![](https://example.com/image.jpg)'
      const output = formatter.formatImages(input)
      expect(output).toContain('![社区博客配图]')
    })

    it('应该保留已有的 alt 文本', () => {
      const formatter = new AutoFormatEngine()
      const input = '![我的图片](https://example.com/image.jpg)'
      const output = formatter.formatImages(input)
      expect(output).toContain('![我的图片]')
    })

    it('应该在图片前后添加空行', () => {
      const formatter = new AutoFormatEngine()
      const input = '文本\n![图片](url)\n文本'
      const output = formatter.formatImages(input)
      expect(output).toMatch(/\n\n!\[图片\]\(url\)\n\n/)
    })
  })

  describe('列表格式化', () => {
    it('应该限制列表嵌套层级不超过 2 级', () => {
      const formatter = new AutoFormatEngine()
      const input = '- 一级\n  - 二级\n    - 三级\n      - 四级'
      const output = formatter.formatLists(input)
      // 检查是否将深层嵌套降级
      const lines = output.split('\n')
      const deepIndent = lines.find(line => line.match(/^\s{6,}/))
      expect(deepIndent).toBeUndefined()
    })

    it('应该在列表前后添加空行', () => {
      const formatter = new AutoFormatEngine()
      const input = '文本\n- 列表项1\n- 列表项2\n文本'
      const output = formatter.formatLists(input)
      expect(output).toMatch(/\n\n- 列表项1/)
    })
  })

  describe('引用格式化', () => {
    it('应该在引用前后添加空行', () => {
      const formatter = new AutoFormatEngine()
      const input = '文本\n> 引用内容\n文本'
      const output = formatter.formatQuotes(input)
      expect(output).toMatch(/\n\n> 引用内容\n\n/)
    })
  })

  describe('代码块格式化', () => {
    it('应该在代码块前后添加空行', () => {
      const formatter = new AutoFormatEngine()
      const input = '文本\n```js\ncode\n```\n文本'
      const output = formatter.formatCodeBlocks(input)
      expect(output).toMatch(/\n\n```js\ncode\n```\n\n/)
    })
  })

  describe('完整格式化', () => {
    it('应该能格式化包含多种元素的文档', () => {
      const formatter = new AutoFormatEngine()
      const input = `## 标题

段落1

段落2

![图片](url)

- 列表1
- 列表2

> 引用

\`\`\`
代码
\`\`\`
`
      const output = formatter.format(input)
      expect(output).toBeDefined()
      expect(output.length).toBeGreaterThan(0)
    })

    it('应该清理多余的空行', () => {
      const formatter = new AutoFormatEngine()
      const input = '段落1\n\n\n\n段落2'
      const output = formatter.format(input)
      // 不应该有超过2个连续的换行符
      expect(output).not.toMatch(/\n{3,}/)
    })
  })

  describe('内容丢失检测', () => {
    it('应该能检测内容丢失', () => {
      const formatter = new AutoFormatEngine()
      const original = '这是一段很长的文本'.repeat(100)
      const formatted = '这是一段很短的文本'
      const result = formatter.detectContentLoss(original, formatted)
      expect(result.hasLoss).toBe(true)
      expect(result.lossPercentage).toBeGreaterThan(10)
    })

    it('正常格式化不应该触发内容丢失警告', () => {
      const formatter = new AutoFormatEngine()
      const original = '## 标题\n\n段落内容'
      const formatted = formatter.format(original)
      const result = formatter.detectContentLoss(original, formatted)
      expect(result.hasLoss).toBe(false)
    })
  })

  describe('格式化统计', () => {
    it('应该能统计格式化信息', () => {
      const formatter = new AutoFormatEngine()
      const original = `## 标题1
## 标题2

![图片1](url1)
![图片2](url2)

\`\`\`
代码块
\`\`\`
`
      const formatted = formatter.format(original)
      const stats = formatter.getFormatStats(original, formatted)
      
      expect(stats.headingCount).toBe(2)
      expect(stats.imageCount).toBe(2)
      expect(stats.codeBlockCount).toBe(1)
    })
  })

  describe('快速格式化', () => {
    it('quickFormat 应该能正常工作', () => {
      const input = '## 标题\n\n段落'
      const output = quickFormat(input)
      expect(output).toBeDefined()
      expect(output).toContain('## 标题')
    })
  })
})
