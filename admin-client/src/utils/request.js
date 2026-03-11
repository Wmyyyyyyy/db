import axios from "axios";
import { ElMessage } from "element-plus";
import { useAdminStore } from "@/stores/admin";
import router from "@/router";
import { getAPIBaseURL, getAuthMode } from "./envConfig";

const API_BASE_URL = getAPIBaseURL();
const AUTH_MODE = getAuthMode();

const service = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  withCredentials: AUTH_MODE === "cookie",
});

service.interceptors.request.use(
  (config) => {
    const adminStore = useAdminStore();

    if (AUTH_MODE === "token" && adminStore.token) {
      if (!adminStore.checkTokenExpiry()) {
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

service.interceptors.response.use(
  (response) => {
    const responseType = response.config?.responseType;

    // File downloads (e.g. backups) don't use the { code, message, data } envelope.
    if (responseType === "blob" || responseType === "arraybuffer") {
      return response.data;
    }

    const res = response.data;
    const successCodes = new Set([200, 201, 202, 204]);

    if (!successCodes.has(res.code)) {
      if (res.code !== 401) {
        ElMessage.error(res.message || "系统错误");
      }

      if (res.code === 401) {
        ElMessage.error("未登录或登录已过期，请重新登录");
        const adminStore = useAdminStore();
        adminStore.logout();
        router.push("/login");
      }

      return Promise.reject(new Error(res.message || "Error"));
    }

    if (response.config.returnOriginalResponse) {
      return res;
    }

    return res.data;
  },
  (error) => {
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
