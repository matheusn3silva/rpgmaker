<template>
  <!--
    Cartão do personagem na lista (pedido do autor em 2026-12-14, no estilo da imagem de
    referência): o retrato grande em cima (sem foto, a inicial na cor do arquétipo), o Grau num
    selo, o nome, raça e classe e uma linha da história. No pé, os recursos (só os que o sistema da
    ficha usa) e, em ícones, o sistema e o mundo. O cartão inteiro abre a ficha (GalleryCard).
  -->
  <GalleryCard
    :title="character.name"
    :to="`/characters/${character.id}`"
    :image-url="character.photoUrl"
    :fallback-class="archetype ? TINTS[character.archetype!] : undefined"
    :initial-class="archetype?.colorClass"
    :badge="`Grau ${character.level}`"
    :badge-title="gradeLabel(character.level)"
    badge-class="border-section/40 text-section"
    :edit-to="`/characters/${character.id}/edit`"
    deletable
    testid="character"
    @delete="$emit('delete', character.id)"
  >
    <p v-if="subtitle" class="truncate text-sm text-fg-muted" :title="archetype ? `Foco: ${archetype.focus}` : undefined">
      {{ character.race }}<template v-if="character.race && character.class_name"> · </template><span
        v-if="character.class_name"
        class="font-semibold"
        :class="archetype?.colorClass ?? 'text-accent'"
        >{{ character.class_name }}</span
      >
    </p>
    <p class="mt-1 truncate text-sm" :class="excerpt ? 'text-fg-faint' : 'text-fg-faint italic'" data-testid="character-excerpt">
      {{ excerpt || 'Sem história escrita ainda.' }}
    </p>

    <!-- Pé: recursos e, em ícones, o sistema (fora do oficial) e o mundo -->
    <template v-if="stats.length || otherSystem || character.world" #footer>
      <span v-for="stat in stats" :key="stat.label" class="flex items-center gap-0.5 font-semibold tabular-nums" :class="stat.color" :title="stat.label">
        <AppIcon :name="stat.icon" :size="13" class="shrink-0" />{{ stat.value }}<span class="sr-only"> de {{ stat.label }}</span>
      </span>
      <span class="ml-auto flex items-center gap-1.5 text-fg-muted">
        <span v-if="otherSystem" class="flex" :title="`Sistema: ${character.system!.name}`" data-testid="character-system">
          <AppIcon name="library" :size="14" /><span class="sr-only">Sistema: {{ character.system!.name }}</span>
        </span>
        <span v-if="character.world" class="flex" :title="`Mundo: ${character.world.name}`" data-testid="character-world">
          <AppIcon name="globe" :size="14" /><span class="sr-only">Mundo: {{ character.world.name }}</span>
        </span>
      </span>
    </template>
  </GalleryCard>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import AppIcon, { type IconName } from '@/components/ui/AppIcon.vue'
import GalleryCard from '@/components/ui/GalleryCard.vue'
import { ARCHETYPES, gradeLabel, type Archetype } from '@/domain/labels'
import { characterSubtitle } from '@/domain/character-list'
import { markdownExcerpt } from '@/utils/markdown'
import { hasPart, partsOf } from '@/domain/system-sheet'
import { OFFICIAL_SYSTEM_KEY } from '@/domain/systems'
import type { CharacterSummary } from '@/types/character.types'

const props = defineProps<{ character: CharacterSummary }>()

defineEmits<{ delete: [id: number] }>()

/** Fundo do retrato sem foto, na cor do arquétipo. */
const TINTS: Record<Archetype, string> = { ASHEN: 'bg-ashen/12', SHARD: 'bg-shard/12', LUMEN: 'bg-lumen/12' }

/** Só as 3 classes oficiais têm arquétipo (cor e foco). */
const archetype = computed(() => (props.character.archetype ? ARCHETYPES[props.character.archetype] : null))
const subtitle = computed(() => characterSubtitle(props.character))
const excerpt = computed(() => markdownExcerpt(props.character.history, 160))
/** Ficha de outro sistema que não o oficial. */
const otherSystem = computed(() => !!props.character.system && props.character.system.key !== OFFICIAL_SYSTEM_KEY)

/**
 * Vida, Centelha, Brasa e Movimento, só o que o sistema da ficha usa: Vida e Movimento vêm
 * dos Atributos; Centelha e Brasa, do Arquétipo.
 */
const stats = computed(() => {
  const s = props.character.status
  if (!s) return []
  const parts = partsOf(props.character.system)
  const attributes = hasPart(parts, 'ATRIBUTOS')
  const archetypeOn = hasPart(parts, 'ARQUETIPO')
  const list: { label: string; value: number; icon: IconName; color: string; on: boolean }[] = [
    { label: 'Vida', value: s.vitality, icon: 'heart', color: 'text-vitality', on: attributes },
    { label: 'Centelha', value: s.spark, icon: 'sparkles', color: 'text-spark', on: archetypeOn },
    { label: 'Brasa', value: s.embers, icon: 'flame', color: 'text-ember', on: archetypeOn },
    { label: 'Movimento', value: s.movement, icon: 'footprints', color: 'text-fg-muted', on: attributes },
  ]
  return list.filter((stat) => stat.on)
})
</script>
