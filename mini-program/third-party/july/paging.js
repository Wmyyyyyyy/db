const { get } = require('../../utils/request')
const { isSuccess, getData } = require('../../utils/response')

class JulyPaging {
  constructor(url, params = {}, page = 1, size = 16) {
    this.url = url
    this.page = page
    this.size = size
    this.params = params

    this.hasMore = true
    this.locker = false
    this.accumulator = []
  }

  async getMore() {
    if (!this.hasMore) return null
    if (!this._getLocker()) return null

    try {
      const data = await this._getData()
      return data
    } catch (error) {
      console.error('[JulyPaging] 获取数据失败:', error)
      return null
    } finally {
      this._releaseLocker()
    }
  }

  async _getData() {
    const params = this._getMergeParams()

    const response = await get(this.url, params)
    if (!isSuccess(response)) {
      console.warn('[JulyPaging] API响应失败:', response && response.message)
      return null
    }

    const payload = getData(response) || {}
    const items = Array.isArray(payload.items) ? payload.items : []

    if (items.length === 0 || items.length < this.size) {
      this.hasMore = false
    }

    this.accumulator = this.accumulator.concat(items)
    this.page++

    return {
      hasMore: this.hasMore,
      items,
      accumulator: this.accumulator
    }
  }

  _getMergeParams() {
    this.params = Object.assign({}, this.params, { page: this.page, size: this.size })
    return this.params
  }

  _getLocker() {
    if (this.locker) return false
    this.locker = true
    return true
  }

  _releaseLocker() {
    this.locker = false
  }
}

module.exports = { JulyPaging }
