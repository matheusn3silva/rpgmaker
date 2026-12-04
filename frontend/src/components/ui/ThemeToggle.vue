<template>
  <BaseButton
    variant="ghost"
    size="icon"
    :aria-label="isDark ? 'Mudar para o tema claro' : 'Mudar para o tema escuro'"
    :title="isDark ? 'Tema claro' : 'Tema escuro'"
    @click="themeStore.setTheme(isDark ? 'light' : 'dark')"
  >
    <AppIcon :name="isDark ? 'sun' : 'moon'" />
  </BaseButton>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useThemeStore } from '@/stores/theme.store'
import AppIcon from './AppIcon.vue'
import BaseButton from './BaseButton.vue'

const themeStore = useThemeStore()
const isDark = computed(() => themeStore.theme === 'dark')
</script>
