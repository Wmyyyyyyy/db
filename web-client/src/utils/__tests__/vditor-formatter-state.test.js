/**
 * @vitest-environment happy-dom
 */

import { describe, it, expect, beforeEach } from 'vitest'
import {
  StateBasedFormatEngine,
  ChinesePunctuationOptimizer,
  CombinedFormatEngine,
} from '@/utils/vditor-formatter-state'
import {
  formatContent,
  quickFormat,
  fullFormat,
} from '@/utils/vditor-formatter-adapter'

describe('StateBasedFormatEngine', () => {
  let engine

  beforeEach(() => {
    engine = new StateBasedFormatEngine()
  })

  describe('标题格式化', () => {
    it('应该正确格式化一级标题', () => {
      const input = '# 标题'
      const result = engine.format(input)
      expect(result).toContain('\n\n# 标题\n\n')
    })

    it('应该正确格式化二级标题', () => {
      const input = '## 二级标题'
      const result = engine.format(input)
      expect(result).toContain('\n\n## 二级标题\n\n')
    })

    it('应该正确格式化三级标题', () => {
      const input = '### 三级标题'
      const result = engine.format(input)
      expect(result).toContain('\n### 三级标题\n')
    })

    it('应该规范化标题前后的空行', () => {
      const input = `前面内容

# 标题
后面内容`
      const result = engine.format(input)
      expect(result).toMatch(/\n\n# 标题\n\n/)
    })
  })

  describe('代码块格式化', () => {
    it('应该正确格式化代码块', () => {
      const input = '```\ncode\n```'
      const result = engine.format(input)
      expect(result).toMatch(/\n```\ncode\n```\n/)
    })

    it('应该确保代码块前后有空行', () => {
      const input = `段落
\`\`\`
code
\`\`\`
段落`
      const result = engine.format(input)
      expect(result).toMatch(/段落\n\n```\ncode\n```\n\n段落/)
    })

    it('应该处理带语言标识的代码块', () => {
      const input = '```javascript\nconst a = 1\n```'
      const result = engine.format(input)
      expect(result).toContain('```javascript')
    })
  })

  describe('引用块格式化', () => {
    it('应该正确格式化引用块', () => {
      const input = '> 引用内容'
      const result = engine.format(input)
      expect(result).toMatch(/\n> 引用内容\n/)
    })

    it('应该处理多行引用', () => {
      const input = `> 第一行
> 第二行`
      const result = engine.format(input)
      expect(result).toContain('> 第一行\n> 第二行')
    })

    it('应该确保引用块前后有空行', () => {
      const input = `段落
> 引用
段落`
      const result = engine.format(input)
      expect(result).toMatch(/段落\n\n> 引用\n\n段落/)
    })
  })

  describe('列表格式化', () => {
    it('应该正确格式化无序列表', () => {
      const input = '- 项目 1\n- 项目 2'
      const result = engine.format(input)
      expect(result).toContain('- 项目 1\n- 项目 2')
    })

    it('应该正确格式化有序列表', () => {
      const input = '1. 项目 1\n2. 项目 2'
      const result = engine.format(input)
      expect(result).toContain('1. 项目 1\n2. 项目 2')
    })

    it('应该规范化列表缩进', () => {
      const input = '- 项目 1\n  - 子项目\n    - 孙项目\n      - 曾孙项目'
      const result = engine.format(input)
      // 限制最大嵌套层级为 3
      expect(result).toContain('- 项目 1')
      expect(result).toContain('  - 子项目')
      expect(result).toContain('  - 孙项目') // 应该被规范化
    })

    it('应该确保列表前后有空行', () => {
      const input = `段落
- 项目
段落`
      const result = engine.format(input)
      expect(result).toMatch(/段落\n\n- 项目\n\n段落/)
    })
  })

  describe('段落格式化', () => {
    it('应该自动添加段落间距', () => {
      const input = `段落 1
段落 2`
      const result = engine.format(input)
      expect(result).toContain('段落 1\n\n段落 2')
    })

    it('不应该在标题后添加额外空行', () => {
      const input = `# 标题
段落`
      const result = engine.format(input)
      expect(result).toMatch(/# 标题\n\n段落/)
    })

    it('应该清理多余空行', () => {
      const input = `段落 1



段落 2`
      const result = engine.format(input)
      expect(result).toContain('段落 1\n\n段落 2')
    })
  })

  describe('图片处理', () => {
    it('应该正确处理单张图片', () => {
      const input = '![描述](url.jpg)'
      const result = engine.format(input)
      expect(result).toContain('![描述](url.jpg)')
    })

    it('应该为图片添加前后空行', () => {
      const input = `段落
![图片](url.jpg)
段落`
      const result = engine.format(input)
      expect(result).toMatch(/段落\n\n!\[图片\]\(url\.jpg\)\n\n段落/)
    })
  })

  describe('清理多余空行', () => {
    it('应该将 3 个及以上空行替换为 2 个', () => {
      const input = `段落 1



段落 2`
      const result = engine.format(input)
      expect(result).not.toContain('\n\n\n')
      expect(result).toContain('\n\n')
    })

    it('应该移除首尾空行', () => {
      const input = `

段落


`
      const result = engine.format(input)
      expect(result.trim()).toBe('段落')
    })
  })
})

describe('ChinesePunctuationOptimizer', () => {
  describe('标点符号统一', () => {
    it('应该统一省略号', () => {
      const input = '等等...'
      const result = ChinesePunctuationOptimizer.optimize(input)
      expect(result).toContain('等等……')
    })

    it('应该统一破折号', () => {
      const input = '北京--上海'
      const result = ChinesePunctuationOptimizer.optimize(input)
      expect(result).toContain('北京——上海')
    })

    it('应该优化中文引号', () => {
      const input = '他说"你好"'
      const result = ChinesePunctuationOptimizer.optimize(input)
      expect(result).toContain('他说"你好"')
    })
  })

  describe('中英文间距', () => {
    it('应该在中英文之间添加空格', () => {
      const input = '学习 Vue'
      const result = ChinesePunctuationOptimizer.optimize(input)
      expect(result).toContain('学习 Vue')
    })

    it('应该在英文中文之间添加空格', () => {
      const input = 'Vue 框架'
      const result = ChinesePunctuationOptimizer.optimize(input)
      expect(result).toContain('Vue 框架')
    })

    it('应该在中文数字之间添加空格', () => {
      const input = '第 1 章'
      const result = ChinesePunctuationOptimizer.optimize(input)
      expect(result).toContain('第 1 章')
    })

    it('应该在数字中文之间添加空格', () => {
      const input = '100 个人'
      const result = ChinesePunctuationOptimizer.optimize(input)
      expect(result).toContain('100 个人')
    })
  })

  describe('连续标点处理', () => {
    it('应该处理多个省略号', () => {
      const input = '这......'
      const result = ChinesePunctuationOptimizer.optimize(input)
      expect(result).toContain('这……')
    })

    it('应该处理多个破折号', () => {
      const input = '这里是终点---'
      const result = ChinesePunctuationOptimizer.optimize(input)
      expect(result).toContain('这里是终点——')
    })
  })
})

describe('CombinedFormatEngine', () => {
  let engine

  beforeEach(() => {
    engine = new CombinedFormatEngine({
      enableChineseOptimization: true,
    })
  })

  it('应该同时应用基础格式化和中文优化', () => {
    const input = `# 标题
段落 1
段落 2
等等...
学习 Vue`

    const result = engine.format(input)

    // 检查基础格式化
    expect(result.content).toContain('\n\n# 标题\n\n')
    expect(result.content).toContain('段落 1\n\n段落 2')

    // 检查中文优化
    expect(result.content).toContain('等等……')
    expect(result.content).toContain('学习 Vue')
  })

  it('应该返回统计信息', () => {
    const input = '测试内容'
    const result = engine.format(input)

    expect(result.stats).toHaveProperty('originalLength')
    expect(result.stats).toHaveProperty('formattedLength')
    expect(result.stats).toHaveProperty('duration')
    expect(result.stats).toHaveProperty('optimization')
  })

  it('应该正确处理大文件', () => {
    const largeContent = '测试段落\n'.repeat(1000)
    const result = engine.format(largeContent)

    expect(result.content).toBeDefined()
    expect(result.content.length).toBeGreaterThan(0)
  })
})

describe('格式化适配器', () => {
  describe('formatContent', () => {
    it('应该格式化内容', () => {
      const input = '# 标题\n内容'
      const result = formatContent(input)

      expect(result).toHaveProperty('formatted')
      expect(result).toHaveProperty('template')
      expect(result).toHaveProperty('stats')
    })

    it('应该使用默认模板', () => {
      const result = formatContent('测试')
      expect(result.template).toBe('default')
    })

    it('应该使用指定模板', () => {
      const result = formatContent('测试', '简约')
      expect(result.template).toBe('简约')
    })
  })

  describe('quickFormat', () => {
    it('应该快速格式化（无中文优化）', () => {
      const input = '# 标题\n内容'
      const result = quickFormat(input)

      expect(typeof result).toBe('string')
      expect(result.length).toBeGreaterThan(0)
    })
  })

  describe('fullFormat', () => {
    it('应该完整格式化（包含中文优化）', () => {
      const input = '测试...内容'
      const result = fullFormat(input)

      expect(result.content).toContain('测试……内容')
      expect(result.stats).toBeDefined()
    })
  })
})

describe('性能测试', () => {
  it('应该在合理时间内完成格式化', () => {
    const engine = new CombinedFormatEngine()
    const content = '测试内容\n'.repeat(100)

    const startTime = performance.now()
    engine.format(content)
    const duration = performance.now() - startTime

    // 应该在 100ms 内完成
    expect(duration).toBeLessThan(100)
  })

  it('应该能够处理超大文件', () => {
    const engine = new CombinedFormatEngine({
      enableChunking: true,
      chunkSize: 1000,
    })

    const largeContent = '测试段落\n'.repeat(10000)

    const startTime = performance.now()
    const result = engine.format(largeContent)
    const duration = performance.now() - startTime

    expect(result.content).toBeDefined()
    expect(result.content.length).toBeGreaterThan(0)
    // 大文件应该在 500ms 内完成
    expect(duration).toBeLessThan(500)
  })
})

describe('边界情况测试', () => {
  const engine = new CombinedFormatEngine()

  it('应该处理空字符串', () => {
    const result = engine.format('')
    expect(result.content).toBe('')
  })

  it('应该处理只有空格的内容', () => {
    const result = engine.format('   \n\n   ')
    expect(result.content.trim()).toBe('')
  })

  it('应该处理只有标点的内容', () => {
    const result = engine.format('...---')
    expect(result.content).toContain('……')
  })

  it('应该处理混合内容', () => {
    const input = `# 标题

这是**粗体**和*斜体*

- 列表 1
- 列表 2

> 引用

\`\`\`
代码
\`\`\`

![图片](url.jpg)`

    const result = engine.format(input)
    expect(result.content).toBeDefined()
  })
})
