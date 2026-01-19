import axios from 'axios'
import { ElMessage } from 'element-plus'
import { useAdminStore } from '@/stores/admin'
import router from '@/router'

// Create axios instance
// 动态获取当前页面的访问根地址（如 http://62.234.12.156 或 http://benevolence.com.cn）
const currentOrigin = window.location.origin;

// 动态拼接 API 基础地址（自动匹配当前访问来源）
const API_BASE_URL = `${currentOrigin}/api/`;

// 创建 axios 实例
const service = axios.create({
  baseURL: API_BASE_URL,
  timeout: 5000
});

// Request interceptor
service.interceptors.request.use(
  config => {
    const adminStore = useAdminStore()
    if (adminStore.token) {
      config.headers['Authorization'] = `Bearer ${adminStore.token}`
    }
    return config
  },
  error => {
    console.error('Request error:', error)
    return Promise.reject(error)
  }
)

// Response interceptor
service.interceptors.response.use(
  response => {
    const res = response.data
    return res
  },
  error => {
    const { response } = error
    
    if (response) {
      const { code, message } = response.data
      
      switch (code) {
        case 401:
          ElMessage.error('未登录或登录已过期，请重新登录')
          const adminStore = useAdminStore()
          adminStore.logout()
          router.push('/login')
          break
        case 403:
          ElMessage.error('无权限访问')
          break
        case 404:
          ElMessage.error('请求的资源不存在')
          break
        default:
          ElMessage.error(message || '请求失败')
      }
    } else {
      ElMessage.error('网络错误，请检查网络连接')
    }
    
    return Promise.reject(error)
  }
)

export default service
