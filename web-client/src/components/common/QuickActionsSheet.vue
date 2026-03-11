<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition-opacity duration-200 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition-opacity duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="modelValue"
        class="fixed inset-0 z-[var(--z-modal-backdrop)] bg-background/80 backdrop-blur-sm"
        @click="close"
        aria-hidden="true"
      ></div>
    </Transition>

    <Transition
      enter-active-class="transition-transform duration-300 ease-out"
      enter-from-class="translate-y-full"
      enter-to-class="translate-y-0"
      leave-active-class="transition-transform duration-200 ease-in"
      leave-from-class="translate-y-0"
      leave-to-class="translate-y-full"
    >
      <div
        v-if="modelValue"
        class="fixed bottom-0 left-0 right-0 z-[var(--z-modal)] bg-card rounded-t-3xl shadow-2xl safe-area-inset"
        role="dialog"
        aria-label="快捷操作"
        aria-modal="true"
      >
        <div class="p-6">
          <div class="w-12 h-1.5 bg-muted-foreground/30 rounded-full mx-auto mb-6"></div>

          <h3 class="text-lg font-semibold text-foreground mb-4 text-center">快捷创作</h3>

          <div class="grid grid-cols-3 gap-4">
            <button
              v-for="action in actions"
              :key="action.id"
              @click="selectAction(action.id)"
              class="flex flex-col items-center gap-3 p-4 rounded-2xl bg-muted/50 hover:bg-muted transition-all duration-200 active:scale-95 touch-target group"
              :aria-label="action.label"
            >
              <div
                class="w-14 h-14 rounded-2xl flex items-center justify-center transition-all duration-200 group-hover:scale-110"
                :class="action.bgClass"
              >
                <svg
                  class="w-7 h-7"
                  :class="action.iconClass"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    :d="action.icon"
                  />
                </svg>
              </div>
              <span class="text-sm font-medium text-foreground">{{ action.label }}</span>
              <span class="text-xs text-muted-foreground">{{ action.desc }}</span>
            </button>
          </div>

          <button
            @click="close"
            class="w-full mt-6 py-3 text-center text-muted-foreground hover:text-foreground transition-colors duration-200"
          >
            取消
          </button>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
  import { watch } from 'vue'

  const props = defineProps({
    modelValue: {
      type: Boolean,
      default: false,
    },
  })

  const emit = defineEmits(['update:modelValue', 'action'])

  const actions = [
    {
      id: 'blog',
      label: '写博客',
      desc: '分享你的知识',
      icon: 'M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z',
      bgClass: 'bg-primary/20',
      iconClass: 'text-primary',
    },
    {
      id: 'dynamic',
      label: '发动态',
      desc: '记录此刻想法',
      icon: 'M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z',
      bgClass: 'bg-green-500/20',
      iconClass: 'text-green-600',
    },
    {
      id: 'column',
      label: '创建专栏',
      desc: '整理系列文章',
      icon: 'M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10',
      bgClass: 'bg-purple-500/20',
      iconClass: 'text-purple-600',
    },
  ]

  const close = () => {
    emit('update:modelValue', false)
  }

  const selectAction = actionId => {
    emit('action', actionId)
    close()
  }

  watch(
    () => props.modelValue,
    newValue => {
      if (newValue) {
        document.body.style.overflow = 'hidden'
      } else {
        document.body.style.overflow = ''
      }
    }
  )
</script>

<style scoped>
  .safe-area-inset {
    padding-bottom: env(safe-area-inset-bottom, 0);
  }
</style>
