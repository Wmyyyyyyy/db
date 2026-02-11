# 代码风格快速参考

**版本**: 1.0.0  
**更新日期**: 2026-01-29  
**适用范围**: 微信小程序开发

---

## 🚀 快速开始

### 运行代码检查

```bash
# 在项目根目录执行
node mini-program/scripts/check-code-style.js

# 查看详细报告
cat mini-program/CODE_STYLE_CHECK_REPORT.md
```

---

## 📋 常见问题速查

### 1. API兼容性

#### ❌ 错误示例
```javascript
// 使用浏览器API
requestAnimationFrame(callback)
window.location.href = '/page'
document.getElementById('id')
localStorage.setItem('key', 'value')
```

#### ✅ 正确示例
```javascript
// 使用小程序API
setTimeout(callback, 16) // 约60fps
wx.navigateTo({ url: '/pages/page/page' })
wx.createSelectorQuery().select('#id')
wx.setStorageSync('key', 'value')
```

---

### 2. 选择器使用

#### ❌ 错误示例
```javascript
// 组件选择器使用了点号
query.selectAll('.blog-card')  // 这会查找类名，而不是组件

// 类选择器没有点号
query.selectAll('list-item')   // 这会查找组件，而不是类
```

#### ✅ 正确示例
```javascript
// 组件选择器（不带点号）
query.selectAll('blog-card').boundingClientRect()

// 类选择器（带点号）
query.selectAll('.list-item').boundingClientRect()

// ID选择器（带井号）
query.select('#header').boundingClientRect()
```

---

### 3. 函数注释

#### ❌ 错误示例
```javascript
// 没有注释
function loadData(id, options) {
  // ...
}

// 注释不完整
// 加载数据
function loadData(id, options) {
  // ...
}
```

#### ✅ 正确示例
```javascript
/**
 * 加载数据
 * 
 * @param {Number} id - 数据ID
 * @param {Object} options - 配置选项
 * @param {Boolean} [options.cache=true] - 是否使用缓存
 * @param {Number} [options.timeout=5000] - 超时时间（毫秒）
 * @returns {Promise<Object>} 数据对象
 * 
 * @example
 * const data = await loadData(123, { cache: false })
 */
async function loadData(id, options = {}) {
  // 实现代码
}
```

---

### 4. 错误处理

#### ❌ 错误示例
```javascript
// 没有错误处理
const data = await apiCall()

// 只处理成功情况
apiCall().then(result => {
  console.log(result)
})

// 忽略错误
try {
  await apiCall()
} catch (error) {
  // 空的catch块
}
```

#### ✅ 正确示例
```javascript
// 完整的错误处理
try {
  const response = await apiCall()
  
  if (isSuccess(response)) {
    const data = getData(response)
    return data
  } else {
    const message = getErrorMessage(response)
    console.warn('业务错误:', message)
    wx.showToast({ title: message, icon: 'none' })
    return null
  }
} catch (error) {
  console.error('请求失败:', error)
  wx.showToast({ title: '网络请求失败', icon: 'none' })
  throw error
}
```

---

### 5. Promise使用

#### ❌ 错误示例
```javascript
// Promise嵌套（回调地狱）
promise1.then(result1 => {
  promise2.then(result2 => {
    promise3.then(result3 => {
      // 嵌套代码
    })
  })
})

// 不必要的Promise包装
return new Promise((resolve) => {
  resolve(value)
})
```

#### ✅ 正确示例
```javascript
// 使用async/await
async function loadData() {
  const result1 = await promise1
  const result2 = await promise2
  const result3 = await promise3
  return result3
}

// 直接返回Promise
return Promise.resolve(value)
// 或
return value  // async函数会自动包装
```

---

### 6. setTimeout使用

#### ❌ 错误示例
```javascript
// 不必要的箭头函数包装
setTimeout(() => callback(), delay)

// 没有注释说明用途
setTimeout(callback, 16)
```

#### ✅ 正确示例
```javascript
// 直接传递函数
setTimeout(callback, delay)

// 添加注释说明用途
// 使用 setTimeout 替代 requestAnimationFrame（小程序环境兼容）
setTimeout(callback, 16) // 约60fps

// Promise延迟
await new Promise(resolve => setTimeout(resolve, ms))
```

---

## 🎯 代码检查清单

### 提交代码前检查

- [ ] 运行代码风格检查脚本
- [ ] 修复所有错误级别问题
- [ ] 修复重要的警告级别问题
- [ ] 添加必要的注释
- [ ] 测试代码功能正常

### 代码审查检查

- [ ] API使用是否兼容小程序
- [ ] 选择器使用是否正确
- [ ] 函数是否有完整注释
- [ ] 错误处理是否完善
- [ ] 代码风格是否统一

---

## 📝 注释模板

### 文件头注释

```javascript
/**
 * 文件功能描述
 * 提供xxx功能，用于xxx场景
 * 
 * @author 作者名
 * @date 创建日期
 */
```

### 函数注释

```javascript
/**
 * 函数功能描述
 * 
 * @param {Type} paramName - 参数说明
 * @param {Type} [optionalParam] - 可选参数说明
 * @param {Object} options - 配置对象
 * @param {Boolean} [options.cache=true] - 是否缓存
 * @returns {Type} 返回值说明
 * 
 * @throws {Error} 错误说明
 * 
 * @example
 * const result = functionName(param1, param2)
 */
```

### 类注释

```javascript
/**
 * 类功能描述
 * 
 * @class
 * @example
 * const instance = new ClassName(options)
 */
class ClassName {
  /**
   * 构造函数
   * @param {Object} options - 配置选项
   */
  constructor(options) {
    // ...
  }
  
  /**
   * 方法说明
   * @param {Type} param - 参数说明
   * @returns {Type} 返回值说明
   */
  methodName(param) {
    // ...
  }
}
```

### 行内注释

```javascript
// 单行注释：说明下一行代码的作用

/* 多行注释：
 * 说明复杂逻辑
 * 或多个步骤
 */

// TODO: 待办事项说明
// FIXME: 需要修复的问题说明
// NOTE: 重要提示说明
// HACK: 临时解决方案说明
```

---

## 🔧 常用工具函数

### 延迟执行

```javascript
/**
 * 延迟执行
 * @param {Number} ms - 延迟时间（毫秒）
 * @returns {Promise}
 */
function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

// 使用
await delay(1000) // 延迟1秒
```

### 防抖函数

```javascript
/**
 * 防抖函数
 * @param {Function} fn - 要防抖的函数
 * @param {Number} delay - 延迟时间（毫秒）
 * @returns {Function} 防抖后的函数
 */
function debounce(fn, delay = 300) {
  let timer = null
  
  return function(...args) {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      fn.apply(this, args)
    }, delay)
  }
}

// 使用
const debouncedSearch = debounce(search, 300)
```

### 节流函数

```javascript
/**
 * 节流函数
 * @param {Function} fn - 要节流的函数
 * @param {Number} delay - 延迟时间（毫秒）
 * @returns {Function} 节流后的函数
 */
function throttle(fn, delay = 16) {
  let timer = null
  let lastTime = 0
  
  return function(...args) {
    const now = Date.now()
    
    if (now - lastTime < delay) {
      if (timer) clearTimeout(timer)
      timer = setTimeout(() => {
        lastTime = now
        fn.apply(this, args)
      }, delay)
    } else {
      lastTime = now
      fn.apply(this, args)
    }
  }
}

// 使用
const throttledScroll = throttle(onScroll, 16)
```

### 重试函数

```javascript
/**
 * 重试函数
 * @param {Function} fn - 要执行的函数
 * @param {Number} maxRetries - 最大重试次数
 * @param {Number} retryDelay - 重试延迟（毫秒）
 * @returns {Promise} 执行结果
 */
async function retry(fn, maxRetries = 3, retryDelay = 1000) {
  let lastError
  
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn()
    } catch (error) {
      lastError = error
      console.warn(`执行失败，第 ${i + 1} 次重试...`)
      
      if (i < maxRetries - 1) {
        await delay(retryDelay)
      }
    }
  }
  
  throw lastError
}

// 使用
const data = await retry(() => apiCall(), 3, 1000)
```

---

## 📚 参考资源

### 官方文档
- [微信小程序开发文档](https://developers.weixin.qq.com/miniprogram/dev/framework/)
- [小程序API文档](https://developers.weixin.qq.com/miniprogram/dev/api/)

### 项目文档
- [CODE_STYLE_IMPROVEMENTS.md](./CODE_STYLE_IMPROVEMENTS.md) - 详细改进指南
- [TEST_FIX_COMPLETE.md](./TEST_FIX_COMPLETE.md) - 测试修复报告
- [P2_COMPLETE.md](./P2_COMPLETE.md) - P2完成报告

### 代码规范
- [JavaScript代码规范](https://github.com/airbnb/javascript)
- [JSDoc注释规范](https://jsdoc.app/)

---

## 💡 最佳实践

### 1. 优先使用小程序API

```javascript
// ✅ 推荐
wx.request()
wx.setStorageSync()
wx.createSelectorQuery()

// ❌ 避免
fetch()
localStorage
document.querySelector()
```

### 2. 完善的错误处理

```javascript
// ✅ 推荐
try {
  const result = await operation()
  return result
} catch (error) {
  console.error('操作失败:', error)
  wx.showToast({ title: '操作失败', icon: 'none' })
  throw error
}
```

### 3. 清晰的注释

```javascript
// ✅ 推荐
/**
 * 加载用户数据
 * @param {Number} userId - 用户ID
 * @returns {Promise<Object>} 用户对象
 */
async function loadUser(userId) {
  // 实现代码
}
```

### 4. 统一的代码风格

```javascript
// ✅ 推荐
const result = await apiCall()

// ❌ 避免
apiCall().then(result => {
  // 回调嵌套
})
```

### 5. 性能优化

```javascript
// ✅ 推荐：使用防抖/节流
const debouncedSearch = debounce(search, 300)

// ✅ 推荐：批量更新
const updater = new BatchUpdater(this, 16)
updater.add({ key: value })
```

---

## 🎉 总结

### 核心原则

1. **兼容性优先** - 使用小程序API
2. **注释完善** - 代码即文档
3. **错误处理** - 完善的异常处理
4. **风格统一** - 保持一致性
5. **性能优化** - 关注用户体验

### 检查流程

1. 编写代码
2. 添加注释
3. 运行检查脚本
4. 修复问题
5. 提交代码

### 持续改进

- 定期运行代码检查
- 及时修复发现的问题
- 分享最佳实践
- 更新开发文档

---

**版本**: 1.0.0  
**更新日期**: 2026-01-29  
**维护者**: Kiro AI Assistant

---

**祝编码愉快！** 🚀
