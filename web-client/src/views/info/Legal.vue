<template>
  <div class="info-page legal-page">
    <div class="container">
      <div class="info-layout">
        <!-- Sidebar Navigation -->
        <aside class="info-sidebar">
          <h2 class="sidebar-title">法律信息</h2>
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
          <!-- 服务条款 -->
          <section id="terms" class="content-section">
            <h1 class="section-title">服务条款</h1>
            <div class="section-body">
              <p class="update-date">最后更新日期：2026年2月6日</p>
              
              <div class="legal-article">
                <h3>1. 导言与接受</h3>
                <p>欢迎使用“静心启慧”博客平台（以下简称“本平台”）。本服务条款（以下简称“条款”）是您与本平台运营者之间关于您访问和使用本平台所订立的法律协议。通过访问、注册或以其他方式使用本平台，即表示您已阅读、理解并同意受本条款的约束。</p>
              </div>

              <div class="legal-article">
                <h3>2. 账号注册与安全</h3>
                <ul>
                  <li>您必须提供真实、准确、完整的个人信息进行注册，并及时更新。</li>
                  <li>您有责任妥善保管您的账号密码。任何通过您的账号进行的操作均视为您的行为。</li>
                  <li>如发现账号被未经授权使用，请立即联系我们。</li>
                </ul>
              </div>

              <div class="legal-article">
                <h3>3. 用户行为准则</h3>
                <p>在使用本平台时，您承诺遵守所有适用的法律法规，不得：</p>
                <ul>
                  <li>发布、传播违法、淫秽、暴力、恐怖或仇恨言论。</li>
                  <li>侵犯他人的知识产权、名誉权、隐私权或其他合法权益。</li>
                  <li>利用本平台从事商业广告、垃圾邮件发送或欺诈活动。</li>
                  <li>干扰本平台的正常运行，包括但不限于攻击服务器、爬取非公开数据。</li>
                </ul>
              </div>

              <div class="legal-article">
                <h3>4. 内容发布与许可</h3>
                <p>您对自己在平台上发布的原创内容享有完整的版权。但通过发布内容，您授予本平台一项全球范围内的、非独家的、免费的、可分许可的权利，允许我们存储、展示、传播该内容，用于本平台的运营和推广。</p>
              </div>

              <div class="legal-article">
                <h3>5. 服务变更与终止</h3>
                <p>我们保留随时修改或中断服务的权利。如您违反本条款，我们有权在不通知的情况下限制、暂停或终止您的账号访问权限。</p>
              </div>
            </div>
          </section>

          <!-- 隐私政策 -->
          <section id="privacy" class="content-section">
            <h1 class="section-title">隐私政策</h1>
            <div class="section-body">
              <p class="update-date">最后更新日期：2026年2月6日</p>
              
              <div class="legal-article">
                <h3>1. 信息收集</h3>
                <p>我们可能会收集以下类型的信息：</p>
                <ul>
                  <li><strong>基本信息：</strong> 注册时提供的用户名、电子邮箱。</li>
                  <li><strong>使用数据：</strong> 包括您的访问时间、浏览页面、IP地址、浏览器类型等。</li>
                  <li><strong>互动信息：</strong> 您发布的评论、点赞、收藏及反馈建议。</li>
                </ul>
              </div>

              <div class="legal-article">
                <h3>2. 信息用途</h3>
                <p>您的个人信息将用于：</p>
                <ul>
                  <li>提供、维护并改进我们的服务。</li>
                  <li>向您发送必要的系统通知、安全警报及技术支持邮件。</li>
                  <li>防止欺诈和滥用，确保平台安全。</li>
                </ul>
              </div>

              <div class="legal-article">
                <h3>3. 信息共享与披露</h3>
                <p>我们承诺不会将您的个人信息出售给第三方。仅在以下情况下可能披露信息：</p>
                <ul>
                  <li>获得您的明确同意。</li>
                  <li>遵守法律法规的要求或执行法院命令。</li>
                  <li>保护本平台、其他用户或公众的合法权利和安全。</li>
                </ul>
              </div>

              <div class="legal-article">
                <h3>4. 数据安全</h3>
                <p>我们采取加密存储（如密码哈希）、HTTPS传输等行业标准的安全措施来保护您的数据。但请注意，互联网上的任何传输或存储方式都不是100%安全的。</p>
              </div>

              <div class="legal-article">
                <h3>5. 您的权利</h3>
                <p>您有权访问、更正或删除您的个人信息。您也可以随时注销账号。如有相关需求，请通过“个人设置”或联系支持团队处理。</p>
              </div>
            </div>
          </section>

          <!-- 版权声明 -->
          <section id="copyright" class="content-section">
            <h1 class="section-title">版权声明</h1>
            <div class="section-body">
              <div class="legal-article">
                <h3>1. 平台原创内容</h3>
                <p>© 2026 静心启慧。保留所有权利。本平台及其所有原始素材（包括但不限于标识、UI设计、文案、专有代码）均为本平台运营者所有。未经授权，禁止任何形式的转载或用于商业用途。</p>
              </div>

              <div class="legal-article">
                <h3>2. 用户原创内容</h3>
                <p>本平台尊重并保护用户的知识产权。用户发布的文章、图片等原创内容的版权归原作者所有。任何第三方如需转载，应征得原作者同意并注明出处。</p>
              </div>

              <div class="legal-article">
                <h3>3. 侵权申诉</h3>
                <p>如果您认为本平台上的任何内容侵犯了您的著作权，请准备以下材料并发送邮件至 <a href="mailto:support@jingxin.com">support@jingxin.com</a>：</p>
                <ul>
                  <li>权利人身份证明。</li>
                  <li>构成侵权的初步证明材料。</li>
                  <li>具体的侵权内容链接。</li>
                </ul>
                <p>我们将在收到有效通知后的合理时间内进行核实并处理。</p>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { 
  Files, 
  Lock, 
  DocumentCopy,
} from '@element-plus/icons-vue'

const activeSection = ref('terms')

const navItems = [
  { id: 'terms', label: '服务条款', icon: Files },
  { id: 'privacy', label: '隐私政策', icon: Lock },
  { id: 'copyright', label: '版权声明', icon: DocumentCopy },
]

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
/* 使用与 Help.vue 相同的样式结构，确保视觉一致性 */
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

.update-date {
  font-size: 0.9rem;
  color: #888;
  margin-bottom: 24px;
  font-style: italic;
}

.legal-article {
  margin-bottom: 32px;
}

.legal-article h3 {
  margin: 0 0 12px;
  color: #2c2c2c;
  font-size: 1.2rem;
  border-left: 4px solid #5a7d6e;
  padding-left: 12px;
}

.legal-article p {
  margin-bottom: 12px;
}

.legal-article ul {
  padding-left: 20px;
  margin-bottom: 12px;
}

.legal-article li {
  margin-bottom: 8px;
  list-style-type: disc;
}

.legal-article strong {
  color: #2c2c2c;
  font-weight: 600;
}

.legal-article a {
  color: #5a7d6e;
  text-decoration: none;
  font-weight: 500;
}

.legal-article a:hover {
  text-decoration: underline;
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
