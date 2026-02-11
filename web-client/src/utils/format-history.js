/**
 * 排版历史管理器
 *
 * 管理排版操作的历史记录，支持撤销和重做
 */

export class FormatHistory {
  constructor(maxSize = 10) {
    this.maxSize = maxSize
    this.history = []
    this.currentIndex = -1
  }

  /**
   * 保存历史记录
   * @param {Object} record - 历史记录对象
   * @param {string} record.original - 原始内容
   * @param {string} record.formatted - 格式化后的内容
   * @param {string} record.template - 使用的模板
   * @param {Date} record.timestamp - 时间戳
   */
  push(record) {
    // 如果当前不在历史记录的末尾，删除后面的记录
    if (this.currentIndex < this.history.length - 1) {
      this.history = this.history.slice(0, this.currentIndex + 1)
    }

    // 添加新记录
    this.history.push({
      ...record,
      timestamp: record.timestamp || new Date(),
    })

    // 限制历史记录数量
    if (this.history.length > this.maxSize) {
      this.history.shift()
    } else {
      this.currentIndex++
    }
  }

  /**
   * 撤销到上一个状态
   * @returns {Object|null} 上一个状态的记录，如果没有则返回 null
   */
  undo() {
    if (!this.canUndo()) {
      return null
    }

    this.currentIndex--
    return this.history[this.currentIndex]
  }

  /**
   * 重做到下一个状态
   * @returns {Object|null} 下一个状态的记录，如果没有则返回 null
   */
  redo() {
    if (!this.canRedo()) {
      return null
    }

    this.currentIndex++
    return this.history[this.currentIndex]
  }

  /**
   * 检查是否可以撤销
   * @returns {boolean}
   */
  canUndo() {
    return this.currentIndex > 0
  }

  /**
   * 检查是否可以重做
   * @returns {boolean}
   */
  canRedo() {
    return this.currentIndex < this.history.length - 1
  }

  /**
   * 获取当前记录
   * @returns {Object|null}
   */
  getCurrent() {
    if (this.currentIndex >= 0 && this.currentIndex < this.history.length) {
      return this.history[this.currentIndex]
    }
    return null
  }

  /**
   * 获取所有历史记录
   * @returns {Array}
   */
  getAll() {
    return [...this.history]
  }

  /**
   * 获取历史记录数量
   * @returns {number}
   */
  size() {
    return this.history.length
  }

  /**
   * 清空历史记录
   */
  clear() {
    this.history = []
    this.currentIndex = -1
  }

  /**
   * 获取历史记录摘要（用于显示）
   * @returns {Array}
   */
  getSummary() {
    return this.history.map((record, index) => ({
      index,
      template: record.template,
      timestamp: record.timestamp,
      isCurrent: index === this.currentIndex,
      originalLength: record.original?.length || 0,
      formattedLength: record.formatted?.length || 0,
    }))
  }

  /**
   * 跳转到指定的历史记录
   * @param {number} index - 历史记录索引
   * @returns {Object|null}
   */
  jumpTo(index) {
    if (index >= 0 && index < this.history.length) {
      this.currentIndex = index
      return this.history[index]
    }
    return null
  }

  /**
   * 导出历史记录（用于调试）
   * @returns {string}
   */
  export() {
    return JSON.stringify(
      {
        maxSize: this.maxSize,
        currentIndex: this.currentIndex,
        history: this.history.map(record => ({
          template: record.template,
          timestamp: record.timestamp,
          originalLength: record.original?.length || 0,
          formattedLength: record.formatted?.length || 0,
        })),
      },
      null,
      2,
    )
  }
}

/**
 * 创建历史管理器实例
 * @param {number} maxSize - 最大历史记录数量
 * @returns {FormatHistory}
 */
export function createHistory(maxSize = 10) {
  return new FormatHistory(maxSize)
}

/**
 * 全局历史管理器实例（单例）
 */
let globalHistory = null

/**
 * 获取全局历史管理器
 * @returns {FormatHistory}
 */
export function getGlobalHistory() {
  if (!globalHistory) {
    globalHistory = new FormatHistory(10)
  }
  return globalHistory
}

/**
 * 重置全局历史管理器
 */
export function resetGlobalHistory() {
  if (globalHistory) {
    globalHistory.clear()
  }
  globalHistory = null
}

export default {
  FormatHistory,
  createHistory,
  getGlobalHistory,
  resetGlobalHistory,
}
