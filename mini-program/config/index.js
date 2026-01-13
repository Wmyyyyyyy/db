// 根据环境加载不同的配置
const env = 'development' // 可以通过构建工具切换: 'development' | 'production'

const configs = {
  development: {
    apiBaseUrl: 'http://localhost:8000/api/v1',
    appTitle: '社区博客',
  },
  production: {
    apiBaseUrl: 'https://api.yourdomain.com/api/v1',
    appTitle: '社区博客',
  },
}

export default configs[env]
