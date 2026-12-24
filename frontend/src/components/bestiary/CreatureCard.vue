<template>
  <!--
    Cartão da criatura no bestiário (pedido do autor em 2026-12-14: como os personagens, com a
    foto mais baixa, 4:3). O tipo vai no selo (Monstro, Mini-chefe ou Chefão); sem imagem, a
    caveira na cor do tipo. O cartão inteiro abre a edição.
  -->
  <GalleryCard
    :title="creature.name"
    :to="{ name: 'creature-edit', params: { id: creature.id } }"
    :image-url="creature.imageUrl"
    aspect="landscape"
    :fallback-class="style.tint"
    :badge="KIND_INFO[creature.kind].short"
    :badge-class="style.badge"
    :badge-title="KIND_INFO[creature.kind].label"
    testid="creature"
  >
    <template #fallback>
      <AppIcon name="skull" :size="48" :class="style.icon" />
    </template>

    <p class="mt-0.5 truncate text-sm" :class="excerpt ? 'text-fg-faint' : 'text-fg-faint italic'" data-testid="creature-excerpt">
      {{ excerpt || 'Sem descrição ainda.' }}
    </p>

    <template #footer>
      <span class="flex items-center gap-0.5 font-semibold text-vitality tabular-nums" title="Vitalidade">
        <AppIcon name="heart" :size="13" class="shrink-0" />{{ creature.maxHp }}<span class="sr-only"> de Vitalidade</span>
      </span>
      <span v-if="creature.physicalDefense !== null" class="flex items-center gap-0.5 font-semibold text-shield tabular-nums" title="Defesa Física">
        <AppIcon name="shield" :size="13" class="shrink-0" />{{ creature.physicalDefense }}<span class="sr-only"> de Defesa Física</span>
      </span>
      <span v-if="creature.supernaturalDefense !== null" class="flex items-center gap-0.5 font-semibold text-soul tabular-nums" title="Defesa Sobrenatural">
        <AppIcon name="sparkles" :size="13" class="shrink-0" />{{ creature.supernaturalDefense }}<span class="sr-only"> de Defesa Sobrenatural</span>
      </span>
      <span v-if="creature.pulses" class="flex items-center gap-0.5 font-semibold text-spark tabular-nums" title="Pulsos por combate">
        <AppIcon name="zap" :size="13" class="shrink-0" />{{ creature.pulses }}<span class="sr-only"> {{ creature.pulses === 1 ? 'Pulso' : 'Pulsos' }}</span>
      </span>
      <span class="ml-auto flex items-center gap-1.5 text-fg-muted">
        <span v-if="creature.onBoard" class="flex items-center gap-0.5 tabular-nums" :title="onBoardLabel" data-testid="creature-on-board">
          <AppIcon name="board" :size="14" />{{ creature.onBoard }}<span class="sr-only"> {{ onBoardLabel }}</span>
        </span>
        <span v-if="creature.world" class="flex" :title="`Mundo: ${creature.world.name}`" data-testid="creature-world">
          <AppIcon name="globe" :size="14" /><span class="sr-only">Mundo: {{ creature.world.name }}</span>
        </span>
      </span>
    </template>
  </GalleryCard>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import GalleryCard from '@/components/ui/GalleryCard.vue'
import { KIND_INFO, KIND_STYLE, notesPreview } from '@/domain/bestiary'
import type { Creature } from '@/types/creature.types'

const props = defineProps<{ creature: Creature }>()

const style = computed(() => KIND_STYLE[props.creature.kind])
/** Uma linha: a descrição ou, sem ela, as notas do Mestre (só o Chefão tem). */
const excerpt = computed(() => notesPreview(props.creature.description || props.creature.notes || ''))
const onBoardLabel = computed(() => (props.creature.onBoard === 1 ? '1 peça nas mesas' : `${props.creature.onBoard} peças nas mesas`))
</script>
