<template>
  <div class="flex flex-col items-center gap-2">
    <CharacterAvatar :src="src" :name="name || '?'" :archetype="archetype" size="lg" />
    <label
      class="inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs text-fg-muted transition-colors
             hover:bg-raised hover:text-fg focus-within:ring-2 focus-within:ring-accent/60"
    >
      <AppIcon name="edit" :size="12" />
      {{ src ? 'Trocar foto' : 'Escolher foto' }}
      <input type="file" accept="image/jpeg,image/png,image/webp" class="sr-only" @change="$emit('select', $event)" />
    </label>
    <p class="text-[11px] text-fg-faint">JPG, PNG ou WebP · até 5 MB</p>
    <p v-if="error" class="text-xs text-danger">{{ error }}</p>
  </div>
</template>

<script setup lang="ts">
import AppIcon from '@/components/ui/AppIcon.vue'
import CharacterAvatar from '../CharacterAvatar.vue'
import type { Archetype } from '@/domain/labels'

defineProps<{ src: string | null; name: string; archetype?: Archetype | null; error?: string }>()
defineEmits<{ select: [event: Event] }>()
</script>
