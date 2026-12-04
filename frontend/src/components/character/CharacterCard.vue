<template>
  <article
    class="group relative flex gap-4 overflow-hidden rounded-xl border border-line bg-surface p-4 transition-colors
           hover:border-line-strong focus-within:border-line-strong"
  >
    <!-- Faixa com a cor do arquétipo -->
    <span class="absolute inset-y-0 left-0 w-1 bg-current" :class="archetype.colorClass" aria-hidden="true" />

    <div class="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line bg-raised">
      <img v-if="character.photoUrl" :src="character.photoUrl" :alt="`Foto de ${character.name}`" class="size-full object-cover" />
      <span v-else class="font-display text-2xl font-bold" :class="archetype.colorClass" aria-hidden="true">
        {{ character.name.charAt(0) }}
      </span>
    </div>

    <div class="flex min-w-0 flex-1 flex-col">
      <div class="flex items-start justify-between gap-2">
        <h3 class="min-w-0 truncate font-semibold text-fg">
          <!-- O link cobre o card inteiro (área de clique grande e acessível) -->
          <RouterLink :to="`/characters/${character.id}`" class="after:absolute after:inset-0 focus-visible:outline-none group-hover:text-accent">
            {{ character.name }}
          </RouterLink>
        </h3>
        <BaseBadge tone="accent" class="shrink-0">{{ gradeLabel(character.level) }}</BaseBadge>
      </div>

      <p class="mt-0.5 truncate text-xs text-fg-faint">
        {{ character.race }} · <span :class="archetype.colorClass">{{ character.class_name }}</span>
      </p>

      <div class="relative z-10 mt-auto flex justify-end gap-1 pt-2">
        <BaseButton variant="ghost" size="sm" :to="`/characters/${character.id}/edit`">
          <AppIcon name="edit" :size="14" /> Editar
        </BaseButton>
        <BaseButton variant="danger-ghost" size="sm" @click="$emit('delete', character.id)">
          <AppIcon name="trash" :size="14" /> Excluir
        </BaseButton>
      </div>
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { ARCHETYPES, gradeLabel } from '@/domain/labels'
import type { CharacterSummary } from '@/types/character.types'

const props = defineProps<{ character: CharacterSummary }>()

defineEmits<{ delete: [id: number] }>()

const archetype = computed(() => ARCHETYPES[props.character.archetype] ?? ARCHETYPES.ASHEN)
</script>
