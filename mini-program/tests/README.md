# 测试页面使用说明

## 概述

测试页面已从主包中移除，放置在独立的 `tests/` 目录中。这样可以减少主包体积，避免在生产环境中暴露测试接口。

## 目录结构

```
tests/
├── app.json          # 测试页面配置
├── index.js          # 测试入口页面
├── index.wxml        # 测试入口模板
├── index.wxss        # 测试入口样式
├── index.json        # 测试入口配置
└── pages/            # 测试页面目录
    ├── test-events/  # 事件测试
    ├── test-debug/   # 调试测试
    ├── test-search/  # 搜索测试
    └── test-image/   # 图片测试
```

## 如何使用

### 方法1：在微信开发者工具中临时启用

1. 打开 `app.json`
2. 在 `pages` 数组中添加测试页面路径：
   ```json
   "pages": [
     "pages/index/index",
     "tests/index/index",
     "pages/discover/discover",
     ...
   ]
   ```
3. 保存并重新编译
4. 访问测试入口页面

### 方法2：使用分包（推荐用于生产环境）

1. 在 `app.json` 的 `subPackages` 中添加测试分包：
   ```json
   {
     "subPackages": [
       {
         "root": "tests",
         "name": "tests",
         "pages": [
           "index/index",
           "pages/test-events/test-events",
           "pages/test-debug/test-debug",
           "pages/test-search/test-search",
           "pages/test-image/test-image"
         ]
       }
     ]
   }
   ```
2. 使用 `wx.navigateTo({ url: '/tests/index/index' })` 访问

### 方法3：独立测试项目

1. 复制 `tests/` 目录到新项目
2. 使用 `tests/app.json` 作为主配置
3. 在微信开发者工具中打开新项目

## 注意事项

- ⚠️ 测试页面不应在生产环境中使用
- ⚠️ 测试页面可能包含不安全的代码和接口
- ⚠️ 测试页面不应提交到生产环境
- ✅ 建议在开发环境中使用
- ✅ 建议在提交代码前移除测试页面引用

## 清理测试页面引用

如果需要完全移除测试页面，请：

1. 确认 `app.json` 中没有测试页面引用
2. 删除 `tests/` 目录
3. 运行以下命令验证：
   ```bash
   grep -r "test-" app.json
   ```

## 相关文件

- [HIGH_PRIORITY_SOLUTIONS.md](../HIGH_PRIORITY_SOLUTIONS.md) - 解决方案文档
- [FRONTEND_CODE_AUDIT_REPORT.md](../FRONTEND_CODE_AUDIT_REPORT.md) - 代码审计报告