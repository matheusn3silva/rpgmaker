<template>
  <component :is="as" class="bg-surface border border-line rounded-xl" :class="padded && 'p-5 sm:p-6'">
    <slot />
  </component>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ as?: string; padded?: boolean }>(), { as: 'div', padded: true })
</script>
