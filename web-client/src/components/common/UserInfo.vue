<template>
  <div v-if="user" :class="containerClass" @click="handleClick">
    <!-- 头像 -->
    <UserAvatar
      :user="user"
      :size="avatarSize"
      :clickable="clickable"
      :bordered="avatarBordered"
      @click="handleAvatarClick"
    />

    <!-- 用户信息 -->
    <div v-if="showName" class="flex-1 min-w-0">
      <!-- 用户名/昵称 -->
      <UserName
        :user="
          nicknameDisplayType === 'both'
            ? { ...user, display_name: `${user.nickname} (${user.username})` }
            : user
        "
        :display-type="nameDisplayType"
        :max-length="nameMaxLength"
        :clickable="clickable"
        :size="nameSize"
        :weight="nameWeight"
        :custom-class="nameClass"
        @click="handleNameClick"
      />

      <!-- 额外信息（如简介、关注数等） -->
      <div v-if="showExtra && $slots.extra" class="mt-1">
        <slot name="extra"></slot>
      </div>
    </div>

    <!-- 右侧操作区域 -->
    <div v-if="$slots.actions" class="flex-shrink-0">
      <slot name="actions"></slot>
    </div>
  </div>
</template>

<script setup>
  import { computed } from 'vue'
  import UserAvatar from './UserAvatar.vue'
  import UserName from './UserName.vue'

  const props = defineProps({
    // 用户对象
    user: {
      type: Object,
      required: false,
      default: null,
    },
    // 布局方向：horizontal, vertical
    layout: {
      type: String,
      default: 'horizontal',
      validator: value => ['horizontal', 'vertical'].includes(value),
    },
    // 头像尺寸
    avatarSize: {
      type: String,
      default: 'md',
    },
    // 头像是否显示边框
    avatarBordered: {
      type: Boolean,
      default: false,
    },
    // 是否显示名称
    showName: {
      type: Boolean,
      default: true,
    },
    // 名称显示类型：nickname（优先昵称）, username（用户名）, both（昵称+用户名）
    nameDisplayType: {
      type: String,
      default: 'nickname',
    },
    // 名称最大长度
    nameMaxLength: {
      type: Number,
      default: 0,
    },
    // 名称字体大小
    nameSize: {
      type: String,
      default: 'base',
    },
    // 名称字体粗细
    nameWeight: {
      type: String,
      default: 'medium',
    },
    // 名称自定义类名
    nameClass: {
      type: String,
      default: 'text-foreground',
    },
    // 是否显示额外信息
    showExtra: {
      type: Boolean,
      default: true,
    },
    // 是否可点击
    clickable: {
      type: Boolean,
      default: false,
    },
    // 间距大小
    gap: {
      type: String,
      default: '3',
      validator: value => ['1', '2', '3', '4', '6', '8'].includes(value),
    },
    // 自定义容器类名
    customClass: {
      type: String,
      default: '',
    },
  })

  const emit = defineEmits(['click', 'avatar-click', 'name-click'])

  // 计算容器类名
  const containerClass = computed(() => {
    const classes = ['flex', 'items-center']

    // 布局方向
    if (props.layout === 'vertical') {
      classes.push('flex-col', 'text-center')
    }

    // 间距
    classes.push(`gap-${props.gap}`)

    // 可点击样式
    if (props.clickable) {
      classes.push('cursor-pointer hover:bg-muted transition-colors duration-300 rounded-lg p-2')
    }

    // 自定义类名
    if (props.customClass) {
      classes.push(props.customClass)
    }

    return classes.join(' ')
  })

  // 处理点击事件
  const handleClick = () => {
    if (props.clickable) {
      emit('click', props.user)
    }
  }

  const handleAvatarClick = () => {
    emit('avatar-click', props.user)
  }

  const handleNameClick = () => {
    emit('name-click', props.user)
  }
</script>
