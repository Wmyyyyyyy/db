<template>
  <PageContainer
    title="敏感词管理"
    description="管理系统敏感词库，支持分类分级管理"
  >
    <el-row :gutter="20" class="stats-row">
      <el-col :span="6" :xs="12" :sm="6">
        <el-card shadow="hover">
          <div class="stat-card">
            <div class="stat-icon total">
              <el-icon><Document /></el-icon>
            </div>
            <div class="stat-content">
              <div class="stat-value">{{ stats.total_count || 0 }}</div>
              <div class="stat-label">总词汇数</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6" :xs="12" :sm="6">
        <el-card shadow="hover">
          <div class="stat-card">
            <div class="stat-icon critical">
              <el-icon><Warning /></el-icon>
            </div>
            <div class="stat-content">
              <div class="stat-value">
                {{ stats.level_stats?.critical || 0 }}
              </div>
              <div class="stat-label">严重级别</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6" :xs="12" :sm="6">
        <el-card shadow="hover">
          <div class="stat-card">
            <div class="stat-icon high">
              <el-icon><WarningFilled /></el-icon>
            </div>
            <div class="stat-content">
              <div class="stat-value">{{ stats.level_stats?.high || 0 }}</div>
              <div class="stat-label">高风险</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6" :xs="12" :sm="6">
        <el-card shadow="hover">
          <div class="stat-card">
            <div class="stat-icon category">
              <el-icon><Folder /></el-icon>
            </div>
            <div class="stat-content">
              <div class="stat-value">{{ stats.category_count || 0 }}</div>
              <div class="stat-label">分类数</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-tabs v-model="activeTab" class="content-tabs">
      <el-tab-pane label="敏感词列表" name="words">
        <SearchFilter
          v-model="filters"
          @search="loadWords"
          @reset="handleReset"
        >
          <el-form-item label="关键词">
            <el-input
              v-model="filters.keyword"
              placeholder="搜索敏感词"
              clearable
              @keyup.enter="handleSearch"
            />
          </el-form-item>
          <el-form-item label="分类">
            <el-select
              v-model="filters.category"
              placeholder="全部分类"
              clearable
            >
              <el-option
                v-for="cat in categories"
                :key="cat.id"
                :label="cat.name"
                :value="cat.id"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="风险等级">
            <el-select v-model="filters.level" placeholder="全部等级" clearable>
              <el-option label="低风险" value="low" />
              <el-option label="中风险" value="medium" />
              <el-option label="高风险" value="high" />
              <el-option label="严重" value="critical" />
            </el-select>
          </el-form-item>
          <el-form-item label="状态">
            <el-select
              v-model="filters.status"
              placeholder="全部状态"
              clearable
            >
              <el-option label="启用" value="active" />
              <el-option label="禁用" value="inactive" />
            </el-select>
          </el-form-item>
        </SearchFilter>

        <div class="action-bar">
          <el-button type="primary" @click="showAddDialog">
            <el-icon><Plus /></el-icon>
            添加敏感词
          </el-button>
          <el-button @click="showBatchImportDialog">
            <el-icon><Upload /></el-icon>
            批量导入
          </el-button>
          <el-button @click="showTestDialog">
            <el-icon><Search /></el-icon>
            测试检测
          </el-button>
          <el-button @click="reloadLibrary">
            <el-icon><Refresh /></el-icon>
            重新加载
          </el-button>
        </div>

        <DataTable
          v-model:page="currentPage"
          v-model:limit="pageSize"
          :data="words"
          :loading="loading"
          :total="total"
          @page-change="loadWords"
        >
          <el-table-column prop="word" label="敏感词" min-width="120" />
          <el-table-column prop="category_name" label="分类" width="100" />
          <el-table-column prop="level_display" label="风险等级" width="100">
            <template #default="{ row }">
              <el-tag :type="getLevelType(row.level)" size="small">
                {{ row.level_display }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="action_display" label="处理方式" width="100" />
          <el-table-column prop="status_display" label="状态" width="80">
            <template #default="{ row }">
              <el-tag
                :type="row.status === 'active' ? 'success' : 'info'"
                size="small"
              >
                {{ row.status_display }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="hit_count" label="命中次数" width="90" />
          <el-table-column prop="source" label="来源" width="100" />
          <el-table-column prop="created_at" label="创建时间" width="160">
            <template #default="{ row }">
              {{ formatDate(row.created_at) }}
            </template>
          </el-table-column>
          <el-table-column label="操作" width="150" fixed="right">
            <template #default="{ row }">
              <el-button
                type="primary"
                link
                size="small"
                @click="showEditDialog(row)"
              >
                编辑
              </el-button>
              <el-button
                type="danger"
                link
                size="small"
                @click="handleDelete(row)"
              >
                删除
              </el-button>
            </template>
          </el-table-column>
        </DataTable>
      </el-tab-pane>

      <el-tab-pane label="分类管理" name="categories">
        <div class="action-bar">
          <el-button type="primary" @click="showAddCategoryDialog">
            <el-icon><Plus /></el-icon>
            添加分类
          </el-button>
        </div>

        <el-table v-loading="categoryLoading" :data="categories" stripe>
          <el-table-column prop="name" label="分类名称" width="150" />
          <el-table-column prop="code" label="分类代码" width="120" />
          <el-table-column prop="type_display" label="类型" width="100" />
          <el-table-column prop="word_count" label="词汇数" width="80" />
          <el-table-column prop="priority" label="优先级" width="80" />
          <el-table-column prop="is_active" label="状态" width="80">
            <template #default="{ row }">
              <el-tag :type="row.is_active ? 'success' : 'info'" size="small">
                {{ row.is_active ? "启用" : "禁用" }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="description" label="描述" min-width="200" />
          <el-table-column label="操作" width="150" fixed="right">
            <template #default="{ row }">
              <el-button
                type="primary"
                link
                size="small"
                @click="showEditCategoryDialog(row)"
              >
                编辑
              </el-button>
              <el-button
                type="danger"
                link
                size="small"
                @click="handleDeleteCategory(row)"
              >
                删除
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <el-tab-pane label="白名单" name="whitelist">
        <div class="action-bar">
          <el-button type="primary" @click="showAddWhitelistDialog">
            <el-icon><Plus /></el-icon>
            添加白名单
          </el-button>
        </div>

        <el-table v-loading="whitelistLoading" :data="whitelist" stripe>
          <el-table-column prop="word" label="白名单词汇" min-width="150" />
          <el-table-column prop="description" label="说明" min-width="200" />
          <el-table-column prop="created_by_name" label="添加人" width="100" />
          <el-table-column prop="created_at" label="添加时间" width="160">
            <template #default="{ row }">
              {{ formatDate(row.created_at) }}
            </template>
          </el-table-column>
          <el-table-column label="操作" width="100" fixed="right">
            <template #default="{ row }">
              <el-button
                type="danger"
                link
                size="small"
                @click="handleDeleteWhitelist(row)"
              >
                删除
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <el-tab-pane label="审核配置" name="config">
        <el-card shadow="never">
          <template #header>
            <div class="card-header">
              <span>审核通知配置</span>
              <el-button
                type="primary"
                size="small"
                :loading="configSaving"
                @click="handleSaveConfig"
              >
                保存配置
              </el-button>
            </div>
          </template>

          <el-form
            v-loading="configLoading"
            :model="moderationConfig"
            label-width="140px"
          >
            <el-form-item>
              <template #label>
                <span class="config-label">
                  <el-icon><Message /></el-icon>
                  管理员邮箱
                </span>
              </template>
              <div class="config-item">
                <el-input
                  v-model="moderationConfig.admin_emails"
                  type="textarea"
                  :rows="3"
                  placeholder="多个邮箱用逗号分隔，例如：admin@example.com, moderator@example.com"
                />
                <div class="config-hint">
                  当用户强制发布敏感内容时，系统将向这些邮箱发送审核通知
                </div>
              </div>
            </el-form-item>

            <el-form-item>
              <template #label>
                <span class="config-label">
                  <el-icon><Warning /></el-icon>
                  自动拦截等级
                </span>
              </template>
              <div class="config-item">
                <el-select
                  v-model="moderationConfig.auto_block_levels"
                  multiple
                  placeholder="选择自动拦截的风险等级"
                >
                  <el-option label="低风险 (LOW)" value="LOW" />
                  <el-option label="中风险 (MEDIUM)" value="MEDIUM" />
                  <el-option label="高风险 (HIGH)" value="HIGH" />
                  <el-option label="严重 (CRITICAL)" value="CRITICAL" />
                </el-select>
                <div class="config-hint">
                  这些风险等级的敏感词将直接拦截，用户无法强制发布
                </div>
              </div>
            </el-form-item>

            <el-form-item>
              <template #label>
                <span class="config-label">
                  <el-icon><InfoFilled /></el-icon>
                  警告等级
                </span>
              </template>
              <div class="config-item">
                <el-select
                  v-model="moderationConfig.warn_levels"
                  multiple
                  placeholder="选择警告的风险等级"
                >
                  <el-option label="低风险 (LOW)" value="LOW" />
                  <el-option label="中风险 (MEDIUM)" value="MEDIUM" />
                  <el-option label="高风险 (HIGH)" value="HIGH" />
                  <el-option label="严重 (CRITICAL)" value="CRITICAL" />
                </el-select>
                <div class="config-hint">
                  这些风险等级的敏感词将显示警告，用户可以选择强制发布
                </div>
              </div>
            </el-form-item>

            <el-divider content-position="left">通知方式</el-divider>

            <el-form-item>
              <template #label>
                <span class="config-label">
                  <el-icon><Bell /></el-icon>
                  实时通知
                </span>
              </template>
              <div class="config-item">
                <el-switch
                  v-model="moderationConfig.enable_websocket_notification"
                  active-text="启用"
                  inactive-text="禁用"
                />
                <div class="config-hint">
                  启用后，管理员后台将实时收到审核提醒（需要管理员在线）
                </div>
              </div>
            </el-form-item>

            <el-form-item>
              <template #label>
                <span class="config-label">
                  <el-icon><Message /></el-icon>
                  邮件通知
                </span>
              </template>
              <div class="config-item">
                <el-switch
                  v-model="moderationConfig.enable_email_notification"
                  active-text="启用"
                  inactive-text="禁用"
                />
                <div class="config-hint">
                  启用后，系统将向管理员邮箱发送审核通知邮件
                </div>
              </div>
            </el-form-item>
          </el-form>
        </el-card>
      </el-tab-pane>
    </el-tabs>

    <el-dialog
      v-model="wordDialogVisible"
      :title="isEdit ? '编辑敏感词' : '添加敏感词'"
      width="500px"
    >
      <el-form
        ref="wordFormRef"
        :model="wordForm"
        :rules="wordRules"
        label-width="80px"
      >
        <el-form-item label="敏感词" prop="word">
          <el-input
            v-model="wordForm.word"
            placeholder="请输入敏感词"
            :disabled="isEdit"
          />
        </el-form-item>
        <el-form-item label="分类" prop="category">
          <el-select
            v-model="wordForm.category"
            placeholder="请选择分类"
            clearable
          >
            <el-option
              v-for="cat in categories"
              :key="cat.id"
              :label="cat.name"
              :value="cat.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="风险等级" prop="level">
          <el-select v-model="wordForm.level" placeholder="请选择风险等级">
            <el-option label="低风险" value="low" />
            <el-option label="中风险" value="medium" />
            <el-option label="高风险" value="high" />
            <el-option label="严重" value="critical" />
          </el-select>
        </el-form-item>
        <el-form-item label="处理方式" prop="action">
          <el-select v-model="wordForm.action" placeholder="请选择处理方式">
            <el-option label="按风险等级处理" value="none" />
            <el-option label="替换处理" value="replace" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="wordForm.action === 'replace'" label="替换词">
          <el-input
            v-model="wordForm.replace_word"
            placeholder="默认使用 * 替换"
          />
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="wordForm.status">
            <el-radio value="active">启用</el-radio>
            <el-radio value="inactive">禁用</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="备注">
          <el-input
            v-model="wordForm.description"
            type="textarea"
            rows="2"
            placeholder="备注说明"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="wordDialogVisible = false">取消</el-button>
        <el-button type="primary"
:loading="saving" @click="handleSaveWord"
          >保存</el-button
        >
      </template>
    </el-dialog>

    <el-dialog
      v-model="batchImportDialogVisible"
      title="批量导入敏感词"
      width="600px"
    >
      <el-form
        ref="batchFormRef"
        :model="batchForm"
        :rules="batchRules"
        label-width="80px"
      >
        <el-form-item label="词汇列表" prop="words">
          <el-input
            v-model="batchForm.wordsText"
            type="textarea"
            rows="10"
            placeholder="每行一个敏感词，或使用逗号分隔"
          />
        </el-form-item>
        <el-form-item label="分类">
          <el-select
            v-model="batchForm.category_id"
            placeholder="请选择分类"
            clearable
          >
            <el-option
              v-for="cat in categories"
              :key="cat.id"
              :label="cat.name"
              :value="cat.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="风险等级">
          <el-select v-model="batchForm.level" placeholder="请选择风险等级">
            <el-option label="低风险" value="low" />
            <el-option label="中风险" value="medium" />
            <el-option label="高风险" value="high" />
            <el-option label="严重" value="critical" />
          </el-select>
        </el-form-item>
        <el-form-item label="处理方式">
          <el-select v-model="batchForm.action" placeholder="请选择处理方式">
            <el-option label="按风险等级处理" value="none" />
            <el-option label="替换处理" value="replace" />
          </el-select>
        </el-form-item>
        <el-form-item label="来源">
          <el-input v-model="batchForm.source" placeholder="词汇来源说明" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="batchImportDialogVisible = false">取消</el-button>
        <el-button
          type="primary"
          :loading="importing"
          @click="handleBatchImport"
          >导入</el-button
        >
      </template>
    </el-dialog>

    <el-dialog v-model="testDialogVisible" title="敏感词检测测试" width="700px">
      <el-form label-width="80px">
        <el-form-item label="测试文本">
          <el-input
            v-model="testText"
            type="textarea"
            rows="5"
            placeholder="请输入要测试的文本"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary"
:loading="testing" @click="handleTest"
            >开始检测</el-button
          >
        </el-form-item>
      </el-form>

      <div v-if="testResult" class="test-result">
        <el-divider>检测结果</el-divider>
        <el-descriptions :column="2" border>
          <el-descriptions-item label="是否通过">
            <el-tag :type="testResult.is_valid ? 'success' : 'danger'">
              {{ testResult.is_valid ? "通过" : "不通过" }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="风险等级">
            <el-tag :type="getLevelType(testResult.risk_level?.toLowerCase())">
              {{ testResult.risk_level }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="检测到敏感词数量">
            {{ testResult.detected_count }}
          </el-descriptions-item>
        </el-descriptions>

        <div v-if="testResult.detected_words?.length" class="detected-words">
          <h4>检测到的敏感词：</h4>
          <el-table :data="testResult.detected_words" size="small" stripe>
            <el-table-column prop="word" label="敏感词" width="120" />
            <el-table-column prop="level" label="等级" width="80">
              <template #default="{ row }">
                <el-tag :type="getLevelType(row.level)" size="small">{{
                  row.level
                }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="action" label="处理方式" width="100" />
            <el-table-column prop="start" label="起始位置" width="80" />
            <el-table-column prop="end" label="结束位置" width="80" />
          </el-table>
        </div>

        <div v-if="testResult.replaced_text" class="replaced-text">
          <h4>替换后文本：</h4>
          <div class="text-preview">{{ testResult.replaced_text }}</div>
        </div>
      </div>
    </el-dialog>

    <el-dialog
      v-model="categoryDialogVisible"
      :title="isEditCategory ? '编辑分类' : '添加分类'"
      width="500px"
    >
      <el-form
        ref="categoryFormRef"
        :model="categoryForm"
        :rules="categoryRules"
        label-width="80px"
      >
        <el-form-item label="分类名称" prop="name">
          <el-input v-model="categoryForm.name" placeholder="请输入分类名称" />
        </el-form-item>
        <el-form-item label="分类代码" prop="code">
          <el-input
            v-model="categoryForm.code"
            placeholder="请输入分类代码（英文）"
            :disabled="isEditCategory"
          />
        </el-form-item>
        <el-form-item label="分类类型" prop="type">
          <el-select v-model="categoryForm.type" placeholder="请选择类型">
            <el-option label="政治敏感" value="politics" />
            <el-option label="色情低俗" value="pornography" />
            <el-option label="暴力恐怖" value="violence" />
            <el-option label="赌博诈骗" value="gambling" />
            <el-option label="毒品相关" value="drugs" />
            <el-option label="广告营销" value="advertising" />
            <el-option label="侮辱谩骂" value="insult" />
            <el-option label="隐私信息" value="privacy" />
            <el-option label="其他类型" value="other" />
          </el-select>
        </el-form-item>
        <el-form-item label="优先级">
          <el-input-number
            v-model="categoryForm.priority"
            :min="0"
            :max="100"
          />
        </el-form-item>
        <el-form-item label="状态">
          <el-switch
            v-model="categoryForm.is_active"
            active-text="启用"
            inactive-text="禁用"
          />
        </el-form-item>
        <el-form-item label="描述">
          <el-input
            v-model="categoryForm.description"
            type="textarea"
            rows="2"
            placeholder="分类描述"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="categoryDialogVisible = false">取消</el-button>
        <el-button type="primary"
:loading="saving" @click="handleSaveCategory"
          >保存</el-button
        >
      </template>
    </el-dialog>

    <el-dialog
      v-model="whitelistDialogVisible"
      title="添加白名单"
      width="500px"
    >
      <el-form
        ref="whitelistFormRef"
        :model="whitelistForm"
        :rules="whitelistRules"
        label-width="80px"
      >
        <el-form-item label="词汇" prop="word">
          <el-input
            v-model="whitelistForm.word"
            placeholder="请输入白名单词汇"
          />
        </el-form-item>
        <el-form-item label="说明">
          <el-input
            v-model="whitelistForm.description"
            type="textarea"
            rows="2"
            placeholder="说明为什么加入白名单"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="whitelistDialogVisible = false">取消</el-button>
        <el-button type="primary"
:loading="saving" @click="handleSaveWhitelist"
          >保存</el-button
        >
      </template>
    </el-dialog>
  </PageContainer>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import {
  Plus,
  Upload,
  Search,
  Refresh,
  Document,
  Warning,
  WarningFilled,
  Folder,
  Message,
  InfoFilled,
  Bell,
} from "@element-plus/icons-vue";
import PageContainer from "@/components/common/PageContainer.vue";
import SearchFilter from "@/components/common/SearchFilter.vue";
import DataTable from "@/components/common/DataTable.vue";
import { sensitiveWordAPI } from "@/api/admin/sensitiveWord";

const activeTab = ref("words");
const loading = ref(false);
const categoryLoading = ref(false);
const whitelistLoading = ref(false);
const saving = ref(false);
const importing = ref(false);
const testing = ref(false);

const stats = ref({});
const words = ref([]);
const categories = ref([]);
const whitelist = ref([]);
const total = ref(0);
const currentPage = ref(1);
const pageSize = ref(20);

const filters = reactive({
  keyword: "",
  category: "",
  level: "",
  status: "",
});

const wordDialogVisible = ref(false);
const batchImportDialogVisible = ref(false);
const testDialogVisible = ref(false);
const categoryDialogVisible = ref(false);
const whitelistDialogVisible = ref(false);

const isEdit = ref(false);
const isEditCategory = ref(false);
const editingId = ref(null);
const editingCategoryId = ref(null);

const wordFormRef = ref(null);
const batchFormRef = ref(null);
const categoryFormRef = ref(null);
const whitelistFormRef = ref(null);

const wordForm = reactive({
  word: "",
  category: null,
  level: "medium",
  action: "none",
  replace_word: "",
  status: "active",
  description: "",
});

const batchForm = reactive({
  wordsText: "",
  category_id: null,
  level: "medium",
  action: "none",
  source: "",
});

const categoryForm = reactive({
  name: "",
  code: "",
  type: "other",
  priority: 0,
  is_active: true,
  description: "",
});

const whitelistForm = reactive({
  word: "",
  description: "",
});

const testText = ref("");
const testResult = ref(null);

const configLoading = ref(false);
const configSaving = ref(false);
const moderationConfig = reactive({
  admin_emails: "",
  auto_block_levels: ["HIGH", "CRITICAL"],
  warn_levels: ["LOW", "MEDIUM"],
  enable_email_notification: true,
  enable_websocket_notification: true,
});

const wordRules = {
  word: [{ required: true, message: "请输入敏感词", trigger: "blur" }],
  level: [{ required: true, message: "请选择风险等级", trigger: "change" }],
  action: [{ required: true, message: "请选择处理方式", trigger: "change" }],
};

const batchRules = {
  wordsText: [{ required: true, message: "请输入词汇列表", trigger: "blur" }],
};

const categoryRules = {
  name: [{ required: true, message: "请输入分类名称", trigger: "blur" }],
  code: [{ required: true, message: "请输入分类代码", trigger: "blur" }],
};

const whitelistRules = {
  word: [{ required: true, message: "请输入白名单词汇", trigger: "blur" }],
};

const getLevelType = (level) => {
  const types = {
    low: "success",
    medium: "warning",
    high: "danger",
    critical: "danger",
  };
  return types[level?.toLowerCase()] || "info";
};

const formatDate = (dateStr) => {
  if (!dateStr) {
    return "";
  }
  return new Date(dateStr).toLocaleString("zh-CN");
};

const loadStats = async () => {
  try {
    const res = await sensitiveWordAPI.getStats();
    stats.value = res || {};
  } catch (error) {
    console.error("Load stats error:", error);
  }
};

const loadWords = async () => {
  loading.value = true;
  try {
    const res = await sensitiveWordAPI.getWords({
      page: currentPage.value,
      page_size: pageSize.value,
      ...filters,
    });
    words.value = res?.items || [];
    total.value = res?.total || 0;
  } catch (error) {
    ElMessage.error("加载敏感词列表失败");
  } finally {
    loading.value = false;
  }
};

const loadCategories = async () => {
  categoryLoading.value = true;
  try {
    const res = await sensitiveWordAPI.getCategories();
    categories.value = res || [];
  } catch (error) {
    ElMessage.error("加载分类列表失败");
  } finally {
    categoryLoading.value = false;
  }
};

const loadWhitelist = async () => {
  whitelistLoading.value = true;
  try {
    const res = await sensitiveWordAPI.getWhitelist();
    whitelist.value = res || [];
  } catch (error) {
    ElMessage.error("加载白名单失败");
  } finally {
    whitelistLoading.value = false;
  }
};

const handleSearch = () => {
  currentPage.value = 1;
  loadWords();
};

const handleReset = () => {
  filters.keyword = "";
  filters.category = "";
  filters.level = "";
  filters.status = "";
  currentPage.value = 1;
  loadWords();
};

const handleFilterChange = () => {
  currentPage.value = 1;
  loadWords();
};

const resetWordForm = () => {
  wordForm.word = "";
  wordForm.category = null;
  wordForm.level = "medium";
  wordForm.action = "none";
  wordForm.replace_word = "";
  wordForm.status = "active";
  wordForm.description = "";
};

const showAddDialog = () => {
  isEdit.value = false;
  editingId.value = null;
  resetWordForm();
  wordDialogVisible.value = true;
};

const showEditDialog = (row) => {
  isEdit.value = true;
  editingId.value = row.id;
  wordForm.word = row.word;
  wordForm.category = row.category;
  wordForm.level = row.level;
  wordForm.action = row.action;
  wordForm.replace_word = row.replace_word || "";
  wordForm.status = row.status;
  wordForm.description = row.description || "";
  wordDialogVisible.value = true;
};

const handleSaveWord = async () => {
  const valid = await wordFormRef.value?.validate();
  if (!valid) {
    return;
  }

  saving.value = true;
  try {
    if (isEdit.value) {
      await sensitiveWordAPI.updateWord(editingId.value, wordForm);
    } else {
      await sensitiveWordAPI.createWord(wordForm);
    }

    ElMessage.success(isEdit.value ? "更新成功" : "添加成功");
    wordDialogVisible.value = false;
    loadWords();
    loadStats();
  } catch (error) {
    ElMessage.error("操作失败");
  } finally {
    saving.value = false;
  }
};

const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除敏感词"${row.word}"吗？`,
      "确认删除",
      {
        type: "warning",
      },
    );

    await sensitiveWordAPI.deleteWord(row.id);
    ElMessage.success("删除成功");
    loadWords();
    loadStats();
  } catch (error) {
    if (error !== "cancel") {
      ElMessage.error("删除失败");
    }
  }
};

const showBatchImportDialog = () => {
  batchForm.wordsText = "";
  batchForm.category_id = null;
  batchForm.level = "medium";
  batchForm.action = "replace";
  batchForm.source = "";
  batchImportDialogVisible.value = true;
};

const handleBatchImport = async () => {
  const valid = await batchFormRef.value?.validate();
  if (!valid) {
    return;
  }

  const words = batchForm.wordsText
    .split(/[\n,，]/)
    .map((w) => w.trim())
    .filter((w) => w);

  if (words.length === 0) {
    ElMessage.warning("请输入有效的词汇");
    return;
  }

  importing.value = true;
  try {
    const res = await sensitiveWordAPI.batchImport({
      words,
      category_id: batchForm.category_id,
      level: batchForm.level,
      action: batchForm.action,
      source: batchForm.source,
    });

    ElMessage.success(res?.message || "导入成功");
    batchImportDialogVisible.value = false;
    loadWords();
    loadStats();
  } catch (error) {
    ElMessage.error("导入失败");
  } finally {
    importing.value = false;
  }
};

const showTestDialog = () => {
  testText.value = "";
  testResult.value = null;
  testDialogVisible.value = true;
};

const handleTest = async () => {
  if (!testText.value.trim()) {
    ElMessage.warning("请输入测试文本");
    return;
  }

  testing.value = true;
  try {
    const res = await sensitiveWordAPI.test({ text: testText.value });
    testResult.value = res;
  } catch (error) {
    ElMessage.error("检测失败");
  } finally {
    testing.value = false;
  }
};

const reloadLibrary = async () => {
  try {
    await sensitiveWordAPI.reload();
    ElMessage.success("词库重新加载成功");
    loadStats();
  } catch (error) {
    ElMessage.error("重新加载失败");
  }
};

const showAddCategoryDialog = () => {
  isEditCategory.value = false;
  editingCategoryId.value = null;
  categoryForm.name = "";
  categoryForm.code = "";
  categoryForm.type = "other";
  categoryForm.priority = 0;
  categoryForm.is_active = true;
  categoryForm.description = "";
  categoryDialogVisible.value = true;
};

const showEditCategoryDialog = (row) => {
  isEditCategory.value = true;
  editingCategoryId.value = row.id;
  categoryForm.name = row.name;
  categoryForm.code = row.code;
  categoryForm.type = row.type;
  categoryForm.priority = row.priority;
  categoryForm.is_active = row.is_active;
  categoryForm.description = row.description || "";
  categoryDialogVisible.value = true;
};

const handleSaveCategory = async () => {
  const valid = await categoryFormRef.value?.validate();
  if (!valid) {
    return;
  }

  saving.value = true;
  try {
    if (isEditCategory.value) {
      await sensitiveWordAPI.updateCategory(
        editingCategoryId.value,
        categoryForm,
      );
    } else {
      await sensitiveWordAPI.createCategory(categoryForm);
    }

    ElMessage.success(isEditCategory.value ? "更新成功" : "添加成功");
    categoryDialogVisible.value = false;
    loadCategories();
  } catch (error) {
    ElMessage.error("操作失败");
  } finally {
    saving.value = false;
  }
};

const handleDeleteCategory = async (row) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除分类"${row.name}"吗？该分类下的敏感词将变为无分类状态。`,
      "确认删除",
      {
        type: "warning",
      },
    );

    await sensitiveWordAPI.deleteCategory(row.id);
    ElMessage.success("删除成功");
    loadCategories();
  } catch (error) {
    if (error !== "cancel") {
      ElMessage.error("删除失败");
    }
  }
};

const showAddWhitelistDialog = () => {
  whitelistForm.word = "";
  whitelistForm.description = "";
  whitelistDialogVisible.value = true;
};

const handleSaveWhitelist = async () => {
  const valid = await whitelistFormRef.value?.validate();
  if (!valid) {
    return;
  }

  saving.value = true;
  try {
    await sensitiveWordAPI.addWhitelist(whitelistForm);
    ElMessage.success("添加成功");
    whitelistDialogVisible.value = false;
    loadWhitelist();
  } catch (error) {
    ElMessage.error("添加失败");
  } finally {
    saving.value = false;
  }
};

const handleDeleteWhitelist = async (row) => {
  try {
    await ElMessageBox.confirm(
      `确定要从白名单移除"${row.word}"吗？`,
      "确认删除",
      {
        type: "warning",
      },
    );

    await sensitiveWordAPI.deleteWhitelist(row.id);
    ElMessage.success("删除成功");
    loadWhitelist();
  } catch (error) {
    if (error !== "cancel") {
      ElMessage.error("删除失败");
    }
  }
};

onMounted(() => {
  loadStats();
  loadWords();
  loadCategories();
  loadWhitelist();
  loadModerationConfig();
});

const loadModerationConfig = async () => {
  configLoading.value = true;
  try {
    const res = await sensitiveWordAPI.getModerationConfig();
    if (res) {
      moderationConfig.admin_emails = res.admin_emails || "";
      moderationConfig.auto_block_levels = res.auto_block_levels?.split(
        ",",
      ) || ["HIGH", "CRITICAL"];
      moderationConfig.warn_levels = res.warn_levels?.split(",") || [
        "LOW",
        "MEDIUM",
      ];
      moderationConfig.enable_email_notification =
        res.enable_email_notification !== false;
      moderationConfig.enable_websocket_notification =
        res.enable_websocket_notification !== false;
    }
  } catch (error) {
    console.error("Load moderation config error:", error);
  } finally {
    configLoading.value = false;
  }
};

const handleSaveConfig = async () => {
  configSaving.value = true;
  try {
    await sensitiveWordAPI.updateModerationConfig({
      admin_emails: moderationConfig.admin_emails,
      auto_block_levels: moderationConfig.auto_block_levels.join(","),
      warn_levels: moderationConfig.warn_levels.join(","),
      enable_email_notification: moderationConfig.enable_email_notification,
      enable_websocket_notification:
        moderationConfig.enable_websocket_notification,
    });
    ElMessage.success("配置保存成功");
  } catch (error) {
    ElMessage.error("保存配置失败");
  } finally {
    configSaving.value = false;
  }
};
</script>

<style scoped>
.stats-row {
  margin-bottom: 20px;
}

.stat-card {
  display: flex;
  align-items: center;
  gap: 15px;
}

.stat-icon {
  width: 50px;
  height: 50px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
}

.stat-icon.total {
  background: #e6f7ff;
  color: #1890ff;
}

.stat-icon.critical {
  background: #fff2f0;
  color: #ff4d4f;
}

.stat-icon.high {
  background: #fff7e6;
  color: #fa8c16;
}

.stat-icon.category {
  background: #f6ffed;
  color: #52c41a;
}

.stat-content {
  flex: 1;
}

.stat-value {
  font-size: 24px;
  font-weight: bold;
  color: #303133;
}

.stat-label {
  font-size: 14px;
  color: #909399;
}

.action-bar {
  margin-bottom: 15px;
  display: flex;
  gap: 10px;
}

.content-tabs {
  margin-top: 20px;
}

.test-result {
  margin-top: 20px;
}

.detected-words,
.replaced-text {
  margin-top: 15px;
}

.detected-words h4,
.replaced-text h4 {
  margin-bottom: 10px;
  font-size: 14px;
  color: #606266;
}

.text-preview {
  padding: 10px;
  background: #f5f7fa;
  border-radius: 4px;
  white-space: pre-wrap;
  word-break: break-all;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.config-label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 500;
}

.config-item {
  width: 100%;
  max-width: 500px;
}

.config-hint {
  margin-top: 8px;
  font-size: 12px;
  color: #909399;
  line-height: 1.5;
}
</style>
