<template>
  <!--
    Efeitos da peça como ícones (aba Combate da Ficha e cartão da peça). A dica mostra
    "Nome - N turnos" e, no começo ou no fim da linha, alinha pela borda (o painel com
    rolagem cortaria o que passa). Com `interactive`, cada ícone é um botão que avisa
    qual foi tocado (a aba Combate abre os detalhes).
  -->
  <ul ref="list" class="flex flex-wrap" :class="size === 'md' ? 'gap-2.5 pb-1' : 'gap-1.5'" aria-label="Efeitos" data-testid="effect-list">
    <li v-for="effect in effects" :key="effect.id">
      <component
        :is="interactive ? 'button' : 'span'"
        :type="interactive ? 'button' : undefined"
        :role="interactive ? undefined : 'img'"
        class="flex rounded-full focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
        :class="selectedId === effect.id && 'ring-2 ring-accent/70'"
        :data-tip="effectTooltip(effect)"
        :data-tip-start="align[effect.id] === 'start' || undefined"
        :data-tip-end="align[effect.id] === 'end' || undefined"
        :aria-label="label(effect)"
        :aria-expanded="interactive ? selectedId === effect.id : undefined"
        :aria-controls="interactive ? controls : undefined"
        :data-testid="`effect-${effect.id}`"
        @mouseenter="place($event, effect.id)"
        @focus="place($event, effect.id)"
        @click="interactive && $emit('select', effect.id)"
      >
        <EffectBadge :effect="effect" :size="size" />
      </component>
    </li>
  </ul>
</template>

<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'
import EffectBadge from './EffectBadge.vue'
import { effectDetails, effectTooltip } from '@/domain/token-effects'
import type { TokenEffect } from '@/types/table.types'

withDefaults(
  defineProps<{
    effects: TokenEffect[]
    size?: 'sm' | 'md'
    /** Ícones tocáveis (botões); sem isso, só mostram. */
    interactive?: boolean
    /** O efeito aberto (ganha um anel). */
    selectedId?: string | null
    /** Id do quadro de detalhes que os botões abrem. */
    controls?: string
  }>(),
  { size: 'md', interactive: false, selectedId: null, controls: undefined },
)
defineEmits<{ select: [id: string] }>()

/** Para o leitor de tela: a dica e, se houver, o dano ou a cura por turno. */
function label(effect: TokenEffect) {
  return effect.perTurn ? `${effectTooltip(effect)}, ${effectDetails(effect)[0]}` : effectTooltip(effect)
}

/** Onde a dica de cada ícone alinha (perto das bordas da lista). */
const list = useTemplateRef<HTMLElement>('list')
const align = ref<Record<string, 'start' | 'end' | undefined>>({})
function place(event: Event, id: string) {
  const box = list.value?.getBoundingClientRect()
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  if (!box?.width) return
  const center = rect.left + rect.width / 2 - box.left
  align.value = { ...align.value, [id]: center < 90 ? 'start' : box.width - center < 90 ? 'end' : undefined }
}
</script>
