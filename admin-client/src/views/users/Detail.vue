<template>
  <PageContainer title="用户详情" :loading="loading">
    <template #actions>
      <el-button :icon="ArrowLeft" @click="goBack">返回列表</el-button>
    </template>

    <div v-if="userDetail" class="detail-content">
      <!-- 基本信息 -->
      <section class="detail-section">
        <div class="section-header">
          <h3 class="section-title">基本信息</h3>
          <el-button type="primary"
:icon="Edit" @click="handleEdit"
            >编辑</el-button
          >
        </div>
        <el-descriptions :column="2" border>
          <el-descriptions-item label="用户ID">{{
            userDetail.id
          }}</el-descriptions-item>
          <el-descriptions-item label="用户名">{{
            userDetail.username
          }}</el-descriptions-item>
          <el-descriptions-item label="真实姓名">{{
            userDetail.real_name || "-"
          }}</el-descriptions-item>
          <el-descriptions-item label="邮箱">{{
            userDetail.email
          }}</el-descriptions-item>
          <el-descriptions-item label="昵称">{{
            userDetail.nickname || "-"
          }}</el-descriptions-item>
          <el-descriptions-item label="角色">
            <el-tag
v-if="userDetail.role === 'admin'" type="danger"
              >管理员</el-tag
            >
            <el-tag v-else type="info">普通用户</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag
v-if="userDetail.status === 'active'" type="success"
              >正常</el-tag
            >
            <el-tag
v-else-if="userDetail.status === 'disabled'" type="warning"
              >禁用</el-tag
            >
            <el-tag v-else type="info">已删除</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="注册时间" :span="2">
            {{ formatDate(userDetail.created_at) }}
          </el-descriptions-item>
          <el-descriptions-item label="个人简介" :span="2">
            {{ userDetail.bio || "-" }}
          </el-descriptions-item>
        </el-descriptions>
      </section>

      <!-- 编辑对话框 -->
      <el-dialog
        v-model="editDialogVisible"
        title="编辑用户信息"
        width="500px"
        :close-on-click-modal="false"
      >
        <el-form
          ref="editFormRef"
          :model="editForm"
          :rules="editRules"
          label-width="80px"
        >
          <el-form-item label="邮箱" prop="email">
            <el-input v-model="editForm.email" placeholder="请输入邮箱" />
          </el-form-item>
          <el-form-item label="真实姓名" prop="real_name">
            <el-input
              v-model="editForm.real_name"
              placeholder="请输入真实姓名"
            />
          </el-form-item>
          <el-form-item label="昵称" prop="nickname">
            <el-input v-model="editForm.nickname" placeholder="请输入昵称" />
          </el-form-item>
          <el-form-item label="简介" prop="bio">
            <el-input
              v-model="editForm.bio"
              type="textarea"
              :rows="3"
              placeholder="请输入个人简介"
            />
          </el-form-item>
        </el-form>
        <template #footer>
          <el-button @click="editDialogVisible = false">取消</el-button>
          <el-button type="primary"
:loading="editLoading" @click="handleSave"
            >保存</el-button
          >
        </template>
      </el-dialog>

      <!-- 活动统计 -->
      <section class="detail-section">
        <h3 class="section-title">活动统计</h3>
        <el-row :gutter="20">
          <el-col :xs="12" :sm="6">
            <div class="stat-item">
              <div class="stat-value">
                {{ userDetail.stats?.post_count || 0 }}
              </div>
              <div class="stat-label">发帖数</div>
            </div>
          </el-col>
          <el-col :xs="12" :sm="6">
            <div class="stat-item">
              <div class="stat-value">
                {{ userDetail.stats?.comment_count || 0 }}
              </div>
              <div class="stat-label">评论数</div>
            </div>
          </el-col>
          <el-col :xs="12" :sm="6">
            <div class="stat-item">
              <div class="stat-value">
                {{ userDetail.stats?.follower_count || 0 }}
              </div>
              <div class="stat-label">粉丝数</div>
            </div>
          </el-col>
          <el-col :xs="12" :sm="6">
            <div class="stat-item">
              <div class="stat-value">
                {{ userDetail.stats?.following_count || 0 }}
              </div>
              <div class="stat-label">关注数</div>
            </div>
          </el-col>
        </el-row>
      </section>

      <!-- 操作 -->
      <section class="detail-section">
        <h3 class="section-title">账号操作</h3>
        <el-space wrap>
          <el-button
            v-if="userDetail.status === 'active'"
            type="warning"
            @click="handleDisable"
          >
            禁用账号
          </el-button>
          <el-button
            v-if="userDetail.status === 'disabled'"
            type="success"
            @click="handleEnable"
          >
            启用账号
          </el-button>
          <el-button type="info" @click="handleResetPassword">
            重置密码
          </el-button>
          <el-button
            v-if="userDetail.status !== 'deleted'"
            type="danger"
            @click="handleDelete"
          >
            删除账号
          </el-button>
        </el-space>
      </section>
    </div>
  </PageContainer>
</template>

<script setup>
import { ref, onMounted } from "vue";
import { useRouter, useRoute } from "vue-router";
import { ElMessage, ElMessageBox } from "element-plus";
import { ArrowLeft, Edit } from "@element-plus/icons-vue";
import userAPI from "@/api/admin/user";
import { formatUserStats } from "@/utils/statistics";
// 导入通用组件
import PageContainer from "@/components/common/PageContainer.vue";

const router = useRouter();
const route = useRoute();

// Data
const userDetail = ref(null);
const loading = ref(false);

// Edit dialog data
const editDialogVisible = ref(false);
const editLoading = ref(false);
const editFormRef = ref(null);
const editForm = ref({
  email: "",
  real_name: "",
  nickname: "",
  bio: "",
});

// Edit form validation rules
const editRules = {
  email: [
    { required: true, message: "请输入邮箱", trigger: "blur" },
    { type: "email", message: "请输入正确的邮箱格式", trigger: "blur" },
  ],
  real_name: [{ max: 100, message: "真实姓名最多100个字符", trigger: "blur" }],
  nickname: [{ max: 50, message: "昵称最多50个字符", trigger: "blur" }],
  bio: [{ max: 500, message: "个人简介最多500个字符", trigger: "blur" }],
};

// Get user ID from route
const userId = route.params.id;

/**
 * Load user detail
 */
const loadUserDetail = async () => {
  loading.value = true;
  try {
    const response = await userAPI.getUserDetail(userId);
    // 格式化统计信息
    userDetail.value = formatUserStats(response);
  } catch (error) {
    console.error("Failed to load user detail:", error);
    ElMessage.error("加载用户详情失败");
  } finally {
    loading.value = false;
  }
};

/**
 * Go back
 */
const goBack = () => {
  router.back();
};

/**
 * Handle disable user
 */
const handleDisable = async () => {
  try {
    await ElMessageBox.confirm(
      `确定要禁用用户 "${userDetail.value.username}" 吗？`,
      "确认禁用",
      {
        confirmButtonText: "确定",
        cancelButtonText: "取消",
        type: "warning",
      },
    );

    await userAPI.disableUser(userId);
    ElMessage.success("禁用成功");
    loadUserDetail();
  } catch (error) {
    if (error !== "cancel") {
      console.error("Failed to disable user:", error);
      ElMessage.error("禁用失败");
    }
  }
};

/**
 * Handle enable user
 */
const handleEnable = async () => {
  try {
    await ElMessageBox.confirm(
      `确定要启用用户 "${userDetail.value.username}" 吗？`,
      "确认启用",
      {
        confirmButtonText: "确定",
        cancelButtonText: "取消",
        type: "success",
      },
    );

    await userAPI.enableUser(userId);
    ElMessage.success("启用成功");
    loadUserDetail();
  } catch (error) {
    if (error !== "cancel") {
      console.error("Failed to enable user:", error);
      ElMessage.error("启用失败");
    }
  }
};

/**
 * Handle reset password
 */
const handleResetPassword = async () => {
  try {
    await ElMessageBox.confirm(
      `确定要重置用户 "${userDetail.value.username}" 的密码吗？新密码将通过邮件发送给用户。`,
      "确认重置密码",
      {
        confirmButtonText: "确定",
        cancelButtonText: "取消",
        type: "warning",
      },
    );

    await userAPI.resetPassword(userId);
    ElMessage.success("密码重置成功，新密码已发送至用户邮箱");
  } catch (error) {
    if (error !== "cancel") {
      console.error("Failed to reset password:", error);
      ElMessage.error("密码重置失败");
    }
  }
};

/**
 * Handle delete user
 */
const handleDelete = async () => {
  try {
    await ElMessageBox.confirm(
      `确定要删除用户 "${userDetail.value.username}" 吗？此操作不可恢复！`,
      "确认删除",
      {
        confirmButtonText: "确定",
        cancelButtonText: "取消",
        type: "error",
      },
    );

    await userAPI.deleteUser(userId);
    ElMessage.success("删除成功");
    router.push("/users/list");
  } catch (error) {
    if (error !== "cancel") {
      console.error("Failed to delete user:", error);
      ElMessage.error("删除失败");
    }
  }
};

/**
 * Handle edit button click
 */
const handleEdit = () => {
  // Populate form with current user data
  editForm.value = {
    email: userDetail.value.email || "",
    real_name: userDetail.value.real_name || "",
    nickname: userDetail.value.nickname || "",
    bio: userDetail.value.bio || "",
  };
  editDialogVisible.value = true;
};

/**
 * Handle save button click
 */
const handleSave = async () => {
  // Validate form
  const valid = await editFormRef.value.validate().catch(() => false);
  if (!valid) {
    return;
  }

  editLoading.value = true;
  try {
    await userAPI.updateUser(userId, editForm.value);
    ElMessage.success("用户信息更新成功");
    editDialogVisible.value = false;
    // Reload user detail to show updated data
    loadUserDetail();
  } catch (error) {
    console.error("Failed to update user:", error);
    ElMessage.error(error.message || "更新失败");
  } finally {
    editLoading.value = false;
  }
};

/**
 * Format date
 */
const formatDate = (dateString) => {
  if (!dateString) {
    return "-";
  }
  const date = new Date(dateString);
  return date.toLocaleString("zh-CN");
};

// Lifecycle
onMounted(() => {
  loadUserDetail();
});
</script>

<style scoped>
.detail-section {
  margin-bottom: 32px;
}

.detail-section:last-child {
  margin-bottom: 0;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  color: #1e293b;
  margin: 0;
  padding-left: 12px;
  border-left: 4px solid #3b82f6;
}

.stat-item {
  text-align: center;
  padding: 20px;
  background: #f8fafc;
  border-radius: 8px;
  border: 1px solid #f1f5f9;
  transition: all 0.3s ease;
}

.stat-item:hover {
  background: #f1f5f9;
  transform: translateY(-2px);
}

.stat-value {
  font-size: 24px;
  font-weight: 700;
  color: #3b82f6;
  margin-bottom: 4px;
}

.stat-label {
  font-size: 13px;
  color: #64748b;
}

@media (max-width: 768px) {
  .stat-item {
    padding: 12px;
    margin-bottom: 12px;
  }

  .stat-value {
    font-size: 20px;
  }
}
</style>
