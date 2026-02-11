/**
 * 小程序配置
 * 统一环境配置管理
 */

// 开发环境配置
const devConfig = {
  // 开发环境使用HTTP
  // 需要在微信开发者工具中勾选"不校验合法域名、web-view（业务域名）、TLS 版本以及 HTTPS 证书"
  // 使用本机IP地址，不能使用localhost（小程序无法访问localhost）
  apiBaseUrl: 'http://127.0.0.1:8000/api/v1',
  imageBaseUrl: 'http://127.0.0.1:8000',
  wsBaseUrl: 'ws://127.0.0.1:8000',
  defaultAvatar: '/assets/images/default-avatar.png',
  defaultCover: '/assets/images/default-cover.png',
  env: 'development',
  enableSensitiveLogging: true
}

// 生产环境配置
const prodConfig = {
  apiBaseUrl: 'https://api.benevolence.com.cn/api/v1',
  imageBaseUrl: 'https://api.benevolence.com.cn',
  wsBaseUrl: 'wss://api.benevolence.com.cn',
  defaultAvatar: '/assets/images/default-avatar.png',
  defaultCover: '/assets/images/default-cover.png',
  env: 'production',
  enableSensitiveLogging: false
}

/**
 * 获取当前环境
 * @returns {string} 'development' | 'trial' | 'release'
 */
function getEnvVersion() {
  if (typeof __wxConfig !== 'undefined' && __wxConfig.envVersion) {
    return __wxConfig.envVersion
  }
  return 'develop'
}

/**
 * 判断是否为生产环境
 * @returns {boolean}
 */
function isProduction() {
  return getEnvVersion() === 'release'
}

// 根据环境选择配置
const config = isProduction() ? prodConfig : devConfig

// 导出配置和环境工具函数
module.exports = {
  ...config,
  getEnvVersion,
  isProduction
}

