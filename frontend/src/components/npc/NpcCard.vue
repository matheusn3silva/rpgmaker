<template>
  <!--
    Cartão do NPC na lista (pedido do autor em 2026-12-14: o estilo dos personagens, com a
    categoria). A cor da categoria (Vilão vermelho, Aliado azul, Neutro âmbar) vai no selo, na
    borda e na faixa; sem imagem, a máscara na mesma cor. O cartão inteiro abre a edição.
  -->
  <GalleryCard
    :title="npc.name"
    :to="{ name: 'npc-edit', params: { id: npc.id } }"
    :image-url="npc.imageUrl"
    :fallback-class="info.tint"
    :badge="info.label"
    :badge-class="info.badge"
    badge-title="Categoria do NPC"
    :accent="{ border: info.border, bar: info.bar }"
    testid="npc"
  >
    <template #fallback>
      <AppIcon name="mask" :size="64" :class="info.text" />
    </template>

    <p v-if="subtitle" class="truncate text-sm text-fg-muted">{{ subtitle }}</p>
    <p class="mt-1 truncate text-sm" :class="excerpt ? 'text-fg-faint' : 'text-fg-faint italic'" data-testid="npc-excerpt">
      {{ excerpt || 'Sem anotações ainda.' }}
    </p>

    <template #footer>
      <span class="flex items-center gap-0.5 font-semibold text-vitality tabular-nums" title="Vida">
        <AppIcon name="heart" :size="13" class="shrink-0" />{{ npc.maxHp }}<span class="sr-only"> de Vida</span>
      </span>
      <span v-if="relation" class="truncate text-fg-muted" title="Relação com o grupo">{{ relation }}</span>
      <span class="ml-auto flex items-center gap-1.5 text-fg-muted">
        <span v-if="npc.onBoard" class="flex items-center gap-0.5 tabular-nums" :title="onBoardLabel" data-testid="npc-on-board">
          <AppIcon name="board" :size="14" />{{ npc.onBoard }}<span class="sr-only"> {{ onBoardLabel }}</span>
        </span>
        <span v-if="npc.world" class="flex" :title="`Mundo: ${npc.world.name}`" data-testid="npc-world">
          <AppIcon name="globe" :size="14" /><span class="sr-only">Mundo: {{ npc.world.name }}</span>
        </span>
      </span>
    </template>
  </GalleryCard>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import GalleryCard from '@/components/ui/GalleryCard.vue'
import { notesPreview } from '@/domain/bestiary'
import { CATEGORY_INFO, IMPORTANCE_INFO, npcCategory, RELATION_INFO, usesPdfSheet } from '@/domain/npc'
import type { Npc } from '@/types/npc.types'

const props = defineProps<{ npc: Npc }>()

const info = computed(() => CATEGORY_INFO[npcCategory(props.npc)])
const pdf = computed(() => usesPdfSheet(props.npc.system))
/** Ocupação · tipo (RPG Maker) ou o sistema (os outros). */
const subtitle = computed(() => [props.npc.occupation, pdf.value ? IMPORTANCE_INFO[props.npc.importance].short : props.npc.system.name].filter(Boolean).join(' · '))
/** Uma linha: a motivação (só na ficha do RPG Maker) ou as notas. */
const excerpt = computed(() => notesPreview((pdf.value && props.npc.motivation) || props.npc.notes || ''))
/** Relação com o grupo (ficha do RPG Maker), quando já se sabe. */
const relation = computed(() => (pdf.value && props.npc.relation !== 'DESCONHECIDA' ? RELATION_INFO[props.npc.relation].label : ''))
const onBoardLabel = computed(() => (props.npc.onBoard === 1 ? '1 peça nas mesas' : `${props.npc.onBoard} peças nas mesas`))
</script>
