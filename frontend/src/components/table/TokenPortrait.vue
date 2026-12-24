<template>
  <!-- Retrato da peça: a foto do personagem, a imagem do NPC ou a da criatura (Ficha e listas da Mesa) -->
  <CharacterAvatar
    v-if="token.character"
    :src="token.character.photoUrl"
    :name="token.name"
    :archetype="token.character.class?.archetype ?? null"
    :size="size"
  />
  <NpcImage v-else-if="token.npc" :src="token.npc.imageUrl" :name="token.name" :icon-size="SIZES[size].icon" :class="['shrink-0', SIZES[size].box]" />
  <CreatureImage v-else :src="token.creature?.imageUrl" :name="token.name" :icon-size="SIZES[size].icon" :class="['shrink-0', SIZES[size].box]" />
</template>

<script setup lang="ts">
import CreatureImage from '@/components/bestiary/CreatureImage.vue'
import CharacterAvatar from '@/components/character/CharacterAvatar.vue'
import NpcImage from '@/components/npc/NpcImage.vue'
import type { BoardToken } from '@/types/table.types'

withDefaults(defineProps<{ token: Pick<BoardToken, 'name' | 'character' | 'npc' | 'creature'>; size?: 'xs' | 'sm' | 'card' }>(), { size: 'sm' })

/** O mesmo tamanho do retrato do personagem (`CharacterAvatar`). */
const SIZES = {
  xs: { box: 'size-9', icon: 16 },
  sm: { box: 'size-11', icon: 20 },
  card: { box: 'size-20 sm:size-24', icon: 36 },
} as const
</script>
