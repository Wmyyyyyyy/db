# TDD (测试驱动开发) 实现计划

## 概述

本文档描述了为项目实现测试驱动开发 (TDD) 的详细计划，包括测试策略、工具选择、实施步骤和预期成果。

## 1. 当前状态分析

### 1.1 现有测试基础设施

- **Vue Test Utils**: 已配置，用于 Vue 组件测试
- **Vitest**: 项目使用 Vitest 作为测试运行器
- **测试目录结构**:
  - `tests/`: 根级别测试目录
  - `src/components/**/__tests__/`: 组件级测试目录

### 1.2 现有测试覆盖范围

- `BlogCard.vue`: 已有示例测试
- `BlogList.vue`: 需要补充测试
- 其他组件: 基本无测试覆盖

## 2. 测试策略

### 2.1 测试金字塔

```
         E2E Tests (5%)
            ▲
            │
     Integration Tests (15%)
            ▲
            │
      Unit Tests (80%)
            ▲
            │
```

### 2.2 测试类型定义

| 测试类型 | 示例 | 执行频率 | 工具 | 覆盖目标 |
|---------|------|---------|------|----------|
| 单元测试 | 业务逻辑、工具函数、独立组件 | 每次提交 | Vitest + Vue Test Utils | 60%+ |
| 集成测试 | API 交互、组件组合 | 每次提交 | Vitest + MSW | 25%+ |
| E2E 测试 | 关键用户流程 | 每日/每次部署 | Playwright/Cypress | 关键路径 100% |

## 3. 工具和技术栈

### 3.1 核心测试工具

```json
{
  "testing": {
    "runner": "vitest",
    "vue": "@vue/test-utils",
    "coverage": "vitest-coverage-v8",
    "mocking": "vitest-mock-extended",
    "apiMocking": "msw",
    "e2e": "playwright"
  }
}
```

## 4. 测试实施计划

### 阶段一：基础设施搭建 (Week 1)

#### 1.1 确认和配置测试工具
```bash
# 安装/更新依赖
npm install --save-dev vitest @vitest/ui vitest-coverage-v8
npm install --save-dev @vue/test-utils
npm install --save-dev msw msw-sw
```

#### 1.2 创建测试工具目录结构

```
tests/
├── setup.ts                    # 全局测试配置
├── mocks/                      # Mock 数据
│   ├── api.mock.ts
│   ├── blogs.mock.ts
│   └── users.mock.ts
├── utils/                      # 测试工具函数
├── unit/                       # 单元测试
├── integration/                 # 集成测试
└── e2e/                        # E2E 测试
```

### 阶段二：单元测试实施 (Week 2-3)

#### 2.1 工具函数测试优先级

| 文件 | 优先级 | 测试点 | 预计工时 |
|------|--------|--------|----------|
| `src/utils/format.js` | P0 | 日期格式化、数字格式化、文本截断 | 2h |
| `src/utils/response.js` | P0 | isSuccess, getData, getPaginatedData | 1.5h |
| `src/utils/debounce.js` | P1 | 防抖功能 | 1h |
| `src/utils/sanitize.js` | P0 | XSS 防护、HTML 清理 | 2h |

#### 2.2 Store 测试优先级

| Store | 优先级 | 测试点 | 预计工时 |
|-------|--------|--------|----------|
| `auth.js` | P0 | 登录、登出、token 管理 | 3h |
| `user.js` | P0 | 用户信息获取、更新 | 2h |
| `app.js` | P1 | 主题切换、通知状态 | 1.5h |

### 阶段三：组件测试实施 (Week 3-4)

#### 3.1 组件测试优先级

| 组件 | 优先级 | 测试点 | 预计工时 |
|------|--------|--------|----------|
| `BlogCard.vue` | P0 | 渲染、点击事件、标签显示、响应式 | 2h |
| `Header.vue` | P0 | 导航、移动菜单、用户菜单、登录状态 | 3h |
| `Footer.vue` | P1 | 链接渲染、布局 | 1h |
| `SearchBox.vue` | P0 | 搜索输入、搜索按钮、结果展示 | 2h |

### 阶段四：集成测试实施 (Week 4-5)

#### 4.1 API 集成测试 (使用 MSW)

#### 4.2 组件集成测试

### 阶段五：E2E 测试实施 (Week 5-6)

#### 5.1 关键用户流程测试

| 流程 | 测试场景 | 优先级 |
|------|---------|--------|
| 认证流程 | 注册、登录、登出、错误处理 | P0 |
| 博客流程 | 查看、搜索、创建、编辑、删除 | P0 |
| 用户流程 | 个人主页、设置、关注用户 | P1 |

## 5. 测试覆盖率目标

### 5.1 覆盖率目标

| 模块 | 目标覆盖率 | 当前 | 状态 |
|------|-----------|------|------|
| Utils | 90% | - | ⏳ |
| Stores | 85% | - | ⏳ |
| API | 80% | - | ⏳ |
| Components | 75% | - | ⏳ |
| Views | 70% | - | ⏳ |
| Overall | 75% | - | ⏳ |

## 6. 实施时间表

| 阶段 | 任务 | 开始日期 | 结束日期 |
|------|------|---------|---------|
| 阶段一 | 基础设施搭建 | Week 1 Day 1-3 | TBA |
| 阶段二 | 单元测试实施 | Week 1 Day 4 - Week 3 | TBA |
| 阶段三 | 组件测试实施 | Week 3 - Week 4 | TBA |
| 阶段四 | 集成测试实施 | Week 4 - Week 5 | TBA |
| 阶段五 | E2E 测试实施 | Week 5 - Week 6 | TBA |

## 7. 下一步行动

### 立即行动 (本周)

1. [ ] 确认当前测试工具版本
2. [ ] 创建测试目录结构
3. [ ] 编写第一个工具函数测试
4. [ ] 设置 CI/CD 测试流程

### 短期目标 (本月)

1. [ ] 完成所有工具函数测试
2. [ ] 完成所有 Store 测试
3. [ ] 完成核心组件测试
4. [ ] 达到 50% 覆盖率
