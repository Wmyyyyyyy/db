/**
 * 小程序配置
 */

// 开发环境配置
const devConfig = {
  // 开发环境使用HTTP
  // 需要在微信开发者工具中勾选"不校验合法域名、web-view（业务域名）、TLS 版本以及 HTTPS 证书"
  apiBaseUrl: 'http://localhost:8000/api/v1',
  imageBaseUrl: 'http://localhost:8000',
  defaultAvatar: '/assets/images/default-avatar.png',
  defaultCover: '/assets/images/default-cover.png'
}

// 生产环境配置
const prodConfig = {
  apiBaseUrl: 'https://api.yourdomain.com/api/v1',
  imageBaseUrl: 'https://api.yourdomain.com',
  defaultAvatar: '/assets/images/default-avatar.png',
  defaultCover: '/assets/images/default-cover.png'
}

// 根据环境选择配置
// 注意：__wxConfig 在开发工具中可用
const config = typeof __wxConfig !== 'undefined' && __wxConfig.envVersion === 'release' 
  ? prodConfig 
  : devConfig

module.exports = config
