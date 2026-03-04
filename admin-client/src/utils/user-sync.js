/**
 * 用户同步管理器（管理后台版本）
 * 用于自动同步用户信息，确保多端数据一致性
 */

import { userApi } from "../api/admin/user";
import { useAdminStore } from "../stores/admin";

// 同步状态常量
export const SYNC_STATUS = {
  REQUIRED: "sync_required",
  NOT_NEEDED: "no_sync_needed",
};

// 配置常量
const SYNC_CONFIG = {
  INTERVAL: 5 * 60 * 1000, // 5 分钟
  LOG_PREFIX: "[UserSync]",
};

class UserSyncManager {
  constructor() {
    this.syncInterval = null;
    this.syncIntervalTime = SYNC_CONFIG.INTERVAL;
    this.currentVersion = 0;
    this.isSyncing = false;
  }

  /**
   * 启动同步管理器
   */
  start() {
    // 如果已经在运行，先停止
    if (this.syncInterval) {
      this.stop();
    }

    // 获取当前用户信息版本
    this.loadCurrentVersion();

    // 立即执行一次同步检查
    this.checkSync();

    // 设置定时器
    this.syncInterval = setInterval(() => {
      this.checkSync();
    }, this.syncIntervalTime);

    console.log(`${SYNC_CONFIG.LOG_PREFIX} 同步管理器已启动（管理后台）`);
  }

  /**
   * 停止同步管理器
   */
  stop() {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
      console.log(`${SYNC_CONFIG.LOG_PREFIX} 同步管理器已停止`);
    }
  }

  /**
   * 加载当前版本号
   */
  loadCurrentVersion() {
    try {
      const adminStore = useAdminStore();
      if (adminStore.adminUser && adminStore.adminUser.updated_at) {
        this.currentVersion =
          new Date(adminStore.adminUser.updated_at).getTime() / 1000;
      }
    } catch (error) {
      console.error(`${SYNC_CONFIG.LOG_PREFIX} 加载版本号失败:`, error);
    }
  }

  /**
   * 检查并同步用户信息
   */
  async checkSync() {
    // 防止重复同步
    if (this.isSyncing) {
      return;
    }

    const adminStore = useAdminStore();

    // 检查是否已登录
    if (!adminStore.isAuthenticated) {
      return;
    }

    try {
      this.isSyncing = true;

      // 调用同步API
      // 由于 syncUser 配置了 returnOriginalResponse: true，这里返回的是完整响应对象
      const response = await userApi.syncUser(this.currentVersion);

      if (response && response.message === SYNC_STATUS.REQUIRED) {
        console.log(
          `${SYNC_CONFIG.LOG_PREFIX} 检测到用户信息更新，正在同步...`,
        );

        const data = response.data;

        // 更新本地用户信息
        adminStore.setAdminUser(data.user);

        // 更新版本号
        this.currentVersion = data.version;

        console.log(`${SYNC_CONFIG.LOG_PREFIX} 用户信息同步完成`);
      } else {
        console.log(`${SYNC_CONFIG.LOG_PREFIX} 用户信息已是最新`);
      }
    } catch (error) {
      console.error(`${SYNC_CONFIG.LOG_PREFIX} 同步检查失败:`, error);
    } finally {
      this.isSyncing = false;
    }
  }

  /**
   * 手动触发同步
   */
  async manualSync() {
    console.log(`${SYNC_CONFIG.LOG_PREFIX} 手动触发同步`);
    await this.checkSync();
  }
}

// 创建单例
const userSyncManager = new UserSyncManager();

export { userSyncManager as UserSyncManager };
