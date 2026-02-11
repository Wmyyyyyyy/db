# 小程序QA功能移除计划

## 需要清理的文件

### 1. 核心工具文件
- `mini-program/utils/navigation.js` - 移除question路由
- `mini-program/utils/smart-preloader.js` - 移除qa预加载配置
- `mini-program/wxutil.js` - 移除question测试类型

### 2. 测试文件
- `mini-program/utils/navigation.test.js` - 移除question相关测试
- `mini-program/utils/virtual-list-tester.js` - 移除question卡片测试

### 3. 检查但可能不需要修改的文件
- `mini-program/app.json` - 已确认无qa配置
- `mini-program/subpages/qa/` - 已确认不存在

## 清理策略

### navigation.js
```javascript
// 删除
question: '/subpages/qa/detail/detail',

// 更新注释
@param {String} type - 内容类型 (blog, column, dynamic, user)
```

### smart-preloader.js
```javascript
// 删除
'pages/discover/discover': ['subpages/qa/list/list', ...]
'subpages/qa/': 'qa',
```

### wxutil.js
```javascript
// 删除
testTypes: ['blog', 'question', 'column', 'user']
// 改为
testTypes: ['blog', 'column', 'user']

// 删除问题相关的console.log
```

### navigation.test.js
```javascript
// 删除所有question相关的测试用例
- navigateToQuestionDetail测试
- question路由测试
- question对象自动跳转测试
```

### virtual-list-tester.js
```javascript
// 删除
{ name: '问答卡片显示测试', fn: () => this.testQuestionCardDisplay() }
testQuestionCardDisplay()函数

// 删除tags中的question
tags = ['recommend', 'blog', 'column', 'dynamic']

// 删除types中的question
types = ['blog', 'column', 'dynamic']
```

## 执行顺序

1. ✅ 核心工具文件（navigation.js, smart-preloader.js, wxutil.js）
2. ✅ 测试文件（可选，因为是测试代码）
3. ✅ 验证构建

## 验证方法

1. 搜索代码中是否还有 `question` 或 `qa` 关键词
2. 检查是否有编译错误
3. 测试小程序基本功能是否正常
