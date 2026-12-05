<template>
  <!-- Retrato da criatura: a imagem, ou a caveira quando não há imagem -->
  <span class="flex items-center justify-center overflow-hidden rounded-full border-[3px] border-danger bg-raised text-danger">
    <img v-if="src" :src="src" :alt="`Imagem de ${name}`" class="size-full object-cover" />
    <AppIcon v-else name="skull" :size="iconSize" aria-hidden="true" />
  </span>
</template>

<script setup lang="ts">
import AppIcon from '@/components/ui/AppIcon.vue'

withDefaults(defineProps<{ src?: string | null; name: string; iconSize?: number }>(), { src: null, iconSize: 26 })
</script>
