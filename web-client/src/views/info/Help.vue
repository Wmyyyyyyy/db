<template>
  <div class="info-page help-page">
    <div class="container">
      <div class="info-layout">
        <!-- Sidebar Navigation -->
        <aside class="info-sidebar">
          <h2 class="sidebar-title">帮助与支持</h2>
          <nav class="sidebar-nav">
            <a
              v-for="item in navItems"
              :key="item.id"
              :href="'#' + item.id"
              :class="{ active: activeSection === item.id }"
              @click.prevent="scrollToSection(item.id)"
            >
              <el-icon><component :is="item.icon" /></el-icon>
              {{ item.label }}
            </a>
          </nav>
        </aside>

        <!-- Main Content -->
        <main class="info-content">
          <!-- 使用指南 -->
          <section id="guide" class="content-section">
            <h1 class="section-title">使用指南</h1>
            <div class="section-body">
              <p>欢迎来到静心启慧。本指南将帮助您快速了解如何使用我们的平台。</p>

              <h3>1. 注册与登录</h3>
              <p>点击页面右上角的“登录”按钮，您可以进入登录页面。如果您还没有账号，可以点击“立即注册”创建一个新账号。</p>

              <h3>2. 发布博客</h3>
              <p>登录后，点击导航栏的“发布”按钮即可进入编辑器。我们支持 Markdown 语法，让您的写作更加高效。</p>

              <h3>3. 关注与收藏</h3>
              <p>您可以关注感兴趣的创作者，或者将喜欢的文章加入收藏夹，以便日后查阅。</p>
            </div>
          </section>

          <!-- 常见问题 -->
          <section id="faq" class="content-section">
            <h1 class="section-title">常见问题</h1>
            <div class="section-body">
              <el-collapse v-model="activeFaqs">
                <el-collapse-item title="如何找回密码？" name="1">
                  <div>在登录页面点击“忘记密码”，按照提示输入您的邮箱或用户名进行找回。</div>
                </el-collapse-item>
                <el-collapse-item title="如何修改个人资料？" name="2">
                  <div>进入“个人设置”页面，您可以修改头像、昵称、个人简介等信息。</div>
                </el-collapse-item>
                <el-collapse-item title="文章审核需要多久？" name="3">
                  <div>通常情况下，文章会在 24 小时内完成审核。</div>
                </el-collapse-item>
              </el-collapse>
            </div>
          </section>

          <!-- 联系我们 -->
          <section id="contact" class="content-section">
            <h1 class="section-title">联系我们</h1>
            <div class="section-body">
              <p>如果您有任何疑问或需要人工帮助，可以通过以下方式联系我们：</p>
              <div class="contact-cards">
                <div class="contact-card">
                  <el-icon><Message /></el-icon>
                  <h4>电子邮箱</h4>
                  <p>support@jingxin.com</p>
                </div>
                <div class="contact-card">
                  <el-icon><ChatDotRound /></el-icon>
                  <h4>官方微信</h4>
                  <p>ddd-hhhhhhhh</p>
                </div>
              </div>
            </div>
          </section>

          <!-- 反馈建议 -->
          <section id="feedback" class="content-section">
            <h1 class="section-title">反馈建议</h1>
            <div class="section-body">
              <p>您的意见对我们非常重要，欢迎提交任何反馈或建议。</p>
              <el-form :model="feedbackForm" label-position="top">
                <el-form-item label="反馈类型">
                  <el-select v-model="feedbackForm.type" placeholder="请选择反馈类型">
                    <el-option label="功能建议" value="suggestion" />
                    <el-option label="程序错误" value="bug" />
                    <el-option label="内容投诉" value="complaint" />
                    <el-option label="其他" value="other" />
                  </el-select>
                </el-form-item>
                <el-form-item label="详细内容">
                  <el-input
                    v-model="feedbackForm.content"
                    type="textarea"
                    rows="4"
                    placeholder="请详细描述您的问题或建议..."
                  />
                </el-form-item>
                <el-form-item label="联系方式（可选）">
                  <el-input
                    v-model="feedbackForm.email"
                    placeholder="请输入您的邮箱，以便我们回复您"
                  />
                </el-form-item>
                <el-form-item>
                  <el-button
                    type="primary"
                    :loading="submitting"
                    @click="submitFeedback"
                  >
                    提交反馈
                  </el-button>
                </el-form-item>
              </el-form>
            </div>
          </section>
        </main>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, onUnmounted } from 'vue'
import {
  Document,
  QuestionFilled,
  Message,
  ChatDotRound,
  Edit,
} from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { feedbackApi } from '@/api/feedback'

const activeSection = ref('guide')
const activeFaqs = ref(['1'])

const navItems = [
  { id: 'guide', label: '使用指南', icon: Document },
  { id: 'faq', label: '常见问题', icon: QuestionFilled },
  { id: 'contact', label: '联系我们', icon: Message },
  { id: 'feedback', label: '反馈建议', icon: Edit },
]

const feedbackForm = reactive({
  type: '',
  content: '',
  email: '',
})

const submitting = ref(false)

const scrollToSection = (id) => {
  const element = document.getElementById(id)
  if (element) {
    const offset = 80
    const bodyRect = document.body.getBoundingClientRect().top
    const elementRect = element.getBoundingClientRect().top
    const elementPosition = elementRect - bodyRect
    const offsetPosition = elementPosition - offset

    window.scrollTo({
      top: offsetPosition,
      behavior: 'smooth',
    })
    activeSection.value = id
  }
}

const submitFeedback = async () => {
  if (!feedbackForm.type) {
    ElMessage.warning('请选择反馈类型')
    return
  }
  if (!feedbackForm.content) {
    ElMessage.warning('请填写反馈内容')
    return
  }
  if (feedbackForm.content.length < 5) {
    ElMessage.warning('反馈内容太短，请详细描述您的问题')
    return
  }

  try {
    submitting.value = true
    const response = await feedbackApi.submitFeedback(feedbackForm)

    if (response.code === 200) {
      ElMessage.success('感谢您的反馈，我们会尽快处理！')
      feedbackForm.type = ''
      feedbackForm.content = ''
      feedbackForm.email = ''
    } else {
      ElMessage.error(response.message || '提交失败，请稍后重试')
    }
  } catch (error) {
    console.error('Submit feedback error:', error)
    ElMessage.error('网络错误，请稍后重试')
  } finally {
    submitting.value = false
  }
}

// 监听滚动来更新侧边栏激活状态
const handleScroll = () => {
  const sections = navItems.map(item => document.getElementById(item.id))
  const scrollPosition = window.scrollY + 100

  for (let i = sections.length - 1; i >= 0; i--) {
    const section = sections[i]
    if (section && scrollPosition >= section.offsetTop) {
      activeSection.value = navItems[i].id
      break
    }
  }
}

onMounted(() => {
  window.addEventListener('scroll', handleScroll)
})

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll)
})
</script>

<style scoped>
.info-page {
  padding: 40px 0;
  background-color: #f9fbf9;
  min-height: calc(100vh - 200px);
}

.container {
  max-width: 1000px;
  margin: 0 auto;
  padding: 0 20px;
}

.info-layout {
  display: flex;
  gap: 40px;
}

.info-sidebar {
  width: 240px;
  position: sticky;
  top: 100px;
  height: fit-content;
}

.sidebar-title {
  font-size: 1.5rem;
  font-weight: 700;
  color: #2c2c2c;
  margin-bottom: 24px;
  padding-left: 12px;
}

.sidebar-nav {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.sidebar-nav a {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  color: #666;
  text-decoration: none;
  border-radius: 12px;
  transition: all 0.3s ease;
  font-weight: 500;
}

.sidebar-nav a:hover {
  background-color: #f0f4f2;
  color: #5a7d6e;
}

.sidebar-nav a.active {
  background-color: #5a7d6e;
  color: white;
  box-shadow: 0 4px 12px rgba(90, 125, 110, 0.2);
}

.info-content {
  flex: 1;
  background: white;
  padding: 40px;
  border-radius: 24px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.03);
}

.content-section {
  margin-bottom: 60px;
}

.content-section:last-child {
  margin-bottom: 0;
}

.section-title {
  font-size: 1.75rem;
  font-weight: 700;
  color: #2c2c2c;
  margin-bottom: 24px;
  padding-bottom: 12px;
  border-bottom: 2px solid #f0f4f2;
}

.section-body {
  color: #4a4a4a;
  line-height: 1.8;
}

.section-body h3 {
  margin: 24px 0 12px;
  color: #2c2c2c;
}

.contact-cards {
  display: grid;
  grid-template-cols: 1fr 1fr;
  gap: 20px;
  margin-top: 24px;
}

.contact-card {
  padding: 24px;
  background: #f9fbf9;
  border-radius: 16px;
  text-align: center;
  border: 1px solid #eef2f0;
}

.contact-card .el-icon {
  font-size: 2rem;
  color: #5a7d6e;
  margin-bottom: 12px;
}

.contact-card h4 {
  margin-bottom: 8px;
  color: #2c2c2c;
}

.contact-card p {
  margin: 0;
  color: #666;
}

@media (max-width: 768px) {
  .info-layout {
    flex-direction: column;
  }

  .info-sidebar {
    width: 100%;
    position: static;
    margin-bottom: 24px;
  }

  .sidebar-nav {
    flex-direction: row;
    overflow-x: auto;
    padding-bottom: 8px;
  }

  .sidebar-nav a {
    white-space: nowrap;
  }

  .info-content {
    padding: 24px;
  }
}
</style>
