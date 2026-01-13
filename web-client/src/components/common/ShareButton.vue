<template>
  <el-popover
    placement="top"
    :width="300"
    trigger="click"
  >
    <template #reference>
      <el-button :icon="Share" :text="text" :circle="circle">
        <span v-if="!circle">分享</span>
        <span v-if="shareCount > 0" class="share-count">{{ shareCount }}</span>
      </el-button>
    </template>

    <div class="share-popover">
      <div class="share-title">分享到</div>
      
      <div class="share-platforms">
        <div class="platform-item" @click="handleShare('wechat')">
          <div class="platform-icon wechat">
            <el-icon><ChatDotRound /></el-icon>
          </div>
          <div class="platform-name">微信</div>
        </div>

        <div class="platform-item" @click="handleShare('weibo')">
          <div class="platform-icon weibo">
            <el-icon><Share /></el-icon>
          </div>
          <div class="platform-name">微博</div>
        </div>

        <div class="platform-item" @click="handleShare('qq')">
          <div class="platform-icon qq">
            <el-icon><ChatLineRound /></el-icon>
          </div>
          <div class="platform-name">QQ</div>
        </div>

        <div class="platform-item" @click="handleCopyLink">
          <div class="platform-icon link">
            <el-icon><Link /></el-icon>
          </div>
          <div class="platform-name">复制链接</div>
        </div>
      </div>
    </div>
  </el-popover>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { Share, ChatDotRound, ChatLineRound, Link } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { getShareInfo, recordShare } from '@/api/share'
import { isSuccess, getData, getErrorMessage } from '@/utils/response'
import { useClipboard } from '@vueuse/core'

const props = defineProps({
  contentType: {
    type: String,
    required: true,
    validator: (value) => ['blog', 'question', 'column', 'user'].includes(value)
  },
  contentId: {
    type: [Number, String],
    required: true
  },
  text: {
    type: Boolean,
    default: false
  },
  circle: {
    type: Boolean,
    default: false
  }
})

const shareInfo = ref(null)
const shareCount = ref(0)
const { copy } = useClipboard()

// 加载分享信息
const loadShareInfo = async () => {
  try {
    const response = await getShareInfo(props.contentType, props.contentId)
    if (isSuccess(response)) {
      shareInfo.value = getData(response)
      shareCount.value = shareInfo.value.share_count
    }
  } catch (error) {
    console.error('加载分享信息失败:', error)
  }
}

// 处理分享
const handleShare = async (platform) => {
  if (!shareInfo.value) {
    await loadShareInfo()
  }

  // 记录分享
  try {
    await recordShare({
      content_type: props.contentType,
      content_id: props.contentId,
      platform
    })
    shareCount.value++
  } catch (error) {
    console.error('记录分享失败:', error)
  }

  // 根据平台执行分享
  const { title, description, url, image } = shareInfo.value

  switch (platform) {
    case 'wechat':
      // 微信分享（显示二维码）
      showWechatQRCode(url)
      break
    case 'weibo':
      // 微博分享
      const weiboUrl = `https://service.weibo.com/share/share.php?url=${encodeURIComponent(url)}&title=${encodeURIComponent(title)}&pic=${encodeURIComponent(image)}`
      window.open(weiboUrl, '_blank')
      break
    case 'qq':
      // QQ分享
      const qqUrl = `https://connect.qq.com/widget/shareqq/index.html?url=${encodeURIComponent(url)}&title=${encodeURIComponent(title)}&desc=${encodeURIComponent(description)}&pics=${encodeURIComponent(image)}`
      window.open(qqUrl, '_blank')
      break
  }
}

// 复制链接
const handleCopyLink = async () => {
  if (!shareInfo.value) {
    await loadShareInfo()
  }

  try {
    await copy(shareInfo.value.url)
    ElMessage.success('链接已复制到剪贴板')
    
    // 记录分享
    await recordShare({
      content_type: props.contentType,
      content_id: props.contentId,
      platform: 'link'
    })
    shareCount.value++
  } catch (error) {
    ElMessage.error('复制失败')
  }
}

// 显示微信二维码
const showWechatQRCode = (url) => {
  // 这里可以使用第三方库生成二维码
  // 或者调用后端API生成二维码
  ElMessage.info('请使用微信扫描二维码分享')
  // TODO: 实现二维码显示
}

onMounted(() => {
  loadShareInfo()
})
</script>

<style scoped>
.share-count {
  margin-left: 4px;
  font-size: 12px;
  color: #64748b;
}

.share-popover {
  padding: 8px 0;
}

.share-title {
  padding: 0 16px 12px;
  font-size: 14px;
  font-weight: 500;
  color: #1e293b;
}

.share-platforms {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
  padding: 0 16px;
}

.platform-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 12px 8px;
  cursor: pointer;
  border-radius: 8px;
  transition: background-color 0.2s;
}

.platform-item:hover {
  background-color: #f1f5f9;
}

.platform-icon {
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  margin-bottom: 8px;
  font-size: 20px;
  color: white;
}

.platform-icon.wechat {
  background-color: #07c160;
}

.platform-icon.weibo {
  background-color: #e6162d;
}

.platform-icon.qq {
  background-color: #12b7f5;
}

.platform-icon.link {
  background-color: #64748b;
}

.platform-name {
  font-size: 12px;
  color: #475569;
}
</style>
