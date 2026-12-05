<template>
  <article
    class="frame group relative flex h-full flex-col gap-4 rounded-md p-4 transition-colors sm:p-5
           hover:border-line-strong focus-within:border-line-strong"
  >
    <!-- Cabeçalho: retrato + identidade, com o Grau à direita -->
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
        <p v-if="character.kind === 'NPC'" class="mt-1 flex min-w-0 items-center gap-1.5 text-sm text-fg-faint">
          <BaseBadge tone="info">NPC</BaseBadge>
          <span class="truncate">{{ character.occupation || `Foco: ${archetype.focus}` }}</span>
        </p>
        <p v-else class="mt-0.5 text-sm text-fg-faint">Foco: {{ archetype.focus }}</p>
        <!-- Ficha de outro sistema que não o oficial -->
        <p v-if="character.system && !character.system.key" class="mt-1 flex min-w-0 items-center gap-1 text-xs text-fg-muted">
          <AppIcon name="library" :size="13" /> <span class="truncate">{{ character.system.name }}</span>
        </p>
      </div>

      <!-- Grau em destaque, como um selo -->
      <div class="flex shrink-0 flex-col items-center rounded-md border border-line bg-raised px-3 py-1.5" :title="gradeLabel(character.level)">
        <span class="font-display text-[0.65rem] font-semibold uppercase tracking-wider text-fg-faint">Grau</span>
        <span class="font-display text-2xl font-bold leading-none text-accent">{{ character.level }}</span>
      </div>
    </div>

    <!-- Recursos principais (faixa de largura total) -->
    <dl v-if="character.status" class="grid grid-cols-3 gap-2 sm:grid-cols-5">
      <div
        v-for="stat in stats"
        :key="stat.label"
        class="rounded-md border border-line bg-raised px-2 py-1.5 text-center"
        :class="stat.wide ? '' : 'hidden sm:block'"
      >
        <dt class="flex items-center justify-center gap-1 text-xs font-semibold text-fg-faint">
          <AppIcon v-if="stat.icon" :name="stat.icon" :size="12" class="shrink-0" :class="stat.color" /><span class="truncate">{{ stat.label }}</span>
        </dt>
        <dd class="font-display text-lg font-bold leading-tight" :class="stat.color ?? 'text-fg'">{{ stat.value }}</dd>
      </div>
    </dl>

    <!-- Trecho da história: ocupa o espaço que sobrar no card -->
    <p class="line-clamp-4 flex-1 text-sm leading-relaxed" :class="excerpt ? 'text-fg-muted' : 'italic text-fg-faint'">
      {{ excerpt || 'Sem história escrita ainda.' }}
    </p>

    <div class="relative z-10 flex justify-end gap-1 border-t border-line pt-3">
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
import AppIcon, { type IconName } from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import CharacterAvatar from './CharacterAvatar.vue'
import { ARCHETYPES, gradeLabel } from '@/domain/labels'
import { markdownExcerpt } from '@/utils/markdown'
import type { CharacterSummary } from '@/types/character.types'

const props = defineProps<{ character: CharacterSummary }>()

defineEmits<{ delete: [id: number] }>()

const archetype = computed(() => ARCHETYPES[props.character.archetype] ?? ARCHETYPES.ASHEN)
const excerpt = computed(() => markdownExcerpt(props.character.history, 280))

/** Vida, Centelha e Brasa sempre; Iniciativa e Movimento só a partir do tablet. */
const stats = computed(() => {
  const s = props.character.status
  if (!s) return []
  const list: { label: string; value: number; icon?: IconName; color?: string; wide: boolean }[] = [
    { label: 'Vida', value: s.vitality, icon: 'heart', color: 'text-vitality', wide: true },
    { label: 'Centelha', value: s.spark, icon: 'sparkles', color: 'text-spark', wide: true },
    { label: 'Brasa', value: s.embers, icon: 'flame', color: 'text-ember', wide: true },
    { label: 'Iniciativa', value: s.initiative, wide: false },
    { label: 'Movimento', value: s.movement, wide: false },
  ]
  return list
})
</script>
