/**
 * 排版引擎适配器
 * 
 * 将新的状态模式排版引擎集成到现有代码中
 * 提供向后兼容的接口
 */

import { CombinedFormatEngine } from './vditor-formatter-state'

// 创建全局排版引擎实例
let globalFormatEngine = null

/**
 * 获取全局排版引擎
 * @returns {CombinedFormatEngine}
 */
export function getFormatEngine() {
  if (!globalFormatEngine) {
    globalFormatEngine = new CombinedFormatEngine({
      enableChineseOptimization: true,
      enableChunking: false,
    })
  }
  return globalFormatEngine
}

/**
 * 格式化内容（向后兼容）
 * @param {string} content - 原始内容
 * @param {string} template - 模板名称
 * @returns {Object} 格式化结果
 */
export function formatContent(content, template = 'default') {
  const engine = getFormatEngine()
  const result = engine.format(content)

  return {
    formatted: result.content,
    template,
    stats: result.stats,
  }
}

/**
 * 快速格式化（仅基础格式化，无中文优化）
 * @param {string} content - 原始内容
 * @returns {string} 格式化后的内容
 */
export function quickFormat(content) {
  const engine = new CombinedFormatEngine({
    enableChineseOptimization: false,
  })
  return engine.format(content).content
}

/**
 * 完整格式化（包含中文优化）
 * @param {string} content - 原始内容
 * @returns {Object} 格式化结果和统计
 */
export function fullFormat(content) {
  const engine = getFormatEngine()
  return engine.format(content)
}

/**
 * 批量格式化
 * @param {string[]} contents - 内容数组
 * @returns {Object[]} 格式化结果数组
 */
export function batchFormat(contents) {
  const engine = getFormatEngine()
  return contents.map(content => engine.format(content))
}

/**
 * 重置全局引擎配置
 * @param {Object} options - 新配置
 */
export function resetEngine(options) {
  globalFormatEngine = new CombinedFormatEngine(options)
}
