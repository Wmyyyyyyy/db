/**
 * Dashboard 错误处理示例
 * 展示如何使用统一的错误处理工具
 */

import {
  handleError,
  withErrorHandling,
  withRetry,
  ErrorLevel,
} from "@/utils/errorHandler";
import statisticsAPI from "@/api/admin/statistics";

/**
 * 示例 1: 使用 handleError 处理错误
 */
export async function loadOverviewExample1() {
  try {
    const response = await statisticsAPI.getOverview();
    return response;
  } catch (error) {
    // 统一的错误处理
    handleError(error, {
      context: "加载统计数据",
      defaultMessage: "加载统计数据失败",
      showMessage: true,
      logError: true,
      level: ErrorLevel.ERROR,
    });
    throw error;
  }
}

/**
 * 示例 2: 使用 withErrorHandling 包装器
 */
export async function loadOverviewExample2() {
  return await withErrorHandling(() => statisticsAPI.getOverview(), {
    context: "加载统计数据",
    defaultMessage: "加载统计数据失败",
    showMessage: true,
    level: ErrorLevel.ERROR,
  });
}

/**
 * 示例 3: 使用 withRetry 重试机制
 */
export async function loadOverviewWithRetry() {
  return await withRetry(() => statisticsAPI.getOverview(), {
    maxRetries: 3,
    delay: 1000,
    onRetry: ({ attempt, error, maxRetries }) => {
      console.log(`重试 ${attempt}/${maxRetries}:`, error.message);
    },
  });
}

/**
 * 示例 4: 组合使用
 */
export async function loadOverviewComplete() {
  return await withErrorHandling(
    () =>
      withRetry(() => statisticsAPI.getOverview(), {
        maxRetries: 3,
        delay: 1000,
        onRetry: ({ attempt }) => {
          console.log(`第 ${attempt} 次重试...`);
        },
      }),
    {
      context: "加载统计数据",
      defaultMessage: "加载统计数据失败，请重试",
      showMessage: true,
      level: ErrorLevel.ERROR,
    },
  );
}

/**
 * 示例 5: 批量错误处理
 */
export async function loadAllDashboardData() {
  const { handleBatchErrors } = await import("@/utils/errorHandler");

  const promises = [
    statisticsAPI.getOverview(),
    statisticsAPI.getUserGrowth({ days: 30 }),
    statisticsAPI.getContentGrowth({ days: 30 }),
    statisticsAPI.getActiveUsers({ limit: 10 }),
    statisticsAPI.getHotContent({ limit: 10 }),
  ];

  const results = await handleBatchErrors(promises, {
    context: "加载仪表盘数据",
    showMessage: false, // 批量操作时不显示每个错误
    level: ErrorLevel.WARNING,
  });

  const [overview, userGrowth, contentGrowth, activeUsers, hotContent] =
    results;

  return {
    overview,
    userGrowth,
    contentGrowth,
    activeUsers,
    hotContent,
  };
}

/**
 * 示例 6: 验证错误处理
 */
export async function updateDashboardConfig(config) {
  const { handleValidationError } = await import("@/utils/errorHandler");

  try {
    return await statisticsAPI.updateConfig(config);
  } catch (error) {
    if (error.response?.status === 422) {
      // 验证错误
      handleValidationError(error.response?.data?.errors);
    } else {
      handleError(error, {
        context: "更新仪表盘配置",
        showMessage: true,
      });
    }
    throw error;
  }
}

/**
 * 示例 7: 自定义错误消息映射
 */
export async function getCustomErrorMessage(error) {
  const { getUserFriendlyMessage } = await import("@/utils/errorHandler");

  const customMessages = {
    400: "请求参数有误，请检查后重试",
    401: "登录已过期，请重新登录",
    403: "您没有权限执行此操作",
    404: "数据不存在",
    409: "数据冲突，可能已存在相同记录",
    422: "数据验证失败，请检查输入",
    500: "服务器错误，请稍后重试",
    502: "服务暂时不可用，请联系管理员",
    503: "服务维护中，请稍后重试",
  };

  const statusCode = error.response?.status;
  if (statusCode && customMessages[statusCode]) {
    return customMessages[statusCode];
  }

  return getUserFriendlyMessage(error, "操作失败，请稍后重试");
}

/**
 * 示例 8: 在 Vue 组件中使用
 */
export const dashboardErrorHandler = {
  /**
   * 加载概览数据
   */
  async loadOverview() {
    return await withErrorHandling(() => statisticsAPI.getOverview(), {
      context: "加载概览数据",
      defaultMessage: "加载概览数据失败",
      showMessage: true,
      level: ErrorLevel.ERROR,
    });
  },

  /**
   * 加载用户增长图表
   */
  async loadUserGrowth(days = 30) {
    return await withErrorHandling(
      () => statisticsAPI.getUserGrowth({ days }),
      {
        context: "加载用户增长数据",
        defaultMessage: "加载用户增长数据失败",
        showMessage: false, // 在组件中自定义显示
        level: ErrorLevel.ERROR,
      },
    );
  },

  /**
   * 刷新所有数据
   */
  async refreshAll() {
    const { handleBatchErrors } = await import("@/utils/errorHandler");

    const promises = [
      this.loadOverview(),
      this.loadUserGrowth(30),
      withErrorHandling(() => statisticsAPI.getContentGrowth({ days: 30 }), {
        context: "加载内容增长",
        showMessage: false,
      }),
      withErrorHandling(() => statisticsAPI.getActiveUsers({ limit: 10 }), {
        context: "加载活跃用户",
        showMessage: false,
      }),
      withErrorHandling(() => statisticsAPI.getHotContent({ limit: 10 }), {
        context: "加载热门内容",
        showMessage: false,
      }),
    ];

    const results = await handleBatchErrors(promises, {
      context: "刷新仪表盘",
      level: ErrorLevel.WARNING,
    });

    // 检查是否有成功的数据
    const successCount = results.filter((r) => r !== null).length;
    if (successCount === 0) {
      handleError(new Error("所有数据加载失败"), {
        context: "刷新仪表盘",
        defaultMessage: "刷新失败，请检查网络连接",
        showMessage: true,
        level: ErrorLevel.CRITICAL,
      });
    } else if (successCount < promises.length) {
      handleError(new Error("部分数据加载失败"), {
        context: "刷新仪表盘",
        defaultMessage: `部分数据刷新失败 (${successCount}/${promises.length})`,
        showMessage: true,
        level: ErrorLevel.WARNING,
      });
    }

    return results;
  },
};
