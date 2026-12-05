<template>
  <!-- `frame` = moldura de manuscrito (borda dupla), definida em assets/main.css -->
  <component :is="as" class="frame rounded-md" :class="padded && 'p-4 sm:p-6'">
    <slot />
  </component>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ as?: string; padded?: boolean }>(), { as: 'div', padded: true })
</script>
