<template>
  <div class="h-screen flex flex-col" style="background-color: var(--bg-page); color: var(--text-primary);">
    <AppNavbar />
    <main class="flex-1 min-h-0">
      <slot />
    </main>
  </div>
</template>

<script setup lang="ts">
import AppNavbar from '@/components/general/AppNavBar.vue'
</script>