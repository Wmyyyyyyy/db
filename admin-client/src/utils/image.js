/**
 * 图片URL处理工具
 */

import { getBackendBaseURL, isDevelopment } from "./envConfig";

/**
 * 获取完整的图片URL
 * @param {string} imageUrl - 图片URL（可能是相对路径或完整URL）
 * @param {string} defaultImage - 默认图片（可选）
 * @returns {string} 完整的图片URL
 */
export function getImageUrl(imageUrl, defaultImage = null) {
  if (!imageUrl) {
    return defaultImage || getDefaultAvatar();
  }

  const cleanedUrl = String(imageUrl).trim();

  if (cleanedUrl.startsWith("http://") || cleanedUrl.startsWith("https://")) {
    return cleanedUrl;
  }

  if (cleanedUrl.startsWith("data:")) {
    return cleanedUrl;
  }

  const path = cleanedUrl.startsWith("/") ? cleanedUrl : `/${cleanedUrl}`;

  if (isDevelopment()) {
    return path;
  }

  const backendBaseURL = getBackendBaseURL();
  return `${backendBaseURL}${path}`;
}

/**
 * 获取默认头像（SVG格式）
 * @param {string} text - 显示的文字（可选）
 * @returns {string} Base64编码的SVG图片
 */
export function getDefaultAvatar(text = "用") {
  const svg = `
    <svg width="100" height="100" xmlns="http://www.w3.org/2000/svg">
      <rect width="100" height="100" fill="#e5e7eb"/>
      <text 
        x="50%" 
        y="50%" 
        font-size="40" 
        fill="#94a3b8" 
        text-anchor="middle" 
        dominant-baseline="middle"
        font-family="sans-serif"
      >${text}</text>
    </svg>
  `;

  const base64 = btoa(
    encodeURIComponent(svg).replace(/%([0-9A-F]{2})/g, (match, p1) => {
      return String.fromCharCode("0x" + p1);
    }),
  );
  return `data:image/svg+xml;base64,${base64}`;
}

/**
 * 获取用户头像URL
 * @param {object} user - 用户对象
 * @returns {string} 头像URL
 */
export function getUserAvatarUrl(user) {
  if (!user) {
    return getDefaultAvatar();
  }

  if (user.avatar_url) {
    return getImageUrl(user.avatar_url);
  }

  const firstChar = user.username
    ? user.username.charAt(0).toUpperCase()
    : "用";
  return getDefaultAvatar(firstChar);
}

/**
 * 图片加载失败时的处理函数
 * @param {Event} event - 错误事件
 * @param {string} fallbackText - 备用文字
 */
export function handleImageError(event, fallbackText = "用") {
  event.target.src = getDefaultAvatar(fallbackText);
  event.target.onerror = null;
}
