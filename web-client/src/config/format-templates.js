/**
 * Vditor 自动排版模板配置
 *
 * 定义了多种预设排版模板和默认排版规则
 * 支持自定义模板扩展
 */

/**
 * 默认排版规则配置
 */
export const DEFAULT_FORMAT_CONFIG = {
  // 标题样式
  headings: {
    h1: {
      fontSize: '24px',
      fontWeight: 'bold',
      lineHeight: '1.4',
      marginTop: '24px',
      marginBottom: '16px',
      color: '#1E293B', // slate-800
    },
    h2: {
      fontSize: '18px',
      fontWeight: 'bold',
      lineHeight: '1.4',
      marginTop: '20px',
      marginBottom: '12px',
      color: '#1E293B',
    },
    h3: {
      fontSize: '16px',
      fontWeight: 'bold',
      lineHeight: '1.4',
      marginTop: '16px',
      marginBottom: '10px',
      color: '#1E293B',
    },
    h4: {
      fontSize: '15px',
      fontWeight: '600',
      lineHeight: '1.4',
      marginTop: '14px',
      marginBottom: '8px',
      color: '#475569', // slate-600
    },
  },

  // 正文样式
  paragraph: {
    fontSize: '16px',
    lineHeight: '1.8',
    marginBottom: '16px',
    color: '#1E293B',
    textAlign: 'left',
  },

  // 引用样式
  blockquote: {
    fontSize: '14px',
    lineHeight: '1.6',
    padding: '12px 16px',
    marginTop: '16px',
    marginBottom: '16px',
    borderLeft: '4px solid #4CAF50',
    backgroundColor: '#F1F5F9', // slate-100
    color: '#475569',
    borderRadius: '0 4px 4px 0',
  },

  // 代码块样式
  codeBlock: {
    fontSize: '14px',
    lineHeight: '1.5',
    padding: '16px',
    marginTop: '16px',
    marginBottom: '16px',
    backgroundColor: '#F5F5F5',
    borderRadius: '4px',
    border: '1px solid #E2E8F0',
    fontFamily: 'Monaco, Consolas, "Courier New", monospace',
  },

  // 行内代码样式
  inlineCode: {
    fontSize: '14px',
    padding: '2px 6px',
    backgroundColor: '#F1F5F9',
    color: '#EF4444', // red-500
    borderRadius: '3px',
    fontFamily: 'Monaco, Consolas, "Courier New", monospace',
  },

  // 列表样式
  list: {
    fontSize: '16px',
    lineHeight: '1.6',
    marginTop: '12px',
    marginBottom: '12px',
    paddingLeft: '20px',
    itemSpacing: '6px',
    maxNestLevel: 2, // 最大嵌套层级
  },

  // 图片样式
  image: {
    maxWidth: '100%',
    maxHeight: '800px',
    display: 'block',
    margin: '16px auto',
    borderRadius: '4px',
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
    objectFit: 'contain',
    defaultAlt: '社区博客配图',
  },

  // 多图网格布局
  imageGrid: {
    enabled: true,
    minImages: 2,
    maxImages: 4,
    columns: 2,
    gap: '12px',
  },

  // 全局布局
  layout: {
    maxWidth: '900px',
    padding: '0 16px',
    margin: '0 auto',
    backgroundColor: '#FFFFFF',
  },

  // 响应式断点
  responsive: {
    mobile: {
      breakpoint: '768px',
      headings: {
        h1: { fontSize: '20px' },
        h2: { fontSize: '16px' },
        h3: { fontSize: '15px' },
      },
      paragraph: {
        fontSize: '15px',
        marginBottom: '12px',
      },
      layout: {
        padding: '0 16px',
      },
    },
  },

  // 主题适配
  theme: {
    light: {
      backgroundColor: '#FFFFFF',
      textColor: '#1E293B',
      borderColor: '#E2E8F0',
    },
    dark: {
      backgroundColor: '#1E293B',
      textColor: '#F8FAFC',
      borderColor: '#475569',
    },
  },
}

/**
 * 简约模板
 * 特点：极简风格，大字号，宽松行距，适合长文阅读
 */
export const MINIMALIST_TEMPLATE = {
  name: '简约',
  description: '极简风格，适合长文阅读',
  icon: '📖',
  config: {
    ...DEFAULT_FORMAT_CONFIG,
    headings: {
      h1: { ...DEFAULT_FORMAT_CONFIG.headings.h1, fontSize: '26px' },
      h2: { ...DEFAULT_FORMAT_CONFIG.headings.h2, fontSize: '20px' },
      h3: { ...DEFAULT_FORMAT_CONFIG.headings.h3, fontSize: '17px' },
      h4: { ...DEFAULT_FORMAT_CONFIG.headings.h4, fontSize: '16px' },
    },
    paragraph: {
      ...DEFAULT_FORMAT_CONFIG.paragraph,
      fontSize: '17px',
      lineHeight: '2.0',
      marginBottom: '20px',
    },
    blockquote: {
      ...DEFAULT_FORMAT_CONFIG.blockquote,
      borderLeft: '4px solid #3B82F6', // blue-500
      backgroundColor: '#EFF6FF', // blue-50
      color: '#1E40AF', // blue-800
    },
  },
}

/**
 * 商务模板
 * 特点：专业严谨，紧凑布局，适合技术文档和报告
 */
export const BUSINESS_TEMPLATE = {
  name: '商务',
  description: '专业严谨，适合技术文档',
  icon: '💼',
  config: {
    ...DEFAULT_FORMAT_CONFIG,
    headings: {
      h1: { ...DEFAULT_FORMAT_CONFIG.headings.h1, fontSize: '22px' },
      h2: { ...DEFAULT_FORMAT_CONFIG.headings.h2, fontSize: '17px' },
      h3: { ...DEFAULT_FORMAT_CONFIG.headings.h3, fontSize: '15px' },
      h4: { ...DEFAULT_FORMAT_CONFIG.headings.h4, fontSize: '14px' },
    },
    paragraph: {
      ...DEFAULT_FORMAT_CONFIG.paragraph,
      fontSize: '15px',
      lineHeight: '1.6',
      marginBottom: '12px',
    },
    blockquote: {
      ...DEFAULT_FORMAT_CONFIG.blockquote,
      borderLeft: '4px solid #64748B', // slate-500
      backgroundColor: '#F8FAFC', // slate-50
      color: '#334155', // slate-700
    },
    layout: {
      ...DEFAULT_FORMAT_CONFIG.layout,
      maxWidth: '1000px',
    },
  },
}

/**
 * 文艺模板
 * 特点：优雅舒适，大行距，适合散文和随笔
 */
export const LITERARY_TEMPLATE = {
  name: '文艺',
  description: '优雅舒适，适合散文随笔',
  icon: '✨',
  config: {
    ...DEFAULT_FORMAT_CONFIG,
    headings: {
      h1: { ...DEFAULT_FORMAT_CONFIG.headings.h1, fontSize: '28px', fontWeight: '600' },
      h2: { ...DEFAULT_FORMAT_CONFIG.headings.h2, fontSize: '21px', fontWeight: '600' },
      h3: { ...DEFAULT_FORMAT_CONFIG.headings.h3, fontSize: '18px', fontWeight: '600' },
      h4: { ...DEFAULT_FORMAT_CONFIG.headings.h4, fontSize: '16px', fontWeight: '500' },
    },
    paragraph: {
      ...DEFAULT_FORMAT_CONFIG.paragraph,
      fontSize: '17px',
      lineHeight: '2.0',
      marginBottom: '20px',
      textIndent: '2em', // 首行缩进
    },
    blockquote: {
      ...DEFAULT_FORMAT_CONFIG.blockquote,
      borderLeft: '4px solid #F59E0B', // amber-500
      backgroundColor: '#FFFBEB', // amber-50
      color: '#92400E', // amber-800
      fontStyle: 'italic',
    },
    layout: {
      ...DEFAULT_FORMAT_CONFIG.layout,
      maxWidth: '800px',
    },
  },
}

/**
 * 所有预设模板列表
 */
export const PRESET_TEMPLATES = [MINIMALIST_TEMPLATE, BUSINESS_TEMPLATE, LITERARY_TEMPLATE]

/**
 * 格式化模板（向后兼容的别名）
 */
export const formatTemplates = PRESET_TEMPLATES

/**
 * 获取模板配置
 * @param {string} templateName - 模板名称
 * @returns {Object|null} 模板配置对象
 */
export function getTemplateByName(templateName) {
  const template = PRESET_TEMPLATES.find(t => t.name === templateName)
  return template ? template.config : null
}

/**
 * 验证模板配置
 * @param {Object} config - 模板配置对象
 * @returns {boolean} 是否有效
 */
export function validateTemplateConfig(config) {
  if (!config || typeof config !== 'object') {
    return false
  }

  // 检查必需的配置项
  const requiredKeys = [
    'headings',
    'paragraph',
    'blockquote',
    'codeBlock',
    'list',
    'image',
    'layout',
  ]
  for (const key of requiredKeys) {
    if (!config[key]) {
      console.warn(`模板配置缺少必需项: ${key}`)
      return false
    }
  }

  // 检查标题配置
  if (!config.headings.h1 || !config.headings.h2 || !config.headings.h3) {
    console.warn('模板配置缺少标题样式')
    return false
  }

  return true
}

/**
 * 合并模板配置
 * @param {Object} baseConfig - 基础配置
 * @param {Object} customConfig - 自定义配置
 * @returns {Object} 合并后的配置
 */
export function mergeTemplateConfig(baseConfig, customConfig) {
  return {
    ...baseConfig,
    ...customConfig,
    headings: {
      ...baseConfig.headings,
      ...customConfig.headings,
    },
    paragraph: {
      ...baseConfig.paragraph,
      ...customConfig.paragraph,
    },
    blockquote: {
      ...baseConfig.blockquote,
      ...customConfig.blockquote,
    },
    codeBlock: {
      ...baseConfig.codeBlock,
      ...customConfig.codeBlock,
    },
    list: {
      ...baseConfig.list,
      ...customConfig.list,
    },
    image: {
      ...baseConfig.image,
      ...customConfig.image,
    },
    layout: {
      ...baseConfig.layout,
      ...customConfig.layout,
    },
  }
}

/**
 * 从 localStorage 加载自定义模板
 * @returns {Array} 自定义模板列表
 */
export function loadCustomTemplates() {
  try {
    const stored = localStorage.getItem('vditor_custom_templates')
    if (!stored) {
      return []
    }

    const templates = JSON.parse(stored)
    return Array.isArray(templates) ? templates : []
  } catch (error) {
    console.error('加载自定义模板失败:', error)
    return []
  }
}

/**
 * 保存自定义模板到 localStorage
 * @param {Object} template - 模板对象
 * @returns {boolean} 是否保存成功
 */
export function saveCustomTemplate(template) {
  try {
    if (!template.name || !template.config) {
      console.error('模板格式不正确')
      return false
    }

    if (!validateTemplateConfig(template.config)) {
      console.error('模板配置验证失败')
      return false
    }

    const customTemplates = loadCustomTemplates()

    // 检查是否已存在同名模板
    const existingIndex = customTemplates.findIndex(t => t.name === template.name)
    if (existingIndex >= 0) {
      customTemplates[existingIndex] = template
    } else {
      customTemplates.push(template)
    }

    localStorage.setItem('vditor_custom_templates', JSON.stringify(customTemplates))
    return true
  } catch (error) {
    console.error('保存自定义模板失败:', error)
    return false
  }
}

/**
 * 删除自定义模板
 * @param {string} templateName - 模板名称
 * @returns {boolean} 是否删除成功
 */
export function deleteCustomTemplate(templateName) {
  try {
    const customTemplates = loadCustomTemplates()
    const filtered = customTemplates.filter(t => t.name !== templateName)

    localStorage.setItem('vditor_custom_templates', JSON.stringify(filtered))
    return true
  } catch (error) {
    console.error('删除自定义模板失败:', error)
    return false
  }
}

/**
 * 获取所有可用模板（预设 + 自定义）
 * @returns {Array} 所有模板列表
 */
export function getAllTemplates() {
  const customTemplates = loadCustomTemplates()
  return [...PRESET_TEMPLATES, ...customTemplates]
}
