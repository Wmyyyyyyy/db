<template>
  <section class="mb-8 md:mb-10">
    <h1 class="text-3xl md:text-4xl font-bold font-serif text-foreground leading-tight">
      {{ title }}
    </h1>
    <p v-if="subtitle" class="mt-2 text-base md:text-lg text-muted-foreground">
      {{ subtitle }}
    </p>
  </section>
</template>

<script setup>
defineProps({
  title: {
    type: String,
    required: true,
  },
  subtitle: {
    type: String,
    default: '',
  },
})
</script>
