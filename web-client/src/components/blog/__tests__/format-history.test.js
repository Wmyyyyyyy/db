/**
 * 排版历史管理器测试
 */

import { describe, it, expect, beforeEach } from 'vitest'
import {
  FormatHistory,
  createHistory,
  getGlobalHistory,
  resetGlobalHistory,
} from '@/utils/format-history'

describe('FormatHistory', () => {
  let history

  beforeEach(() => {
    history = new FormatHistory(5) // 最多保存5条记录
  })

  describe('基础功能', () => {
    it('应该正确初始化', () => {
      expect(history.size()).toBe(0)
      expect(history.canUndo()).toBe(false)
      expect(history.canRedo()).toBe(false)
      expect(history.getCurrent()).toBeNull()
    })

    it('应该能够添加历史记录', () => {
      history.push({
        original: '原始内容',
        formatted: '格式化内容',
        template: 'default',
      })

      expect(history.size()).toBe(1)
      expect(history.canUndo()).toBe(false) // 第一条记录不能撤销
      expect(history.canRedo()).toBe(false)
    })

    it('应该能够添加多条历史记录', () => {
      history.push({
        original: '内容1',
        formatted: '格式化1',
        template: 'default',
      })

      history.push({
        original: '内容2',
        formatted: '格式化2',
        template: 'simple',
      })

      expect(history.size()).toBe(2)
      expect(history.canUndo()).toBe(true)
      expect(history.canRedo()).toBe(false)
    })
  })

  describe('撤销功能', () => {
    beforeEach(() => {
      history.push({
        original: '内容1',
        formatted: '格式化1',
        template: 'default',
      })

      history.push({
        original: '内容2',
        formatted: '格式化2',
        template: 'simple',
      })
    })

    it('应该能够撤销到上一个状态', () => {
      const record = history.undo()

      expect(record).not.toBeNull()
      expect(record.original).toBe('内容1')
      expect(record.formatted).toBe('格式化1')
      expect(history.canUndo()).toBe(false)
      expect(history.canRedo()).toBe(true)
    })

    it('在第一条记录时不能撤销', () => {
      history.undo() // 撤销到第一条
      const record = history.undo() // 尝试再次撤销

      expect(record).toBeNull()
      expect(history.canUndo()).toBe(false)
    })
  })

  describe('重做功能', () => {
    beforeEach(() => {
      history.push({
        original: '内容1',
        formatted: '格式化1',
        template: 'default',
      })

      history.push({
        original: '内容2',
        formatted: '格式化2',
        template: 'simple',
      })

      history.undo() // 先撤销
    })

    it('应该能够重做到下一个状态', () => {
      const record = history.redo()

      expect(record).not.toBeNull()
      expect(record.original).toBe('内容2')
      expect(record.formatted).toBe('格式化2')
      expect(history.canUndo()).toBe(true)
      expect(history.canRedo()).toBe(false)
    })

    it('在最后一条记录时不能重做', () => {
      history.redo() // 重做到最后
      const record = history.redo() // 尝试再次重做

      expect(record).toBeNull()
      expect(history.canRedo()).toBe(false)
    })
  })

  describe('历史记录限制', () => {
    it('应该限制历史记录数量', () => {
      // 添加6条记录（超过限制5条）
      for (let i = 1; i <= 6; i++) {
        history.push({
          original: `内容${i}`,
          formatted: `格式化${i}`,
          template: 'default',
        })
      }

      expect(history.size()).toBe(5) // 应该只保留5条
      const all = history.getAll()
      expect(all[0].original).toBe('内容2') // 第一条应该被删除
    })
  })

  describe('分支历史', () => {
    it('在中间位置添加新记录应该删除后面的记录', () => {
      history.push({
        original: '内容1',
        formatted: '格式化1',
        template: 'default',
      })

      history.push({
        original: '内容2',
        formatted: '格式化2',
        template: 'simple',
      })

      history.push({
        original: '内容3',
        formatted: '格式化3',
        template: 'business',
      })

      // 撤销两次
      history.undo()
      history.undo()

      // 添加新记录
      history.push({
        original: '新内容',
        formatted: '新格式化',
        template: 'default',
      })

      expect(history.size()).toBe(2)
      expect(history.canRedo()).toBe(false)
      const current = history.getCurrent()
      expect(current.original).toBe('新内容')
    })
  })

  describe('获取历史记录', () => {
    beforeEach(() => {
      history.push({
        original: '内容1',
        formatted: '格式化1',
        template: 'default',
      })

      history.push({
        original: '内容2',
        formatted: '格式化2',
        template: 'simple',
      })
    })

    it('应该能够获取当前记录', () => {
      const current = history.getCurrent()

      expect(current).not.toBeNull()
      expect(current.original).toBe('内容2')
    })

    it('应该能够获取所有记录', () => {
      const all = history.getAll()

      expect(all).toHaveLength(2)
      expect(all[0].original).toBe('内容1')
      expect(all[1].original).toBe('内容2')
    })

    it('应该能够获取历史记录摘要', () => {
      const summary = history.getSummary()

      expect(summary).toHaveLength(2)
      expect(summary[0].template).toBe('default')
      expect(summary[1].template).toBe('simple')
      expect(summary[1].isCurrent).toBe(true)
    })
  })

  describe('跳转功能', () => {
    beforeEach(() => {
      for (let i = 1; i <= 3; i++) {
        history.push({
          original: `内容${i}`,
          formatted: `格式化${i}`,
          template: 'default',
        })
      }
    })

    it('应该能够跳转到指定的历史记录', () => {
      const record = history.jumpTo(0)

      expect(record).not.toBeNull()
      expect(record.original).toBe('内容1')
      expect(history.canUndo()).toBe(false)
      expect(history.canRedo()).toBe(true)
    })

    it('跳转到无效索引应该返回null', () => {
      const record = history.jumpTo(10)

      expect(record).toBeNull()
    })
  })

  describe('清空功能', () => {
    it('应该能够清空所有历史记录', () => {
      history.push({
        original: '内容1',
        formatted: '格式化1',
        template: 'default',
      })

      history.clear()

      expect(history.size()).toBe(0)
      expect(history.canUndo()).toBe(false)
      expect(history.canRedo()).toBe(false)
    })
  })

  describe('导出功能', () => {
    it('应该能够导出历史记录', () => {
      history.push({
        original: '内容1',
        formatted: '格式化1',
        template: 'default',
      })

      const exported = history.export()
      const data = JSON.parse(exported)

      expect(data.maxSize).toBe(5)
      expect(data.currentIndex).toBe(0)
      expect(data.history).toHaveLength(1)
      expect(data.history[0].template).toBe('default')
    })
  })
})

describe('工厂函数', () => {
  it('createHistory 应该创建新的历史管理器实例', () => {
    const history1 = createHistory(5)
    const history2 = createHistory(10)

    expect(history1).toBeInstanceOf(FormatHistory)
    expect(history2).toBeInstanceOf(FormatHistory)
    expect(history1).not.toBe(history2)
  })

  it('getGlobalHistory 应该返回单例实例', () => {
    resetGlobalHistory()

    const history1 = getGlobalHistory()
    const history2 = getGlobalHistory()

    expect(history1).toBe(history2)
  })

  it('resetGlobalHistory 应该重置全局实例', () => {
    const history1 = getGlobalHistory()
    history1.push({
      original: '内容',
      formatted: '格式化',
      template: 'default',
    })

    resetGlobalHistory()

    const history2 = getGlobalHistory()
    expect(history2.size()).toBe(0)
  })
})
