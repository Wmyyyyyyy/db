# image-cropper 图片裁剪组件

## 📖 组件说明

这是一个功能强大的微信小程序图片裁剪插件，支持旋转、缩放、移动等功能。

**来源**: https://github.com/1977474741/image-cropper

**特性**:
- ✅ 功能强大，支持旋转、缩放、移动
- ✅ 性能超高，大图毫无卡顿感
- ✅ 组件化，使用简单
- ✅ 点击中间窗口实时查看裁剪结果

---

## 🚀 使用方法

### 1. 在页面json中注册组件

```json
{
  "usingComponents": {
    "image-cropper": "/components/third-party/image-cropper/image-cropper"
  }
}
```

### 2. 在wxml中使用

```xml
<image-cropper
  id="image-cropper"
  imgSrc="{{imageSrc}}"
  width="{{cropperWidth}}"
  height="{{cropperHeight}}"
  disable_rotate="{{true}}"
  limit_move="{{true}}"
  bindload="cropperLoad"
  bindimageload="imageLoad"
  bindtapcut="tapCut"
/>
```

### 3. 在js中调用

```javascript
Page({
  data: {
    imageSrc: '',
    cropperWidth: 300,
    cropperHeight: 300
  },

  onLoad(options) {
    // 获取裁剪器实例
    this.cropper = this.selectComponent('#image-cropper')
    
    // 设置图片
    this.setData({
      imageSrc: options.imageSrc
    })
  },

  cropperLoad() {
    console.log('裁剪器初始化完成')
  },

  imageLoad(e) {
    console.log('图片加载完成', e.detail)
    wx.hideLoading()
    // 重置图片角度、缩放、位置
    this.cropper.imgReset()
  },

  tapCut(e) {
    console.log('点击裁剪框', e.detail)
    // 预览裁剪结果
    wx.previewImage({
      current: e.detail.url,
      urls: [e.detail.url]
    })
  },

  // 获取裁剪后的图片
  getCroppedImage() {
    this.cropper.getImg((obj) => {
      console.log('裁剪完成', obj)
      // obj.url - 裁剪后的图片临时路径
      // obj.width - 裁剪后的图片宽度
      // obj.height - 裁剪后的图片高度
    })
  }
})
```

---

## 📋 属性说明

| 属性 | 类型 | 默认值 | 说明 | 必填 |
|------|------|--------|------|------|
| imgSrc | String | - | 图片地址 | 是 |
| width | Number | 200 | 裁剪框宽度 | 否 |
| height | Number | 200 | 裁剪框高度 | 否 |
| disable_rotate | Boolean | false | 禁止旋转 | 否 |
| limit_move | Boolean | false | 限制移动范围 | 否 |
| export_scale | Number | 3 | 输出图片比例 | 否 |
| quality | Number | 1 | 图片质量(0-1) | 否 |

---

## 🔧 方法说明

| 方法名 | 参数 | 返回值 | 说明 |
|--------|------|--------|------|
| getImg | Function(回调) | Object{url,width,height} | 裁剪并获取图片 |
| imgReset | - | - | 重置图片状态 |
| upload | - | - | 调起上传图片接口 |
| pushImg | src | - | 放入图片开始裁剪 |

---

## 📝 使用场景

### 1. 头像裁剪

```javascript
// pages/user/edit-avatar/edit-avatar.js
Page({
  data: {
    imageSrc: '',
    cropperWidth: 300,
    cropperHeight: 300
  },

  onLoad(options) {
    this.cropper = this.selectComponent('#image-cropper')
    this.setData({ imageSrc: options.imageSrc })
  },

  async confirmCrop() {
    wx.showLoading({ title: '处理中...' })
    
    this.cropper.getImg(async (obj) => {
      // 上传裁剪后的图片
      const User = require('../../../models/user')
      const response = await User.uploadAvatar(obj.url)
      
      wx.hideLoading()
      
      if (User.handleResponse(response)) {
        User.showSuccess('头像更新成功')
        setTimeout(() => wx.navigateBack(), 1500)
      }
    })
  }
})
```

### 2. 封面图裁剪

```javascript
// pages/blog/edit-cover/edit-cover.js
Page({
  data: {
    imageSrc: '',
    cropperWidth: 600,
    cropperHeight: 400  // 3:2比例
  },

  async confirmCrop() {
    this.cropper.getImg(async (obj) => {
      // 返回裁剪后的图片路径
      const pages = getCurrentPages()
      const prevPage = pages[pages.length - 2]
      prevPage.setData({ coverImage: obj.url })
      wx.navigateBack()
    })
  }
})
```

---

## ⚠️ 注意事项

1. **网络图片需配置安全域名**
2. **建议设置 `disable_rotate="{{true}}"` 和 `limit_move="{{true}}"` 以获得最佳体验**
3. **裁剪后的图片是临时文件，需要及时上传到服务器**
4. **export_scale 控制输出图片的清晰度，建议设置为 2-3**

---

## 🔗 相关链接

- GitHub: https://github.com/1977474741/image-cropper
- Demo: https://github.com/wx-plugin/image-cropper-demo

---

**版本**: 1.0.0  
**更新日期**: 2026-02-05
