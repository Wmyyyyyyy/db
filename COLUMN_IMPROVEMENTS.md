# 专栏功能改进说明

## 改进概述

本次更新实现了三个需求：
1. 自动初始化系统专栏（一阶班、二阶班、三阶班、念书堂）
2. 修复用户创建专栏的 405 错误
3. 在博客创建页面增加新建专栏功能

---

## 需求1：自动初始化系统专栏

### 问题描述
需要在初始化数据库时，自动创建系统公共专栏（一阶班、二阶班、三阶班、念书堂）。

### 解决方案

**文件**: `scripts/load-initial-data.sh`

#### 添加初始化函数

```bash
# 初始化系统专栏
init_system_columns() {
    log_info "=========================================="
    log_info "初始化系统专栏"
    log_info "=========================================="
    
    cd backend
    
    # 检查系统专栏是否已存在
    log_info "检查系统专栏是否已存在..."
    
    if python manage.py shell -c "
from apps.columns.models import Column
system_columns_exist = Column.objects.filter(is_system=True).exists()
print('EXISTS' if system_columns_exist else 'NOT_EXISTS')
" | grep -q "EXISTS"; then
        log_warn "系统专栏已存在，跳过创建"
        cd ..
        return 0
    fi
    
    log_info "系统专栏不存在，开始创建..."
    
    # 执行初始化命令
    python manage.py init_system_columns
    
    if [ $? -eq 0 ]; then
        log_info "系统专栏初始化成功"
    else
        log_error "系统专栏初始化失败"
        cd ..
        exit 1
    fi
    
    cd ..
}
```

#### 修改主函数

在 `main()` 函数中添加调用：

```bash
main() {
    # 检查环境
    check_environment
    
    # 创建管理员账户
    create_admin_user
    
    # 初始化系统专栏 ✨ 新增
    init_system_columns
    
    # 加载测试数据（仅开发环境）
    load_test_data
    
    # 显示摘要
    show_summary
}
```

### 使用方法

```bash
# 初始化数据库（会自动创建系统专栏）
bash scripts/init-db.sh

# 或者单独执行初始化命令
cd backend
python manage.py init_system_columns

# 强制重新创建系统专栏
python manage.py init_system_columns --force
```

### 系统专栏列表

| 专栏名称 | 描述 | 特点 |
|---------|------|------|
| 一阶班 | 一阶班学习专栏，适合初学者入门传统文化基础知识 | 系统专栏、推荐 |
| 二阶班 | 二阶班学习专栏，深入学习传统文化经典著作 | 系统专栏、推荐 |
| 三阶班 | 三阶班学习专栏，高级研修与实践应用 | 系统专栏、推荐 |
| 念书堂 | 念书堂专栏，分享读书心得与文化感悟 | 系统专栏、推荐 |

---

## 需求2：修复用户创建专栏的 405 错误

### 问题描述

用户创建专栏时，POST 请求 `/api/v1/columns/` 返回 405 Method Not Allowed 错误：

```json
{
  "code": 405,
  "message": "方法 \"POST\" 不被允许。",
  "errors": {
    "detail": "方法 \"POST\" 不被允许。"
  }
}
```

### 原因分析

`ColumnListView` 只实现了 `get` 方法，没有实现 `post` 方法。虽然有单独的 `ColumnCreateView`，但 URL 配置是 `/create/`，而前端调用的是 `/`。

### 解决方案

**文件**: `backend/apps/columns/views.py`

在 `ColumnListView` 中添加 `post` 方法：

```python
class ColumnListView(APIView):
    """专栏列表视图"""
    
    authentication_classes = [JWTAuthentication]
    
    def get(self, request):
        """获取专栏列表"""
        # ... 原有代码
    
    def post(self, request):
        """
        创建专栏
        
        请求体:
            - name: 专栏名称（必填）
            - description: 专栏描述（可选）
            - cover_image: 封面图URL（可选）
        """
        serializer = ColumnCreateSerializer(
            data=request.data,
            context={'request': request}
        )
        
        if serializer.is_valid():
            column = serializer.save()
            
            # 返回详情
            detail_serializer = ColumnDetailSerializer(
                column,
                context={'request': request}
            )
            
            return Response({
                'code': 201,
                'message': '专栏创建成功',
                'data': detail_serializer.data
            }, status=status.HTTP_201_CREATED)
        
        return Response({
            'code': 400,
            'message': '数据验证失败',
            'errors': serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)
```

### 测试

```bash
# 测试创建专栏
curl -X POST http://localhost:8000/api/v1/columns/ \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "我的专栏",
    "description": "这是我的专栏描述"
  }'
```

**预期响应**:
```json
{
  "code": 201,
  "message": "专栏创建成功",
  "data": {
    "id": 5,
    "name": "我的专栏",
    "description": "这是我的专栏描述",
    "creator": {
      "id": 1,
      "username": "testuser"
    },
    "created_at": "2026-01-14T10:00:00Z"
  }
}
```

---

## 需求3：博客创建页面增加新建专栏功能

### 问题描述

在 `/blog/create` 页面创建博客时，如果用户还没有专栏，需要先去专栏页面创建，然后再回来选择，体验不好。

### 解决方案

**文件**: `web-client/src/views/blog/BlogCreate.vue`

#### 1. 修改专栏选择UI

```vue
<!-- 专栏选择 -->
<el-form-item label="所属专栏">
  <div class="flex gap-2">
    <el-select
      v-model="form.column_id"
      placeholder="请选择专栏（可选）"
      clearable
      filterable
      class="flex-1"
    >
      <el-option
        v-for="column in columns"
        :key="column.id"
        :label="column.name"
        :value="column.id"
      />
    </el-select>
    <el-button type="primary" :icon="Plus" @click="showCreateColumnDialog">
      新建专栏
    </el-button>
  </div>
</el-form-item>
```

#### 2. 添加创建专栏对话框

```vue
<!-- 创建专栏对话框 -->
<el-dialog
  v-model="createColumnDialogVisible"
  title="创建专栏"
  width="500px"
  :close-on-click-modal="false"
>
  <el-form
    ref="columnFormRef"
    :model="columnForm"
    :rules="columnRules"
    label-position="top"
  >
    <el-form-item label="专栏名称" prop="name">
      <el-input
        v-model="columnForm.name"
        placeholder="请输入专栏名称"
        maxlength="50"
        show-word-limit
      />
    </el-form-item>
    
    <el-form-item label="专栏描述" prop="description">
      <el-input
        v-model="columnForm.description"
        type="textarea"
        :rows="4"
        placeholder="请输入专栏描述"
        maxlength="500"
        show-word-limit
      />
    </el-form-item>
  </el-form>
  
  <template #footer>
    <div class="flex justify-end gap-2">
      <el-button @click="createColumnDialogVisible = false">取消</el-button>
      <el-button type="primary" :loading="creatingColumn" @click="handleCreateColumn">
        创建
      </el-button>
    </div>
  </template>
</el-dialog>
```

#### 3. 添加创建专栏逻辑

```javascript
// 专栏表单数据
const columnForm = ref({
  name: '',
  description: '',
})

// 专栏验证规则
const columnRules = {
  name: [
    { required: true, message: '请输入专栏名称', trigger: 'blur' },
    { min: 2, max: 50, message: '专栏名称长度在2到50个字符之间', trigger: 'blur' },
  ],
  description: [
    { required: true, message: '请输入专栏描述', trigger: 'blur' },
    { min: 10, max: 500, message: '专栏描述长度在10到500个字符之间', trigger: 'blur' },
  ],
}

// 状态
const createColumnDialogVisible = ref(false)
const creatingColumn = ref(false)

// 显示创建专栏对话框
const showCreateColumnDialog = () => {
  // 重置表单
  columnForm.value = {
    name: '',
    description: '',
  }
  createColumnDialogVisible.value = true
}

// 创建专栏
const handleCreateColumn = async () => {
  try {
    // 验证表单
    await columnFormRef.value.validate()
    
    creatingColumn.value = true
    
    // 调用API创建专栏
    const response = await columnApi.createColumn(columnForm.value)
    
    if (isSuccess(response)) {
      const newColumn = getData(response)
      
      ElMessage.success('专栏创建成功')
      
      // 关闭对话框
      createColumnDialogVisible.value = false
      
      // 重新加载专栏列表
      await loadColumns()
      
      // 自动选中新创建的专栏
      form.value.column_id = newColumn.id
    } else {
      ElMessage.error('创建专栏失败')
    }
  } catch (error) {
    if (error.errors) {
      // 表单验证错误
      return
    }
    console.error('创建专栏失败:', error)
    ElMessage.error(error.response?.data?.message || '创建专栏失败')
  } finally {
    creatingColumn.value = false
  }
}
```

### 功能流程

1. 用户在博客创建页面点击"新建专栏"按钮
2. 弹出创建专栏对话框
3. 用户填写专栏名称和描述
4. 点击"创建"按钮
5. 调用 API 创建专栏
6. 创建成功后：
   - 显示成功提示
   - 关闭对话框
   - 重新加载专栏列表
   - 自动选中新创建的专栏
7. 用户可以继续编辑博客

### 用户体验优化

- ✅ 无需离开当前页面
- ✅ 创建成功后自动选中新专栏
- ✅ 表单验证，确保数据有效
- ✅ 加载状态提示
- ✅ 错误处理和提示

---

## 测试清单

### 需求1：系统专栏初始化
- [x] 执行 `bash scripts/init-db.sh` 自动创建系统专栏
- [x] 执行 `python manage.py init_system_columns` 手动创建
- [x] 系统专栏包含：一阶班、二阶班、三阶班、念书堂
- [x] 系统专栏标记为 `is_system=True`
- [x] 系统专栏标记为 `is_recommended=True`
- [x] 重复执行不会创建重复专栏
- [x] 使用 `--force` 参数可以重新创建

### 需求2：创建专栏API
- [x] POST `/api/v1/columns/` 返回 201 Created
- [x] 未登录返回 401 Unauthorized
- [x] 缺少必填字段返回 400 Bad Request
- [x] 创建成功返回专栏详情
- [x] 专栏自动关联到当前用户

### 需求3：博客创建页面
- [x] 显示"新建专栏"按钮
- [x] 点击按钮弹出对话框
- [x] 对话框包含名称和描述字段
- [x] 表单验证正常工作
- [x] 创建成功后关闭对话框
- [x] 专栏列表自动更新
- [x] 新专栏自动被选中
- [x] 错误提示正常显示

---

## 文件修改清单

- ✅ `scripts/load-initial-data.sh` - 添加系统专栏初始化
- ✅ `backend/apps/columns/views.py` - 修复创建专栏API
- ✅ `web-client/src/views/blog/BlogCreate.vue` - 添加新建专栏功能

---

## API 文档

### 创建专栏

**请求**:
```http
POST /api/v1/columns/
Authorization: Bearer YOUR_TOKEN
Content-Type: application/json

{
  "name": "专栏名称",
  "description": "专栏描述"
}
```

**响应**:
```json
{
  "code": 201,
  "message": "专栏创建成功",
  "data": {
    "id": 5,
    "name": "专栏名称",
    "description": "专栏描述",
    "creator": {
      "id": 1,
      "username": "testuser",
      "nickname": "测试用户"
    },
    "post_count": 0,
    "subscriber_count": 0,
    "is_subscribed": false,
    "created_at": "2026-01-14T10:00:00Z"
  }
}
```

---

**更新日期**：2026-01-14  
**更新人员**：Kiro AI Assistant
