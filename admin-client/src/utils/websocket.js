/**
 * WebSocket 客户端封装 - 管理后台版本
 *
 * 提供统一的 WebSocket 连接管理、消息处理和自动重连功能
 * 用于管理后台实时监控和通知
 */

import { ElNotification, ElMessage } from "element-plus";

class WebSocketClient {
  constructor() {
    this.ws = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectDelay = 3000;
    this.handlers = new Map();
    this.isConnecting = false;
    this.isManualClose = false;
    this.token = null;
    this.heartbeatTimer = null;
    this.heartbeatInterval = 30000; // 30秒心跳
  }

  /**
   * 连接 WebSocket
   * @param {string} token - JWT token
   * @param {string} endpoint - WebSocket 端点 (默认: notifications)
   */
  connect(token, endpoint = "notifications") {
    if (
      this.isConnecting ||
      (this.ws && this.ws.readyState === WebSocket.OPEN)
    ) {
      console.log("WebSocket 已连接或正在连接中");
      return;
    }

    this.isConnecting = true;
    this.isManualClose = false;
    this.token = token;

    // 构建 WebSocket URL
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const host = import.meta.env.VITE_WS_HOST || "localhost:8001";
    const wsUrl = `${protocol}//${host}/ws/${endpoint}/?token=${token}`;

    console.log("正在连接 WebSocket:", wsUrl);

    try {
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        console.log("✅ WebSocket 连接成功");
        this.isConnecting = false;
        this.reconnectAttempts = 0;
        this.startHeartbeat();

        // 触发连接成功事件
        this.trigger("connection.success", {});
      };

      this.ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          this.handleMessage(message);
        } catch (error) {
          console.error("解析 WebSocket 消息失败:", error);
        }
      };

      this.ws.onerror = (error) => {
        console.error("❌ WebSocket 错误:", error);
        this.isConnecting = false;
      };

      this.ws.onclose = (event) => {
        console.log("WebSocket 连接关闭:", event.code, event.reason);
        this.isConnecting = false;
        this.stopHeartbeat();

        // 如果不是手动关闭，尝试重连
        if (!this.isManualClose) {
          this.reconnect();
        }
      };
    } catch (error) {
      console.error("创建 WebSocket 连接失败:", error);
      this.isConnecting = false;
      this.reconnect();
    }
  }

  /**
   * 自动重连（指数退避策略）
   */
  reconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error("❌ 达到最大重连次数，停止重连");
      ElMessage.warning("实时监控连接失败，部分功能可能受影响");
      return;
    }

    this.reconnectAttempts++;

    // 指数退避：每次重连延迟翻倍，最大30秒
    const delay = Math.min(
      this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1),
      30000,
    );

    console.log(
      `⏳ ${delay / 1000}秒后尝试第 ${this.reconnectAttempts} 次重连...`,
    );

    setTimeout(() => {
      if (this.token && !this.isManualClose) {
        this.connect(this.token);
      }
    }, delay);
  }

  /**
   * 启动心跳
   */
  startHeartbeat() {
    this.stopHeartbeat();

    this.heartbeatTimer = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.send({
          type: "ping",
          data: { timestamp: Date.now() },
        });
      }
    }, this.heartbeatInterval);
  }

  /**
   * 停止心跳
   */
  stopHeartbeat() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  /**
   * 处理接收到的消息
   * @param {Object} message - 消息对象 { type, data }
   */
  handleMessage(message) {
    const { type, data } = message;

    console.log("📨 收到 WebSocket 消息:", type, data);

    // 触发对应的处理器
    this.trigger(type, data);

    // 管理后台特殊处理：显示系统级通知
    if (type === "system.alert" || type === "system.warning") {
      ElNotification({
        title: data.title || "系统通知",
        message: data.message,
        type: type === "system.alert" ? "error" : "warning",
        duration: 0, // 不自动关闭
        position: "bottom-right",
      });
    }
    // 审核通知由 NotificationBell 统一处理，这里不再重复弹窗
  }

  /**
   * 触发事件处理器
   * @param {string} type - 事件类型
   * @param {*} data - 事件数据
   */
  trigger(type, data) {
    const handler = this.handlers.get(type);
    if (handler) {
      try {
        handler(data);
      } catch (error) {
        console.error(`处理 ${type} 事件失败:`, error);
      }
    }
  }

  /**
   * 注册事件处理器
   * @param {string} type - 事件类型
   * @param {Function} handler - 处理函数
   */
  on(type, handler) {
    this.handlers.set(type, handler);
  }

  /**
   * 移除事件处理器
   * @param {string} type - 事件类型
   */
  off(type) {
    this.handlers.delete(type);
  }

  /**
   * 发送消息
   * @param {Object} message - 消息对象 { type, data }
   */
  send(message) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(JSON.stringify(message));
      } catch (error) {
        console.error("发送 WebSocket 消息失败:", error);
      }
    } else {
      console.warn("WebSocket 未连接，无法发送消息");
    }
  }

  /**
   * 手动断开连接
   */
  disconnect() {
    console.log("手动断开 WebSocket 连接");
    this.isManualClose = true;
    this.stopHeartbeat();

    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }

    this.handlers.clear();
    this.reconnectAttempts = 0;
  }

  /**
   * 获取连接状态
   * @returns {boolean}
   */
  isConnected() {
    return this.ws && this.ws.readyState === WebSocket.OPEN;
  }
}

// 导出单例
export default new WebSocketClient();
