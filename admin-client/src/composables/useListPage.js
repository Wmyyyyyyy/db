/**
 * 通用列表页面组合式函数
 * 用于统一管理列表页面的数据加载、分页、搜索、重置等操作
 * @module composables/useListPage
 */

import { ref, reactive, onMounted } from "vue";
import { ElMessage } from "element-plus";

/**
 * @typedef {Object} ListPageOptions
 * @property {Function} api - API 函数，用于获取列表数据
 * @property {Object} [defaultFilter={}] - 默认筛选条件
 * @property {Function} [onLoadError] - 加载错误时的回调函数
 * @property {Function} [transformData] - 数据转换函数
 * @property {number} [defaultPageSize=20] - 默认每页数量
 * @property {string} [loadingMessage] - 加载提示消息
 */

/**
 * @typedef {Object} ListPageState
 * @property {boolean} loading - 加载状态
 * @property {Array} data - 列表数据
 * @property {Object} pagination - 分页信息
 * @property {number} pagination.page - 当前页码
 * @property {number} pagination.page_size - 每页数量
 * @property {number} pagination.total - 总记录数
 * @property {Object} filter - 筛选条件
 */

/**
 * 创建列表页面状态管理
 * @param {ListPageOptions} options - 配置选项
 * @returns {Object} 列表页面状态和方法
 */
export function useListPage(options) {
  const {
    api,
    defaultFilter = {},
    onLoadError,
    transformData,
    defaultPageSize = 20,
    loadingMessage,
  } = options;

  if (!api) {
    throw new Error("useListPage: api parameter is required");
  }

  // 状态管理
  const loading = ref(false);
  const data = ref([]);
  const pagination = reactive({
    page: 1,
    page_size: defaultPageSize,
    total: 0,
  });
  const filter = reactive({ ...defaultFilter });

  /**
   * 加载列表数据
   * @param {Object} [extraParams] - 额外的查询参数
   * @returns {Promise<Array>} 列表数据
   */
  const loadData = async (extraParams) => {
    loading.value = true;
    try {
      const params = {
        page: pagination.page,
        page_size: pagination.page_size,
        ...filter,
        ...extraParams,
      };

      // 移除空值参数
      Object.keys(params).forEach((key) => {
        if (
          params[key] === "" ||
          params[key] === null ||
          params[key] === undefined
        ) {
          delete params[key];
        }
      });

      const response = await api(params);

      // 数据转换
      if (transformData && typeof transformData === "function") {
        data.value = transformData(response.items || []);
      } else {
        data.value = response.items || [];
      }

      pagination.total = response.total || 0;

      return data.value;
    } catch (error) {
      console.error("Load data error:", error);

      // 错误处理
      if (onLoadError && typeof onLoadError === "function") {
        onLoadError(error);
      } else {
        ElMessage.error(loadingMessage || "加载列表失败");
      }

      data.value = [];
      pagination.total = 0;
      throw error;
    } finally {
      loading.value = false;
    }
  };

  /**
   * 处理搜索
   * @param {Object} [newFilter] - 新的筛选条件
   */
  const handleSearch = (newFilter) => {
    if (newFilter) {
      Object.assign(filter, newFilter);
    }
    pagination.page = 1;
    loadData();
  };

  /**
   * 处理重置
   * @param {Object} [newFilter] - 重置后的筛选条件
   */
  const handleReset = (newFilter) => {
    Object.assign(filter, newFilter || { ...defaultFilter });
    pagination.page = 1;
    loadData();
  };

  /**
   * 处理分页变化
   * @param {Object} newPagination - 新的分页信息
   */
  const handlePageChange = (newPagination) => {
    if (newPagination.page) {
      pagination.page = newPagination.page;
    }
    if (newPagination.page_size) {
      pagination.page_size = newPagination.page_size;
      pagination.page = 1;
    }
    loadData();
  };

  /**
   * 刷新列表
   */
  const refresh = () => {
    loadData();
  };

  /**
   * 更新筛选条件
   * @param {Object} newFilter - 新的筛选条件
   */
  const updateFilter = (newFilter) => {
    Object.assign(filter, newFilter);
  };

  return {
    // 状态
    loading,
    data,
    pagination,
    filter,

    // 方法
    loadData,
    handleSearch,
    handleReset,
    handlePageChange,
    refresh,
    updateFilter,
  };
}

export default useListPage;
