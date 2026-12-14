<template>
  <!--
    Efeito como ícone (pedido do autor, 2026-12-13): uma bolinha verde (bom) ou vermelha
    (ruim) com o desenho do efeito (sem desenho: a inicial do nome) e, no canto, o dano
    ou a cura por turno num selo redondo ("−3", "+2"). O nome e a duração ficam na dica de
    quem usa o componente. No mapa (`xs`), a bolinha é sólida com um anel na cor do fundo,
    para não sumir sobre a peça nem sobre o mapa (2026-12-14).
  -->
  <span class="relative inline-flex shrink-0" data-testid="effect-badge">
    <span
      class="flex items-center justify-center rounded-full"
      :class="[SIZES[size].circle, tone]"
    >
      <AppIcon v-if="iconName" :name="iconName" :size="SIZES[size].icon" />
      <span v-else class="leading-none font-bold" :class="SIZES[size].text">{{ initial }}</span>
    </span>
    <span
      v-if="badge && size !== 'xs'"
      class="absolute -right-1.5 -bottom-1 flex h-4 min-w-4 items-center justify-center rounded-full border bg-surface px-1 text-[10px] leading-none font-bold tabular-nums"
      :class="effect.perTurn < 0 ? 'border-danger/60 text-danger' : 'border-success/60 text-success'"
      data-testid="effect-per-turn"
    >
      {{ badge }}
    </span>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { effectIconName, perTurnBadge } from '@/domain/token-effects'
import type { TokenEffect } from '@/types/table.types'

const props = withDefaults(
  defineProps<{
    effect: Pick<TokenEffect, 'name' | 'kind' | 'icon' | 'perTurn'>
    /** `xs` = no canto da peça, no mapa (sem o selo do dano/cura). */
    size?: 'xs' | 'sm' | 'md'
  }>(),
  { size: 'md' },
)

const SIZES = {
  xs: { circle: 'size-5 shadow-md ring-2 ring-surface', icon: 12, text: 'text-[11px]' },
  sm: { circle: 'size-8 border-2', icon: 15, text: 'text-xs' },
  md: { circle: 'size-10 border-2', icon: 19, text: 'text-sm' },
} as const

const iconName = computed(() => effectIconName(props.effect.icon))
/** Cores: suaves nos painéis; sólidas no mapa (`xs`). */
const tone = computed(() => {
  const good = props.effect.kind === 'BUFF'
  if (props.size === 'xs') return good ? 'bg-success text-surface' : 'bg-danger text-surface'
  return good ? 'border-success/70 bg-success-soft text-success' : 'border-danger/70 bg-danger-soft text-danger'
})
const initial = computed(() => props.effect.name.trim().charAt(0).toUpperCase() || '?')
const badge = computed(() => perTurnBadge(props.effect.perTurn))
</script>
