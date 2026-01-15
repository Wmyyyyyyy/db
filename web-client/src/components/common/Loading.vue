<template>
  <div class="flex items-center justify-center" :class="containerClass">
    <div class="relative" :style="{ width: sizeValue, height: sizeValue }">
      <!-- Spinner -->
      <div
        class="absolute inset-0 border-4 border-border rounded-full"
        :class="spinnerClass"
      ></div>
      <div
        class="absolute inset-0 border-4 border-transparent border-t-primary rounded-full animate-spin"
        :class="spinnerClass"
      ></div>
    </div>
    <p v-if="text" class="ml-3 text-muted-foreground" :class="textClass">{{ text }}</p>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  size: {
    type: String,
    default: 'md',
    validator: (value) => ['sm', 'md', 'lg', 'xl'].includes(value)
  },
  text: {
    type: String,
    default: ''
  },
  fullscreen: {
    type: Boolean,
    default: false
  }
})

const sizeValue = computed(() => {
  const sizes = {
    sm: '24px',
    md: '40px',
    lg: '56px',
    xl: '72px'
  }
  return sizes[props.size]
})

const spinnerClass = computed(() => {
  const classes = {
    sm: 'border-2',
    md: 'border-3',
    lg: 'border-4',
    xl: 'border-4'
  }
  return classes[props.size]
})

const textClass = computed(() => {
  const classes = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-lg',
    xl: 'text-xl'
  }
  return classes[props.size]
})

const containerClass = computed(() => {
  return props.fullscreen
    ? 'fixed inset-0 bg-card/80 backdrop-blur-sm z-50'
    : 'py-8'
})
</script>
