<template>
  <div class="max-w-4xl mx-auto p-8 space-y-12">
    <h1 class="text-3xl font-bold font-serif text-slate-800 mb-8">
      用户信息组件示例
    </h1>

    <!-- UserAvatar 示例 -->
    <section class="space-y-4">
      <h2 class="text-2xl font-semibold font-serif text-slate-700">
        UserAvatar - 用户头像
      </h2>
      
      <div class="bg-white p-6 rounded-xl shadow-sm space-y-6">
        <!-- 不同尺寸 -->
        <div>
          <h3 class="text-lg font-medium mb-3">不同尺寸</h3>
          <div class="flex items-end gap-4">
            <div class="text-center">
              <UserAvatar :user="demoUser" size="xs" />
              <p class="text-xs mt-2">xs (24px)</p>
            </div>
            <div class="text-center">
              <UserAvatar :user="demoUser" size="sm" />
              <p class="text-xs mt-2">sm (32px)</p>
            </div>
            <div class="text-center">
              <UserAvatar :user="demoUser" size="md" />
              <p class="text-xs mt-2">md (40px)</p>
            </div>
            <div class="text-center">
              <UserAvatar :user="demoUser" size="lg" />
              <p class="text-xs mt-2">lg (48px)</p>
            </div>
            <div class="text-center">
              <UserAvatar :user="demoUser" size="xl" />
              <p class="text-xs mt-2">xl (64px)</p>
            </div>
            <div class="text-center">
              <UserAvatar :user="demoUser" size="2xl" />
              <p class="text-xs mt-2">2xl (96px)</p>
            </div>
          </div>
        </div>

        <!-- 带边框 -->
        <div>
          <h3 class="text-lg font-medium mb-3">带边框</h3>
          <div class="flex items-center gap-4">
            <UserAvatar :user="demoUser" size="lg" bordered />
            <UserAvatar :user="demoUser" size="lg" bordered border-color="blue-200" />
            <UserAvatar :user="demoUser" size="lg" bordered border-color="green-200" />
          </div>
        </div>

        <!-- 可点击 -->
        <div>
          <h3 class="text-lg font-medium mb-3">可点击（hover效果）</h3>
          <UserAvatar 
            :user="demoUser" 
            size="lg" 
            clickable 
            bordered
            @click="handleAvatarClick"
          />
        </div>
      </div>
    </section>

    <!-- UserName 示例 -->
    <section class="space-y-4">
      <h2 class="text-2xl font-semibold font-serif text-slate-700">
        UserName - 用户名
      </h2>
      
      <div class="bg-white p-6 rounded-xl shadow-sm space-y-6">
        <!-- 不同显示类型 -->
        <div>
          <h3 class="text-lg font-medium mb-3">显示类型</h3>
          <div class="space-y-2">
            <div>
              <span class="text-sm text-slate-500 mr-2">用户名：</span>
              <UserName :user="demoUser" display-type="username" />
            </div>
            <div>
              <span class="text-sm text-slate-500 mr-2">昵称：</span>
              <UserName :user="demoUser" display-type="nickname" />
            </div>
            <div>
              <span class="text-sm text-slate-500 mr-2">两者都显示：</span>
              <UserName :user="demoUser" display-type="both" />
            </div>
          </div>
        </div>

        <!-- 不同尺寸 -->
        <div>
          <h3 class="text-lg font-medium mb-3">字体大小</h3>
          <div class="space-y-2">
            <UserName :user="demoUser" size="xs" />
            <UserName :user="demoUser" size="sm" />
            <UserName :user="demoUser" size="base" />
            <UserName :user="demoUser" size="lg" />
            <UserName :user="demoUser" size="xl" />
          </div>
        </div>

        <!-- 不同粗细 -->
        <div>
          <h3 class="text-lg font-medium mb-3">字体粗细</h3>
          <div class="space-y-2">
            <UserName :user="demoUser" weight="light" />
            <UserName :user="demoUser" weight="normal" />
            <UserName :user="demoUser" weight="medium" />
            <UserName :user="demoUser" weight="semibold" />
            <UserName :user="demoUser" weight="bold" />
          </div>
        </div>

        <!-- 截断 -->
        <div>
          <h3 class="text-lg font-medium mb-3">文本截断</h3>
          <div class="space-y-2">
            <div class="max-w-xs">
              <UserName :user="longNameUser" :max-length="10" />
            </div>
            <div class="max-w-xs">
              <UserName :user="longNameUser" :max-length="20" />
            </div>
          </div>
        </div>

        <!-- 可点击 -->
        <div>
          <h3 class="text-lg font-medium mb-3">可点击</h3>
          <UserName 
            :user="demoUser" 
            clickable 
            @click="handleNameClick"
          />
        </div>
      </div>
    </section>

    <!-- UserInfo 示例 -->
    <section class="space-y-4">
      <h2 class="text-2xl font-semibold font-serif text-slate-700">
        UserInfo - 用户信息组合
      </h2>
      
      <div class="bg-white p-6 rounded-xl shadow-sm space-y-8">
        <!-- 基础用法 -->
        <div>
          <h3 class="text-lg font-medium mb-3">基础用法</h3>
          <UserInfo :user="demoUser" />
        </div>

        <!-- 垂直布局 -->
        <div>
          <h3 class="text-lg font-medium mb-3">垂直布局</h3>
          <UserInfo :user="demoUser" layout="vertical" />
        </div>

        <!-- 大尺寸 -->
        <div>
          <h3 class="text-lg font-medium mb-3">大尺寸头像 + 粗体名称</h3>
          <UserInfo 
            :user="demoUser" 
            avatar-size="xl"
            name-size="lg"
            name-weight="bold"
          />
        </div>

        <!-- 带额外信息 -->
        <div>
          <h3 class="text-lg font-medium mb-3">带额外信息</h3>
          <UserInfo :user="demoUser" avatar-size="lg">
            <template #extra>
              <p class="text-sm text-slate-500 mt-1">{{ demoUser.bio }}</p>
              <div class="flex gap-4 mt-2 text-xs text-slate-400">
                <span>123 关注</span>
                <span>456 粉丝</span>
              </div>
            </template>
          </UserInfo>
        </div>

        <!-- 带操作按钮 -->
        <div>
          <h3 class="text-lg font-medium mb-3">带操作按钮</h3>
          <UserInfo :user="demoUser">
            <template #actions>
              <button class="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors">
                关注
              </button>
            </template>
          </UserInfo>
        </div>

        <!-- 可点击 -->
        <div>
          <h3 class="text-lg font-medium mb-3">可点击（整体）</h3>
          <UserInfo 
            :user="demoUser" 
            clickable
            @click="handleUserClick"
          />
        </div>
      </div>
    </section>

    <!-- 实际应用场景 -->
    <section class="space-y-4">
      <h2 class="text-2xl font-semibold font-serif text-slate-700">
        实际应用场景
      </h2>
      
      <div class="space-y-6">
        <!-- 博客卡片中的作者 -->
        <div class="bg-white p-6 rounded-xl shadow-sm">
          <h3 class="text-lg font-medium mb-4">博客卡片中的作者信息</h3>
          <div class="border-t pt-4">
            <UserInfo 
              :user="demoUser" 
              avatar-size="sm"
              name-size="sm"
              name-weight="medium"
              clickable
            />
          </div>
        </div>

        <!-- 评论列表 -->
        <div class="bg-white p-6 rounded-xl shadow-sm">
          <h3 class="text-lg font-medium mb-4">评论列表</h3>
          <div class="space-y-4">
            <div class="flex gap-3">
              <UserAvatar :user="demoUser" size="md" />
              <div class="flex-1">
                <UserName :user="demoUser" weight="semibold" />
                <p class="text-sm text-slate-600 mt-1">这是一条评论内容...</p>
              </div>
            </div>
          </div>
        </div>

        <!-- 活跃作者列表 -->
        <div class="bg-white p-6 rounded-xl shadow-sm">
          <h3 class="text-lg font-medium mb-4">活跃作者列表</h3>
          <div class="space-y-2">
            <UserInfo
              v-for="user in activeAuthors"
              :key="user.id"
              :user="user"
              avatar-size="md"
              clickable
              custom-class="p-3 hover:bg-slate-50 rounded-lg"
            >
              <template #extra>
                <p class="text-sm text-slate-500">{{ user.blog_count }} 篇文章</p>
              </template>
            </UserInfo>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import UserAvatar from './UserAvatar.vue'
import UserName from './UserName.vue'
import UserInfo from './UserInfo.vue'

// 示例用户数据
const demoUser = ref({
  id: 1,
  username: 'zhangsan',
  nickname: '张三',
  avatar_url: '/default-avatar.png',
  bio: '热爱传统文化的创作者'
})

const longNameUser = ref({
  id: 2,
  username: 'verylongusernamethatshouldbetruncat',
  nickname: '这是一个非常非常长的昵称需要被截断',
  avatar_url: '/default-avatar.png'
})

const activeAuthors = ref([
  { id: 1, username: 'author1', nickname: '作者一', avatar_url: '/default-avatar.png', blog_count: 25 },
  { id: 2, username: 'author2', nickname: '作者二', avatar_url: '/default-avatar.png', blog_count: 18 },
  { id: 3, username: 'author3', nickname: '作者三', avatar_url: '/default-avatar.png', blog_count: 32 }
])

// 事件处理
const handleAvatarClick = () => {
  alert('头像被点击了！')
}

const handleNameClick = () => {
  alert('用户名被点击了！')
}

const handleUserClick = (user) => {
  alert(`用户信息被点击了：${user.username}`)
}
</script>
