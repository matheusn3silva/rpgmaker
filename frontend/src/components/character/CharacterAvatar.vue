<template>
  <!-- Medalhão: retrato redondo com aro na cor do arquétipo -->
  <div
    class="flex shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-surface bg-raised
           ring-2 ring-offset-0"
    :class="[SIZES[size], archetype ? RINGS[archetype] : 'ring-line-strong']"
  >
    <img v-if="src" :src="src" :alt="`Foto de ${name}`" class="size-full object-cover" />
    <span v-else class="font-display font-bold" :class="[archetype ? ARCHETYPES[archetype].colorClass : 'text-fg-muted', LETTER[size]]" aria-hidden="true">
      {{ name.charAt(0) || '?' }}
    </span>
  </div>
</template>

<script setup lang="ts">
import { ARCHETYPES, type Archetype } from '@/domain/labels'

withDefaults(
  defineProps<{ src?: string | null; name: string; archetype?: Archetype | null; size?: 'xs' | 'sm' | 'md' | 'card' | 'lg' }>(),
  { archetype: 'ASHEN', size: 'md' },
)

const SIZES = { xs: 'size-9', sm: 'size-11', md: 'size-16', card: 'size-20 sm:size-24', lg: 'size-28 sm:size-32' } as const
const LETTER = { xs: 'text-sm', sm: 'text-lg', md: 'text-2xl', card: 'text-4xl', lg: 'text-5xl' } as const
const RINGS: Record<Archetype, string> = {
  ASHEN: 'ring-ashen/55',
  SHARD: 'ring-shard/55',
  LUMEN: 'ring-lumen/55',
}
</script>
