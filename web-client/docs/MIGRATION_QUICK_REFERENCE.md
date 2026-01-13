# 迁移快速参考

## 📋 文件清单（按优先级）

### 🔴 第1-3天：高优先级

| # | 文件 | 路径 | 预计时间 | 状态 |
|---|------|------|----------|------|
| 1 | BlogCard.vue | `components/blog/` | 30分钟 | ✅ 已完成 |
| 2 | BlogDetail.vue | `views/blog/` | 30分钟 | ✅ 已完成 |
| 3 | CommentItem.vue | `components/comment/` | 20分钟 | ✅ 已完成 |
| 4 | QuestionCard.vue | `components/qa/` | 30分钟 | ✅ 已完成 |
| 5 | QuestionDetail.vue | `views/qa/` | 40分钟 | ✅ 已完成 |

### 🟡 第4-5天：中优先级

| # | 文件 | 路径 | 预计时间 | 状态 |
|---|------|------|----------|------|
| 6 | ColumnCard.vue | `components/column/` | 30分钟 | ✅ 已完成 |
| 7 | ColumnSubscriptionCard.vue | `components/column/` | 30分钟 | ✅ 已完成 |
| 8 | UserCard.vue | `components/user/` | 40分钟 | ✅ 已完成 |
| 9 | Home.vue | `views/` | 30分钟 | ✅ 已完成 |
| 10 | SearchResult.vue | `views/search/` | 20分钟 | ✅ 已完成 |
| 11 | Header.vue | `components/common/` | 30分钟 | ✅ 已完成 |
| 12 | Settings.vue | `views/user/` | 20分钟 | ✅ 已完成 |

---

## ⚡ 快速迁移步骤

### 1️⃣ 导入组件

```vue
<script setup>
import UserInfo from '@/components/common/UserInfo.vue'
</script>
```

### 2️⃣ 替换代码

```vue
<!-- 删除旧代码 -->
<!-- <img :src="user.avatar_url" ... /> -->
<!-- <span>{{ user.username }}</span> -->

<!-- 使用新组件 -->
<UserInfo :user="user" avatar-size="md" />
```

### 3️⃣ 测试验证

- [ ] 显示正常
- [ ] 响应式正常
- [ ] 功能正常

---

## 🎨 常用配置

### 小尺寸（列表项）
```vue
<UserInfo 
  :user="user" 
  avatar-size="sm"
  name-size="sm"
/>
```

### 中尺寸（卡片）
```vue
<UserInfo 
  :user="user" 
  avatar-size="md"
  name-size="base"
  name-weight="medium"
/>
```

### 大尺寸（详情页）
```vue
<UserInfo 
  :user="user" 
  avatar-size="lg"
  name-size="lg"
  name-weight="semibold"
  clickable
  @click="goToProfile"
/>
```

### 带额外信息
```vue
<UserInfo :user="user">
  <template #extra>
    <p class="text-sm text-slate-500">{{ user.bio }}</p>
  </template>
</UserInfo>
```

---

## ✅ 每日检查清单

### 迁移前
- [ ] 阅读文件当前代码
- [ ] 确定需要替换的部分
- [ ] 确定配置参数

### 迁移中
- [ ] 导入组件
- [ ] 替换代码
- [ ] 删除旧代码
- [ ] 删除旧函数

### 迁移后
- [ ] 本地测试
- [ ] 检查响应式
- [ ] 检查功能
- [ ] Git 提交

---

## 🔧 Git 提交模板

```bash
# 单个文件
git add src/components/blog/BlogCard.vue
git commit -m "refactor(blog): 迁移 BlogCard 到 UserInfo 组件"

# 多个文件
git add src/components/blog/*.vue
git commit -m "refactor(blog): 迁移博客相关组件到 UserInfo"
```

---

## 📞 快速链接

- [完整清单](./MIGRATION_CHECKLIST.md)
- [快速开始](../src/components/common/QUICK_START.md)
- [迁移指南](../src/components/common/MIGRATION_GUIDE.md)
- [组件文档](../src/components/common/README.md)

---

## 💡 提示

- 每完成一个文件就提交一次
- 遇到问题先查看文档
- 保持原有功能不变
- 测试后再继续下一个

---

**状态图例**:
- ⬜ 待开始
- 🟦 进行中
- ✅ 已完成
- ❌ 有问题

**更新此文档**: 完成一个文件后，将状态从 ⬜ 改为 ✅
