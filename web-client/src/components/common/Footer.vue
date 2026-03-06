<template>
  <footer class="bg-muted border-t border-border mt-16">
    <div class="container-responsive py-12">
      <div class="grid grid-cols-1 md:grid-cols-4 gap-8">
        <!-- About -->
        <div>
          <h3 class="text-lg font-semibold font-serif text-foreground mb-4">关于我们</h3>
          <p class="text-sm text-muted-foreground leading-relaxed">
            静心启慧，心有所静，慧有所启。
          </p>
        </div>

        <!-- Quick Links -->
        <div>
          <h3 class="text-lg font-semibold font-serif text-foreground mb-4">快速链接</h3>
          <ul class="space-y-2">
            <li>
              <router-link
                to="/blogs"
                class="text-sm text-muted-foreground hover:text-primary transition-colors duration-300"
              >
                博客
              </router-link>
            </li>
            <li>
              <router-link
                to="/columns"
                class="text-sm text-muted-foreground hover:text-primary transition-colors duration-300"
              >
                专栏
              </router-link>
            </li>
            <li>
              <router-link
                to="/search"
                class="text-sm text-muted-foreground hover:text-primary transition-colors duration-300"
              >
                搜索
              </router-link>
            </li>
          </ul>
        </div>

        <!-- Support -->
        <div>
          <h3 class="text-lg font-semibold font-serif text-foreground mb-4">帮助与支持</h3>
          <ul class="space-y-2">
            <li>
              <router-link
                to="/help#guide"
                class="text-sm text-muted-foreground hover:text-primary transition-colors duration-300"
              >
                使用指南
              </router-link>
            </li>
            <li>
              <router-link
                to="/help#faq"
                class="text-sm text-muted-foreground hover:text-primary transition-colors duration-300"
              >
                常见问题
              </router-link>
            </li>
            <li>
              <router-link
                to="/help#contact"
                class="text-sm text-muted-foreground hover:text-primary transition-colors duration-300"
              >
                联系我们
              </router-link>
            </li>
            <li>
              <router-link
                to="/help#feedback"
                class="text-sm text-muted-foreground hover:text-primary transition-colors duration-300"
              >
                反馈建议
              </router-link>
            </li>
          </ul>
        </div>

        <!-- Legal -->
        <div>
          <h3 class="text-lg font-semibold font-serif text-foreground mb-4">法律信息</h3>
          <ul class="space-y-2">
            <li>
              <router-link
                to="/terms"
                class="text-sm text-muted-foreground hover:text-primary transition-colors duration-300"
              >
                服务条款
              </router-link>
            </li>
            <li>
              <router-link
                to="/privacy"
                class="text-sm text-muted-foreground hover:text-primary transition-colors duration-300"
              >
                隐私政策
              </router-link>
            </li>
            <li>
              <router-link
                to="/copyright"
                class="text-sm text-muted-foreground hover:text-primary transition-colors duration-300"
              >
                版权声明
              </router-link>
            </li>
          </ul>
        </div>
      </div>

      <!-- Bottom Bar -->
      <div class="mt-8 pt-8 border-t border-border">
        <div class="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
          <div class="flex flex-col items-center md:items-start space-y-2">
            <p class="text-sm text-muted-foreground opacity-70">
              © 2026 静心启慧. All rights reserved.
            </p>
            <a
              href="https://beian.miit.gov.cn/"
              target="_blank"
              rel="noopener noreferrer"
              class="text-sm text-muted-foreground opacity-70 hover:text-primary hover:opacity-100 transition-all duration-300"
            >
              皖ICP备2026001871号
            </a>
          </div>
        </div>
      </div>
    </div>
  </footer>
</template>

<script setup>

</script>
