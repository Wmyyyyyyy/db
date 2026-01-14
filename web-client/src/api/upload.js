import request from '@/utils/request'

/**
 * 上传单张图片
 * @param {File} file - 文件对象
 * @returns {Promise} - 返回上传结果
 */
export function uploadImage(file) {
  const formData = new FormData()
  formData.append('file', file)  // 后端接收的字段名是 'file'
  
  return request({
    url: '/upload/image/',
    method: 'post',
    data: formData,
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  })
}

/**
 * 上传多张图片
 */
export function uploadImages(files) {
  const formData = new FormData()
  files.forEach(file => {
    formData.append('files', file)
  })
  
  return request({
    url: '/upload/image/',
    method: 'post',
    data: formData,
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  })
}

/**
 * 上传头像
 */
export function uploadAvatar(file) {
  const formData = new FormData()
  formData.append('file', file)
  
  return request({
    url: '/upload/avatar/',
    method: 'post',
    data: formData,
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  })
}

// 导出 uploadApi 对象（用于 BlogEditor 等组件）
export const uploadApi = {
  uploadImage,
  uploadImages,
  uploadAvatar
}

export default {
  uploadImage,
  uploadImages,
  uploadAvatar
}
