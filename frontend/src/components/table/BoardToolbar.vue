<template>
  <!-- Barra de ferramentas do tabuleiro (embaixo, no meio) -->
  <div class="pointer-events-auto flex max-w-full flex-col items-center gap-2">
    <!-- Opções do desenho -->
    <div
      v-if="tool === 'draw'"
      class="flex max-w-full flex-wrap items-center justify-center gap-1 rounded-xl border border-line bg-surface p-1.5 shadow-lg"
      role="group"
      aria-label="Opções do desenho"
    >
      <button
        v-for="option in SHAPES"
        :key="option.value"
        type="button"
        :class="[toolButton, shape === option.value ? toolOn : toolOff]"
        :aria-pressed="shape === option.value"
        :title="option.label"
        :aria-label="option.label"
        @click="shape = option.value"
      >
        <AppIcon :name="option.icon" :size="18" />
      </button>
      <span class="mx-1 h-6 w-px bg-line" aria-hidden="true" />
      <button
        v-for="c in DRAW_COLORS"
        :key="c.value"
        type="button"
        class="size-7 rounded-full border-2 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
        :class="color === c.value ? 'border-fg ring-2 ring-accent-bg ring-offset-1 ring-offset-surface' : 'border-black/20'"
        :style="{ backgroundColor: c.value }"
        :aria-pressed="color === c.value"
        :title="c.label"
        :aria-label="`Cor: ${c.label}`"
        @click="color = c.value"
      />
      <span class="mx-1 h-6 w-px bg-line" aria-hidden="true" />
      <button
        v-for="w in DRAW_WIDTHS"
        :key="w.value"
        type="button"
        :class="[toolButton, width === w.value ? toolOn : toolOff]"
        :aria-pressed="width === w.value"
        :title="w.label"
        :aria-label="`Traço ${w.label.toLowerCase()}`"
        @click="width = w.value"
      >
        <span class="block rounded-full bg-current" :style="{ width: '18px', height: `${Math.round(w.value * 22)}px` }" />
      </button>
    </div>

    <div class="flex max-w-full items-center gap-1 rounded-xl border border-line bg-surface p-1.5 shadow-lg" role="toolbar" aria-label="Ferramentas do tabuleiro">
      <button
        v-for="t in TOOLS"
        :key="t.value"
        type="button"
        :class="[toolButton, tool === t.value ? toolOn : toolOff]"
        :aria-pressed="tool === t.value"
        :title="t.hint"
        @click="tool = t.value"
      >
        <AppIcon :name="t.icon" :size="18" />
        <span class="hidden text-sm font-semibold md:inline">{{ t.label }}</span>
      </button>
      <button v-if="isMaster" type="button" :class="[toolButton, toolOff]" title="Apagar todos os desenhos" aria-label="Limpar desenhos" @click="$emit('clear')">
        <AppIcon name="trash" :size="18" />
      </button>

      <span class="mx-1 h-6 w-px bg-line" aria-hidden="true" />

      <button type="button" :class="[toolButton, toolOff]" title="Afastar" aria-label="Afastar" @click="$emit('zoom', -1)">
        <AppIcon name="minus" :size="18" />
      </button>
      <span class="w-12 text-center text-sm font-semibold text-fg-muted tabular-nums" aria-live="polite">{{ zoomPercent }}%</span>
      <button type="button" :class="[toolButton, toolOff]" title="Aproximar" aria-label="Aproximar" @click="$emit('zoom', 1)">
        <AppIcon name="plus" :size="18" />
      </button>
      <button type="button" :class="[toolButton, toolOff]" title="Mostrar todas as peças" aria-label="Mostrar todas as peças" @click="$emit('fit')">
        <AppIcon name="locate" :size="18" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import AppIcon, { type IconName } from '@/components/ui/AppIcon.vue'
import { DRAW_COLORS, DRAW_WIDTHS } from '@/domain/drawing'
import type { DrawingShape } from '@/types/table.types'
import type { BoardTool } from './TableCanvas.vue'

defineProps<{ isMaster: boolean; zoomPercent: number }>()
defineEmits<{ zoom: [direction: 1 | -1]; fit: []; clear: [] }>()

const tool = defineModel<BoardTool>('tool', { required: true })
const shape = defineModel<DrawingShape>('shape', { required: true })
const color = defineModel<string>('color', { required: true })
const width = defineModel<number>('width', { required: true })

const TOOLS: { value: BoardTool; label: string; icon: IconName; hint: string }[] = [
  { value: 'move', label: 'Mover', icon: 'pointer', hint: 'Mover peças e andar pela mesa (arraste o fundo ou segure Espaço)' },
  { value: 'draw', label: 'Desenhar', icon: 'pen', hint: 'Desenhar no tabuleiro' },
  { value: 'erase', label: 'Borracha', icon: 'eraser', hint: 'Apagar desenhos (toque ou arraste por cima)' },
]

const SHAPES: { value: DrawingShape; label: string; icon: IconName }[] = [
  { value: 'free', label: 'Traço livre', icon: 'scribble' },
  { value: 'line', label: 'Linha', icon: 'line' },
  { value: 'rect', label: 'Retângulo', icon: 'square' },
  { value: 'circle', label: 'Círculo (área)', icon: 'circle' },
]

const toolButton =
  'flex h-9 min-w-9 items-center justify-center gap-1.5 rounded-lg px-2 transition-colors focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none'
const toolOn = 'bg-accent-bg text-on-accent'
const toolOff = 'text-fg-muted hover:bg-raised hover:text-fg'
</script>
