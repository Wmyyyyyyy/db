/**
 * 列表页面构建工具
 * 提供快速构建列表页面的辅助函数
 * @module utils/listBuilder
 */

import { ElMessage, ElMessageBox } from "element-plus";

/**
 * 创建标准的列表加载函数
 * @param {Object} options - 配置选项
 * @param {Function} options.api - API 函数
 * @param {Function} options.onSuccess - 成功回调
 * @param {Function} options.onError - 错误回调
 * @param {string} [options.errorMessage="加载列表失败"] - 错误提示
 * @returns {Function} 加载函数
 */
export function createListLoader(options) {
  const { api, onSuccess, onError, errorMessage = "加载列表失败" } = options;

  return async (params) => {
    try {
      const response = await api(params);
      
      if (onSuccess) {
        onSuccess(response);
      }
      
      return response;
    } catch (error) {
      console.error("List loader error:", error);
      
      if (onError) {
        onError(error);
      } else {
        ElMessage.error(errorMessage);
      }
      
      throw error;
    }
  };
}

/**
 * 创建批量操作函数
 * @param {Object} options - 配置选项
 * @param {Function} options.api - API 函数
 * @param {Function} options.onSuccess - 成功回调
 * @param {string} [options.confirmMessage] - 确认提示
 * @param {string} [options.successMessage="操作成功"] - 成功提示
 * @param {string} [options.errorMessage="操作失败"] - 错误提示
 * @returns {Function} 批量操作函数
 */
export function createBatchAction(options) {
  const {
    api,
    onSuccess,
    confirmMessage,
    successMessage = "操作成功",
    errorMessage = "操作失败",
  } = options;

  return async (ids, skipConfirm = false) => {
    if (!ids || ids.length === 0) {
      ElMessage.warning("请选择要操作的项目");
      return;
    }

    try {
      if (!skipConfirm && confirmMessage) {
        await ElMessageBox.confirm(confirmMessage, "确认操作", {
          confirmButtonText: "确定",
          cancelButtonText: "取消",
          type: "warning",
        });
      }

      await api(ids);
      ElMessage.success(successMessage);
      
      if (onSuccess) {
        onSuccess(ids);
      }
      
      return true;
    } catch (error) {
      if (error !== "cancel") {
        console.error("Batch action error:", error);
        ElMessage.error(errorMessage);
      }
      throw error;
    }
  };
}

/**
 * 创建单项操作函数
 * @param {Object} options - 配置选项
 * @param {Function} options.api - API 函数
 * @param {Function} options.onSuccess - 成功回调
 * @param {string} [options.confirmMessage] - 确认提示
 * @param {string} [options.successMessage="操作成功"] - 成功提示
 * @param {string} [options.errorMessage="操作失败"] - 错误提示
 * @param {boolean} [options.requireConfirm=false] - 是否需要确认
 * @returns {Function} 单项操作函数
 */
export function createItemAction(options) {
  const {
    api,
    onSuccess,
    confirmMessage,
    successMessage = "操作成功",
    errorMessage = "操作失败",
    requireConfirm = false,
  } = options;

  return async (item, idField = "id") => {
    if (!item) {
      ElMessage.warning("请选择要操作的项目");
      return;
    }

    try {
      if (requireConfirm && confirmMessage) {
        const itemName = item.name || item.title || item.username || `ID: ${item[idField]}`;
        await ElMessageBox.confirm(
          confirmMessage.replace("{name}", itemName),
          "确认操作",
          {
            confirmButtonText: "确定",
            cancelButtonText: "取消",
            type: "warning",
          }
        );
      }

      await api(item[idField]);
      ElMessage.success(successMessage);
      
      if (onSuccess) {
        onSuccess(item);
      }
      
      return true;
    } catch (error) {
      if (error !== "cancel") {
        console.error("Item action error:", error);
        ElMessage.error(errorMessage);
      }
      throw error;
    }
  };
}

/**
 * 创建搜索处理器
 * @param {Object} options - 配置选项
 * @param {Function} options.onSearch - 搜索回调
 * @param {Object} [options.defaultFilter={}] - 默认筛选条件
 * @returns {Object} 搜索处理方法
 */
export function createSearchHandler(options) {
  const { onSearch, defaultFilter = {} } = options;

  return {
    /**
     * 处理搜索
     * @param {Object} filter - 筛选条件
     * @param {Function} resetPagination - 重置分页函数
     */
    handleSearch: (filter, resetPagination) => {
      if (resetPagination) {
        resetPagination();
      }
      if (onSearch) {
        onSearch(filter);
      }
    },

    /**
     * 处理重置
     * @param {Object} filter - 筛选条件对象
     * @param {Function} resetPagination - 重置分页函数
     */
    handleReset: (filter, resetPagination) => {
      // 重置为默认值
      Object.keys(filter).forEach((key) => {
        filter[key] = defaultFilter[key] || "";
      });
      
      if (resetPagination) {
        resetPagination();
      }
      
      if (onSearch) {
        onSearch(filter);
      }
    },
  };
}

/**
 * 格式化分页参数
 * @param {Object} pagination - 分页对象
 * @param {Object} filter - 筛选条件对象
 * @param {Object} [extraParams] - 额外参数
 * @returns {Object} 格式化的参数对象
 */
export function formatPageParams(pagination, filter, extraParams = {}) {
  const params = {
    page: pagination.page,
    page_size: pagination.page_size,
    ...filter,
    ...extraParams,
  };

  // 移除空值
  Object.keys(params).forEach((key) => {
    if (params[key] === "" || params[key] === null || params[key] === undefined) {
      delete params[key];
    }
  });

  return params;
}

export default {
  createListLoader,
  createBatchAction,
  createItemAction,
  createSearchHandler,
  formatPageParams,
};
