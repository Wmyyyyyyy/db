import axios from "axios";
import { ElMessage } from "element-plus";
import { useAdminStore } from "@/stores/admin";
import router from "@/router";

// Create axios instance
// 使用环境变量获取 API 基础地址
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api/v1/";
const AUTH_MODE = import.meta.env.VITE_AUTH_MODE || "token";

// 创建 axios 实例
const service = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  withCredentials: AUTH_MODE === "cookie",
});

// Request interceptor
service.interceptors.request.use(
  (config) => {
    const adminStore = useAdminStore();

    // Proactively check token expiry
    if (AUTH_MODE === "token" && adminStore.token) {
      if (!adminStore.checkTokenExpiry()) {
        // Token expired, store will handle logout and redirection
        return Promise.reject(new Error("Token expired"));
      }
      config.headers["Authorization"] = `Bearer ${adminStore.token}`;
    }
    return config;
  },
  (error) => {
    console.error("Request error:", error);
    return Promise.reject(error);
  },
);

// Response interceptor
service.interceptors.response.use(
  (response) => {
    // Axios 包装的响应对象，response.data 是后端返回的实际 JSON
    const res = response.data;
    const successCodes = new Set([200, 201, 202, 204]);

    // 统一处理业务错误
    if (!successCodes.has(res.code)) {
      // 忽略 401 的错误提示，因为下面会单独处理
      if (res.code !== 401) {
        ElMessage.error(res.message || "系统错误");
      }

      // 特殊状态码处理
      if (res.code === 401) {
        ElMessage.error("未登录或登录已过期，请重新登录");
        const adminStore = useAdminStore();
        adminStore.logout();
        router.push("/login");
      } else if (res.code === 403) {
        // ElMessage.error('无权限访问') // 上面已经提示了 message
      }

      return Promise.reject(new Error(res.message || "Error"));
    }

    // 成功时直接返回数据载荷 (payload)
    // 如果配置了 returnOriginalResponse: true，则返回完整 response
    if (response.config.returnOriginalResponse) {
      return res;
    }

    // 注意：这意味着组件中不再需要 check res.code === 200
    // 也不再需要访问 res.data，直接使用 res 即可 (如果后端结构是 {code, data, message})
    // 根据 utils/response.js 的逻辑，之前是返回 res (整个 body)
    // 现在我们改为返回 res.data (数据部分) 以简化组件代码
    return res.data;
  },
  (error) => {
    // HTTP 状态码错误处理 (如 404, 500 等，非业务逻辑错误)
    const { response } = error;

    if (response) {
      const { status, data } = response;
      const message = data?.message || "请求失败";

      switch (status) {
        case 401: {
          ElMessage.error("未登录或登录已过期，请重新登录");
          const adminStore = useAdminStore();
          adminStore.logout();
          router.push("/login");
          break;
        }
        case 403:
          ElMessage.error("无权限访问");
          break;
        case 404:
          ElMessage.error("请求的资源不存在");
          break;
        case 500:
          ElMessage.error("服务器内部错误");
          break;
        default:
          ElMessage.error(message);
      }
    } else {
      ElMessage.error("网络错误，请检查网络连接");
    }

    return Promise.reject(error);
  },
);

export default service;
