<template>
  <div
    class="flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line bg-raised"
    :class="SIZES[size]"
  >
    <img v-if="src" :src="src" :alt="`Foto de ${name}`" class="size-full object-cover" />
    <span v-else class="font-display font-bold" :class="[ARCHETYPES[archetype]?.colorClass, LETTER[size]]" aria-hidden="true">
      {{ name.charAt(0) || '?' }}
    </span>
  </div>
</template>

<script setup lang="ts">
import { ARCHETYPES, type Archetype } from '@/domain/labels'

withDefaults(
  defineProps<{ src?: string | null; name: string; archetype?: Archetype; size?: 'md' | 'lg' }>(),
  { archetype: 'ASHEN', size: 'md' },
)

const SIZES = { md: 'size-16', lg: 'size-28 sm:size-32' } as const
const LETTER = { md: 'text-2xl', lg: 'text-5xl' } as const
</script>
