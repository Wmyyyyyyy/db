<template>
  <component :is="tag" ref="containerRef" :class="contentClass" />
</template>

<script setup>
  import { ref, watch, onMounted } from 'vue'
  import DOMPurify from 'dompurify'

  const props = defineProps({
    html: {
      type: String,
      default: '',
    },
    tag: {
      type: String,
      default: 'div',
    },
    contentClass: {
      type: [String, Array, Object],
      default: '',
    },
    sanitize: {
      type: Boolean,
      default: true,
    },
    allowedTags: {
      type: Array,
      default: () => [],
    },
    allowedAttrs: {
      type: Array,
      default: () => [],
    },
    addLinkSafety: {
      type: Boolean,
      default: false,
    },
    lazyImage: {
      type: Boolean,
      default: false,
    },
  })

  const containerRef = ref(null)

  function sanitizeHtml(rawHtml) {
    if (!props.sanitize) return rawHtml

    const hasWhitelist = props.allowedTags.length > 0 || props.allowedAttrs.length > 0
    if (!hasWhitelist) {
      return DOMPurify.sanitize(rawHtml)
    }

    return DOMPurify.sanitize(rawHtml, {
      ALLOWED_TAGS: props.allowedTags.length > 0 ? props.allowedTags : undefined,
      ALLOWED_ATTR: props.allowedAttrs.length > 0 ? props.allowedAttrs : undefined,
      KEEP_CONTENT: true,
      RETURN_TRUSTED_TYPE: false,
    })
  }

  function hardenAnchors(root) {
    if (!props.addLinkSafety) return
    const links = root.querySelectorAll('a[href]')
    links.forEach(link => {
      const href = String(link.getAttribute('href') || '')
      const isExternal = href && !href.startsWith('/') && !href.startsWith('#')
      if (isExternal) {
        link.setAttribute('rel', 'noopener noreferrer')
        link.setAttribute('target', '_blank')
      }
    })
  }

  function hardenImages(root) {
    if (!props.lazyImage) return
    const images = root.querySelectorAll('img')
    images.forEach(img => {
      img.setAttribute('loading', 'lazy')
      if (!img.hasAttribute('alt')) {
        img.setAttribute('alt', '')
      }
    })
  }

  function renderHtml() {
    if (!containerRef.value) return
    const rawHtml = props.html || ''
    const safeHtml = sanitizeHtml(rawHtml)
    containerRef.value.innerHTML = safeHtml
    hardenAnchors(containerRef.value)
    hardenImages(containerRef.value)
  }

  watch(
    () => [
      props.html,
      props.sanitize,
      props.allowedTags.join(','),
      props.allowedAttrs.join(','),
      props.addLinkSafety,
      props.lazyImage,
    ],
    renderHtml
  )

  onMounted(() => {
    renderHtml()
  })
</script>
