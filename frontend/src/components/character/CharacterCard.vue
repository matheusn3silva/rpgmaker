<template>
  <!--
    Cartão do personagem na lista (pedido do autor em 2026-12-14, no estilo da imagem de
    referência): o retrato grande em cima, o nome, raça e classe e uma linha da história.
    No pé, os recursos (só os que o sistema da ficha usa) e, em ícones, o sistema e o mundo.
    O cartão inteiro abre a ficha; Editar e Excluir ficam no canto do retrato.
  -->
  <article
    class="frame group relative flex h-full flex-col overflow-hidden rounded-xl transition-colors hover:border-line-strong focus-within:border-line-strong"
  >
    <!-- Retrato grande (sem foto: a inicial na cor do arquétipo) -->
    <div class="relative aspect-[3/4] w-full overflow-hidden bg-raised" data-testid="character-portrait">
      <img
        v-if="character.photoUrl"
        :src="character.photoUrl"
        alt=""
        loading="lazy"
        class="size-full object-cover object-[center_25%] transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none"
      />
      <div v-else class="flex size-full items-center justify-center" :class="archetype ? TINTS[character.archetype!] : 'bg-raised'" aria-hidden="true">
        <span class="font-display text-7xl font-bold" :class="archetype?.colorClass ?? 'text-fg-faint'">{{ character.name.charAt(0) || '?' }}</span>
      </div>

      <!-- Grau, como um selo -->
      <span
        class="absolute top-2 left-2 rounded-full border border-line bg-surface/85 px-2 py-0.5 text-xs font-semibold text-fg backdrop-blur-sm"
        :title="gradeLabel(character.level)"
        data-testid="character-grade"
      >
        Grau {{ character.level }}
      </span>

      <!-- Editar e Excluir (por cima do link que cobre o cartão) -->
      <div class="absolute top-2 right-2 z-10 flex gap-1">
        <RouterLink
          :to="`/characters/${character.id}/edit`"
          :class="ACTION"
          :aria-label="`Editar ${character.name}`"
          title="Editar"
        >
          <AppIcon name="edit" :size="15" />
        </RouterLink>
        <button
          type="button"
          :class="[ACTION, 'hover:text-danger']"
          :aria-label="`Excluir ${character.name}`"
          title="Excluir"
          data-testid="character-delete"
          @click="$emit('delete', character.id)"
        >
          <AppIcon name="trash" :size="15" />
        </button>
      </div>
    </div>

    <div class="flex flex-1 flex-col p-3">
      <h3 class="truncate text-base leading-snug font-semibold text-fg">
        <!-- O link cobre o cartão inteiro (área de clique grande e acessível) -->
        <RouterLink :to="`/characters/${character.id}`" class="after:absolute after:inset-0 focus-visible:outline-none group-hover:text-accent">
          {{ character.name }}
        </RouterLink>
      </h3>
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
      <div v-if="stats.length || otherSystem || character.world" class="mt-auto flex items-center gap-2.5 pt-2.5 text-xs">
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
      </div>
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import AppIcon, { type IconName } from '@/components/ui/AppIcon.vue'
import { ARCHETYPES, gradeLabel, type Archetype } from '@/domain/labels'
import { characterSubtitle } from '@/domain/character-list'
import { markdownExcerpt } from '@/utils/markdown'
import { hasPart, partsOf } from '@/domain/system-sheet'
import { OFFICIAL_SYSTEM_KEY } from '@/domain/systems'
import type { CharacterSummary } from '@/types/character.types'

const props = defineProps<{ character: CharacterSummary }>()

defineEmits<{ delete: [id: number] }>()

/** Botões redondos no canto do retrato, legíveis sobre qualquer foto. */
const ACTION =
  'flex size-8 items-center justify-center rounded-full border border-line bg-surface/85 text-fg-muted backdrop-blur-sm hover:text-fg focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none'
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
