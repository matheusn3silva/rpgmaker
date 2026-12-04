<template>
  <article
    class="frame group relative flex h-full flex-col gap-4 rounded-md p-4 transition-colors sm:p-5
           hover:border-line-strong focus-within:border-line-strong"
  >
    <div class="flex items-center gap-4">
      <CharacterAvatar :src="character.photoUrl" :name="character.name" :archetype="character.archetype" size="card" />

      <div class="min-w-0 flex-1">
        <h3 class="line-clamp-2 break-words font-display text-lg font-bold leading-snug text-fg sm:text-xl">
          <!-- O link cobre o card inteiro (área de clique grande e acessível) -->
          <RouterLink :to="`/characters/${character.id}`" class="after:absolute after:inset-0 focus-visible:outline-none group-hover:text-accent">
            {{ character.name }}
          </RouterLink>
        </h3>
        <p class="mt-0.5 truncate text-fg-muted">
          {{ character.race }} · <span class="font-semibold" :class="archetype.colorClass">{{ character.class_name }}</span>
        </p>
        <div class="mt-2 flex flex-wrap gap-1.5">
          <BaseBadge tone="accent">{{ gradeLabel(character.level) }}</BaseBadge>
          <BaseBadge>{{ archetype.focus }}</BaseBadge>
        </div>
      </div>
    </div>

    <!-- Trecho da história: dá personalidade ao card -->
    <p class="line-clamp-2 min-h-[2.8em] text-sm leading-snug" :class="excerpt ? 'text-fg-muted' : 'italic text-fg-faint'">
      {{ excerpt || 'Sem história escrita ainda.' }}
    </p>

    <div class="relative z-10 mt-auto flex justify-end gap-1 border-t border-line pt-3">
      <BaseButton variant="ghost" size="sm" :to="`/characters/${character.id}/edit`">
        <AppIcon name="edit" :size="14" /> Editar
      </BaseButton>
      <BaseButton variant="danger-ghost" size="sm" @click="$emit('delete', character.id)">
        <AppIcon name="trash" :size="14" /> Excluir
      </BaseButton>
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import CharacterAvatar from './CharacterAvatar.vue'
import { ARCHETYPES, gradeLabel } from '@/domain/labels'
import { markdownExcerpt } from '@/utils/markdown'
import type { CharacterSummary } from '@/types/character.types'

const props = defineProps<{ character: CharacterSummary }>()

defineEmits<{ delete: [id: number] }>()

const archetype = computed(() => ARCHETYPES[props.character.archetype] ?? ARCHETYPES.ASHEN)
const excerpt = computed(() => markdownExcerpt(props.character.history, 180))
</script>
