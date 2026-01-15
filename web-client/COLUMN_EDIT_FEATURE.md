# 专栏编辑功能实现

## 功能概述

实现了专栏编辑功能，允许专栏作者修改专栏的封面、名称和描述。

## 实现内容

### 1. 创建专栏编辑页面

**文件**: `web-client/src/views/column/ColumnEdit.vue`

**功能**:
- ✅ 加载专栏详情并填充表单
- ✅ 修改专栏名称（2-100字符）
- ✅ 修改专栏描述（10-500字符）
- ✅ 上传/更换专栏封面图
- ✅ 移除封面图
- ✅ 表单验证
- ✅ 保存修改
- ✅ 取消编辑

**页面结构**:
```vue
<template>
  <div class="column-edit-page">
    <!-- 页面标题 -->
    <h1>编辑专栏</h1>
    
    <!-- 表单 -->
    <el-form>
      <!-- 专栏名称 -->
      <el-form-item label="专栏名称">
        <el-input v-model="form.name" />
      </el-form-item>
      
      <!-- 专栏描述 -->
      <el-form-item label="专栏描述">
        <el-input type="textarea" v-model="form.description" />
      </el-form-item>
      
      <!-- 封面图上传 -->
      <el-form-item label="专栏封面">
        <el-upload>
          <!-- 上传区域 -->
        </el-upload>
      </el-form-item>
      
      <!-- 操作按钮 -->
      <el-button @click="handleSave">保存修改</el-button>
      <el-button @click="handleCancel">取消</el-button>
    </el-form>
  </div>
</template>
```

### 2. 添加路由配置

**文件**: `web-client/src/router/index.js`

```javascript
{
  path: '/columns/:id/edit',
  name: 'ColumnEdit',
  component: () => import('@/views/column/ColumnEdit.vue'),
  meta: { requiresAuth: true },
}
```

**路由保护**:
- ✅ 需要登录才能访问
- ✅ 页面内验证是否为专栏作者

### 3. 修改专栏详情页

**文件**: `web-client/src/views/column/ColumnDetail.vue`

**新增功能**:
- ✅ 添加"编辑专栏"按钮（只有作者可见）
- ✅ 添加 `isAuthor` 计算属性判断当前用户是否为作者
- ✅ 点击编辑按钮跳转到编辑页面

**按钮显示逻辑**:
```javascript
// 只有专栏作者才能看到编辑按钮
const isAuthor = computed(() => {
  return authStore.isAuthenticated && 
         column.value && 
         authStore.user && 
         column.value.author?.id === authStore.user.id
})
```

## 使用流程

### 1. 访问专栏详情页
```
http://localhost:5173/columns/1
```

### 2. 点击"编辑专栏"按钮
- 只有专栏作者才能看到此按钮
- 点击后跳转到编辑页面

### 3. 编辑专栏信息
```
http://localhost:5173/columns/1/edit
```

**可编辑内容**:
- 专栏名称（必填，2-100字符）
- 专栏描述（必填，10-500字符）
- 专栏封面（可选，支持JPG/PNG，最大5MB）

### 4. 上传封面图
- 点击上传区域选择图片
- 支持格式：JPG、JPEG、PNG、GIF、WebP
- 最大大小：5MB
- 建议尺寸：1200x400px
- 上传成功后显示预览
- 可以点击删除按钮移除封面

### 5. 保存修改
- 点击"保存修改"按钮
- 系统验证表单数据
- 弹出确认对话框
- 保存成功后跳转回专栏详情页

### 6. 取消编辑
- 点击"取消"按钮
- 弹出确认对话框
- 确认后返回专栏详情页

## API接口

### 更新专栏
```
PUT /api/v1/columns/{id}/
```

**请求体**:
```json
{
  "name": "专栏名称",
  "description": "专栏描述",
  "cover_image": "http://localhost:8000/media/uploads/images/xxx.jpg"
}
```

**响应**:
```json
{
  "code": 200,
  "message": "更新成功",
  "data": {
    "id": 1,
    "name": "专栏名称",
    "description": "专栏描述",
    "cover_image": "http://localhost:8000/media/uploads/images/xxx.jpg",
    "author": {
      "id": 1,
      "username": "testuser"
    },
    "created_at": "2026-01-14T10:00:00Z",
    "updated_at": "2026-01-14T11:00:00Z"
  }
}
```

## 权限控制

### 前端权限
1. **路由级别**: 需要登录才能访问编辑页面
2. **页面级别**: 加载专栏后验证是否为作者
3. **UI级别**: 只有作者才能看到编辑按钮

### 后端权限
**文件**: `backend/apps/columns/views.py`

```python
def put(self, request, column_id):
    """更新专栏"""
    column = get_object_or_404(Column, id=column_id, status='active')
    
    # 系统专栏不可修改
    if column.is_system:
        return Response({
            'code': 403,
            'message': '系统专栏不可修改'
        }, status=status.HTTP_403_FORBIDDEN)
    
    # 验证权限（只有作者可以更新）
    if column.author != request.user:
        return Response({
            'code': 403,
            'message': '无权限操作'
        }, status=status.HTTP_403_FORBIDDEN)
    
    # 更新专栏...
```

## 表单验证

### 前端验证
```javascript
const rules = {
  name: [
    { required: true, message: '请输入专栏名称', trigger: 'blur' },
    { min: 2, max: 100, message: '专栏名称长度在2到100个字符之间', trigger: 'blur' },
  ],
  description: [
    { required: true, message: '请输入专栏描述', trigger: 'blur' },
    { min: 10, max: 500, message: '专栏描述长度在10到500个字符之间', trigger: 'blur' },
  ],
}
```

### 后端验证
**文件**: `backend/apps/columns/serializers.py`

```python
class ColumnUpdateSerializer(serializers.ModelSerializer):
    def validate_name(self, value):
        if not value or not value.strip():
            raise serializers.ValidationError('专栏名称不能为空')
        if len(value) > 100:
            raise serializers.ValidationError('专栏名称长度不能超过100个字符')
        return value.strip()
```

## 封面图处理

### 上传流程
1. 用户选择图片
2. 前端验证（类型、大小）
3. 调用上传API
4. 后端处理图片（压缩、调整尺寸）
5. 返回完整URL
6. 前端显示预览

### 图片规格
- **格式**: JPG、PNG、GIF、WebP
- **大小**: 最大5MB
- **建议尺寸**: 1200x400px（3:1比例）
- **输出格式**: JPEG（压缩质量85%）
- **最大尺寸**: 1920x1920px（自动缩放）

## 用户体验优化

### 1. 加载状态
- ✅ 页面加载时显示加载动画
- ✅ 保存时按钮显示"保存中..."
- ✅ 上传图片时显示上传进度

### 2. 错误处理
- ✅ 表单验证错误提示
- ✅ 网络请求失败提示
- ✅ 权限不足提示
- ✅ 专栏不存在提示

### 3. 确认对话框
- ✅ 保存前确认
- ✅ 取消前确认（防止误操作）

### 4. 成功反馈
- ✅ 保存成功提示
- ✅ 自动跳转回详情页

## 测试清单

### 功能测试
- [ ] 访问编辑页面加载专栏信息
- [ ] 修改专栏名称
- [ ] 修改专栏描述
- [ ] 上传新封面图
- [ ] 移除封面图
- [ ] 保存修改成功
- [ ] 取消编辑返回详情页

### 权限测试
- [ ] 未登录用户无法访问编辑页面
- [ ] 非作者无法看到编辑按钮
- [ ] 非作者访问编辑URL被拒绝
- [ ] 系统专栏无法编辑

### 验证测试
- [ ] 专栏名称为空提示错误
- [ ] 专栏名称过短提示错误
- [ ] 专栏名称过长提示错误
- [ ] 专栏描述为空提示错误
- [ ] 专栏描述过短提示错误
- [ ] 专栏描述过长提示错误
- [ ] 上传非图片文件提示错误
- [ ] 上传超大文件提示错误

### UI测试
- [ ] 编辑按钮只对作者显示
- [ ] 表单正确填充现有数据
- [ ] 封面图正确显示
- [ ] 删除按钮正常工作
- [ ] 响应式布局正常

## 相关文件

### 新增文件
- ✅ `web-client/src/views/column/ColumnEdit.vue` - 专栏编辑页面

### 修改文件
- ✅ `web-client/src/router/index.js` - 添加编辑路由
- ✅ `web-client/src/views/column/ColumnDetail.vue` - 添加编辑按钮

### 依赖文件
- ✅ `web-client/src/api/column.js` - 专栏API（已有updateColumn方法）
- ✅ `web-client/src/api/upload.js` - 上传API
- ✅ `backend/apps/columns/views.py` - 后端视图（已有PUT方法）
- ✅ `backend/apps/columns/serializers.py` - 序列化器（已有ColumnUpdateSerializer）

## 注意事项

1. **系统专栏**: 系统专栏（一阶班、二阶班等）不可编辑
2. **权限验证**: 前后端都要验证用户权限
3. **图片URL**: 后端返回完整URL，前端直接使用
4. **表单验证**: 前后端都要进行数据验证
5. **错误处理**: 提供友好的错误提示

## 未来改进

- [ ] 添加专栏删除功能
- [ ] 支持批量管理专栏文章
- [ ] 添加专栏统计数据
- [ ] 支持专栏分类管理
- [ ] 添加专栏协作者功能

---

**实现日期**: 2026-01-14  
**实现人员**: Kiro AI Assistant  
**状态**: ✅ 已完成
