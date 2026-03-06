/**
 * 标签管理 - 使用 useListPage 重构示例
 * 
 * 这个文件展示了如何使用 useListPage 组合式函数重构现有的列表页面
 * 实际使用时，可以将原 List.vue 替换为此版本
 */

import { ref, reactive, onMounted } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { Plus } from "@element-plus/icons-vue";
import tagAPI from "@/api/admin/tag";
import { useListPage } from "@/composables/useListPage";
import PageContainer from "@/components/common/PageContainer.vue";
import DataTable from "@/components/common/DataTable.vue";

// 使用 useListPage 组合式函数
const {
  loading,
  data: tagList,
  pagination,
  filter,
  loadData,
  handleSearch,
  handleReset,
  refresh,
} = useListPage({
  api: tagAPI.getTagList,
  defaultFilter: {},
  loadingMessage: "加载标签列表失败",
});

// 对话框状态（这些是业务特定状态，仍需单独定义）
const dialogVisible = ref(false);
const mergeDialogVisible = ref(false);
const formRef = ref(null);

// 表单数据
const form = reactive({
  id: null,
  name: "",
});

// 合并表单数据
const mergeForm = reactive({
  sourceId: null,
  sourceName: "",
  targetId: null,
});

// 表单校验规则
const formRules = {
  name: [
    { required: true, message: "请输入标签名称", trigger: "blur" },
    {
      min: 1,
      max: 50,
      message: "标签名称长度在 1 到 50 个字符",
      trigger: "blur",
    },
  ],
};

const dialogTitle = ref("创建标签");

/**
 * 处理创建操作
 */
const handleCreate = () => {
  dialogTitle.value = "创建标签";
  form.id = null;
  form.name = "";
  dialogVisible.value = true;
};

/**
 * 处理编辑操作
 */
const handleEdit = (tag) => {
  dialogTitle.value = "编辑标签";
  form.id = tag.id;
  form.name = tag.name;
  dialogVisible.value = true;
};

/**
 * 处理表单提交
 */
const handleSubmit = async () => {
  if (!formRef.value) return;

  try {
    await formRef.value.validate();

    const data = { name: form.name };

    if (form.id) {
      await tagAPI.updateTag(form.id, data);
    } else {
      await tagAPI.createTag(data);
    }

    ElMessage.success(form.id ? "更新成功" : "创建成功");
    dialogVisible.value = false;
    refresh(); // 使用 useListPage 提供的刷新方法
  } catch (error) {
    if (error instanceof Error) {
      console.log("Validation failed");
    } else {
      console.error("Failed to submit:", error);
      ElMessage.error("操作失败");
    }
  }
};

/**
 * 处理合并操作
 */
const handleMerge = (tag) => {
  mergeForm.sourceId = tag.id;
  mergeForm.sourceName = tag.name;
  mergeForm.targetId = null;
  mergeDialogVisible.value = true;
};

/**
 * 提交合并操作
 */
const handleMergeSubmit = async () => {
  if (!mergeForm.targetId) {
    ElMessage.warning("请选择目标标签");
    return;
  }

  try {
    await ElMessageBox.confirm(
      `确定要将标签 "${mergeForm.sourceName}" 合并到目标标签中吗？`,
      "确认合并",
      {
        confirmButtonText: "确定合并",
        cancelButtonText: "取消",
        type: "warning",
      },
    );

    await tagAPI.mergeTags(mergeForm.sourceId, mergeForm.targetId);
    ElMessage.success("合并成功");
    mergeDialogVisible.value = false;
    refresh();
  } catch (error) {
    if (error !== "cancel") {
      console.error("Failed to merge tags:", error);
      ElMessage.error("合并失败");
    }
  }
};

/**
 * 处理删除操作
 */
const handleDelete = async (tag) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除标签 "${tag.name}" 吗？`,
      "确认删除",
      {
        confirmButtonText: "确定",
        cancelButtonText: "取消",
        type: "danger",
      },
    );

    await tagAPI.deleteTag(tag.id);
    ElMessage.success("删除成功");
    refresh();
  } catch (error) {
    if (error !== "cancel") {
      console.error("Failed to delete tag:", error);
      ElMessage.error("删除失败");
    }
  }
};

/**
 * 格式化日期
 */
const formatDate = (dateString) => {
  if (!dateString) return "-";
  const date = new Date(dateString);
  return date.toLocaleString();
};

// 暴露方法给模板使用
defineExpose({
  handleSearch,
  handleReset,
});

onMounted(() => {
  loadData();
});
