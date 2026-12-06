<template>
  <!-- Barra de ferramentas do tabuleiro (embaixo, no meio) -->
  <div class="pointer-events-auto flex max-w-full flex-col items-center gap-2">
    <!-- Bandeja de dados -->
    <DiceTray v-if="dice" :busy="rolling" @roll="(count, sides) => $emit('roll-dice', count, sides)" />

    <!-- Opções do desenho -->
    <div
      v-if="tool === 'draw'"
      class="flex max-w-full flex-wrap items-center justify-center gap-1 rounded-xl border border-line-strong bg-hud p-1.5 shadow-lg"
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
      <span class="mx-1 h-6 w-px bg-line-strong" aria-hidden="true" />
      <button
        v-for="c in DRAW_COLORS"
        :key="c.value"
        type="button"
        class="size-7 rounded-full border-2 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
        :class="color === c.value ? 'border-fg ring-2 ring-accent-bg ring-offset-1 ring-offset-hud' : 'border-black/20'"
        :style="{ backgroundColor: c.value }"
        :aria-pressed="color === c.value"
        :title="c.label"
        :aria-label="`Cor: ${c.label}`"
        @click="color = c.value"
      />
      <span class="mx-1 h-6 w-px bg-line-strong" aria-hidden="true" />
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

    <!-- Opções do mapa de fundo (só o Mestre) -->
    <div
      v-if="tool === 'map'"
      class="flex max-w-full flex-wrap items-center justify-center gap-1 rounded-xl border border-line-strong bg-hud p-1.5 shadow-lg"
      role="group"
      aria-label="Mapa de fundo"
    >
      <input ref="file" type="file" :accept="MAP_IMAGE.accept" class="sr-only" tabindex="-1" aria-hidden="true" @change="onFile" />
      <button
        type="button"
        :class="[toolButton, toolOff]"
        :disabled="mapBusy"
        :title="background ? 'Trocar a imagem (mantém o lugar e o tamanho)' : 'Enviar uma imagem de mapa'"
        :aria-label="background ? 'Trocar o mapa' : 'Enviar mapa'"
        @click="fileInput?.click()"
      >
        <AppIcon :name="mapBusy ? 'refresh' : 'upload'" :size="18" :class="mapBusy && 'animate-spin'" />
        <span class="text-sm font-semibold" :class="background && 'hidden sm:inline'">{{ background ? 'Trocar' : 'Enviar mapa' }}</span>
      </button>

      <template v-if="background">
        <span class="mx-1 h-6 w-px bg-line-strong" aria-hidden="true" />
        <button type="button" :class="[toolButton, toolOff]" title="Diminuir o mapa" aria-label="Diminuir o mapa" @click="$emit('resize', resizeStep(background.width, -1))">
          <AppIcon name="minus" :size="18" />
        </button>
        <label class="flex items-center gap-1 text-sm text-fg-muted">
          <input
            :value="background.width"
            type="number"
            inputmode="decimal"
            :min="MAP_LIMITS.minWidth"
            :max="MAP_LIMITS.maxWidth"
            step="any"
            class="h-9 w-16 rounded-lg border border-line bg-raised px-2 text-center text-fg tabular-nums focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
            aria-label="Largura do mapa, em casas"
            @change="onWidth"
            @keydown.enter="($event.target as HTMLInputElement).blur()"
          />
          <span class="hidden sm:inline">casas</span>
        </label>
        <button type="button" :class="[toolButton, toolOff]" title="Aumentar o mapa" aria-label="Aumentar o mapa" @click="$emit('resize', resizeStep(background.width, 1))">
          <AppIcon name="plus" :size="18" />
        </button>
      </template>

      <span class="mx-1 h-6 w-px bg-line-strong" aria-hidden="true" />
      <button
        type="button"
        :class="[toolButton, showGrid ? toolOn : toolOff]"
        :aria-pressed="showGrid"
        title="Mostrar ou esconder a grade"
        @click="$emit('toggle-grid')"
      >
        <AppIcon name="board" :size="18" />
        <span class="text-sm font-semibold">Grade</span>
      </button>
      <button v-if="background" type="button" :class="[toolButton, toolOff]" title="Tirar o mapa do tabuleiro" aria-label="Tirar o mapa" @click="$emit('remove-map')">
        <AppIcon name="trash" :size="18" />
      </button>
      <p class="w-full px-1 text-center text-xs text-fg-muted">
        {{ background ? 'Arraste o tabuleiro para mover o mapa.' : 'JPG, PNG ou WebP, até 5MB. Todos veem o mapa.' }}
      </p>
    </div>

    <!-- Névoa de guerra (só o Mestre) -->
    <div
      v-if="tool === 'fog'"
      class="flex max-w-full flex-wrap items-center justify-center gap-1 rounded-xl border border-line-strong bg-hud p-1.5 shadow-lg"
      role="group"
      aria-label="Névoa de guerra"
    >
      <button
        type="button"
        :class="[toolButton, fogEnabled ? toolOn : toolOff]"
        :aria-pressed="fogEnabled"
        title="Ligar ou desligar a névoa para os jogadores"
        @click="$emit('toggle-fog')"
      >
        <AppIcon :name="fogEnabled ? 'eye-off' : 'eye'" :size="18" />
        <span class="text-sm font-semibold">{{ fogEnabled ? 'Névoa ligada' : 'Névoa desligada' }}</span>
      </button>
      <span class="mx-1 h-6 w-px bg-line-strong" aria-hidden="true" />
      <button type="button" :class="[toolButton, fogReveal ? toolOn : toolOff]" :aria-pressed="fogReveal" title="Arraste para revelar uma área" @click="fogReveal = true">
        <AppIcon name="eye" :size="18" />
        <span class="text-sm font-semibold">Revelar</span>
      </button>
      <button type="button" :class="[toolButton, !fogReveal ? toolOn : toolOff]" :aria-pressed="!fogReveal" title="Arraste para cobrir de novo" @click="fogReveal = false">
        <AppIcon name="eye-off" :size="18" />
        <span class="text-sm font-semibold">Cobrir</span>
      </button>
      <span class="mx-1 h-6 w-px bg-line-strong" aria-hidden="true" />
      <!-- Forma: retângulo arrastado ou pincel redondo (três tamanhos) -->
      <button
        type="button"
        :class="[toolButton, fogBrush === null ? toolOn : toolOff]"
        :aria-pressed="fogBrush === null"
        title="Arraste um retângulo"
        aria-label="Retângulo"
        @click="fogBrush = null"
      >
        <AppIcon name="square" :size="18" />
      </button>
      <button
        v-for="b in FOG_BRUSHES"
        :key="b.r"
        type="button"
        :class="[toolButton, fogBrush === b.r ? toolOn : toolOff]"
        :aria-pressed="fogBrush === b.r"
        :title="`Pincel ${b.label.toLowerCase()}: pinte para revelar ou cobrir`"
        :aria-label="`Pincel ${b.label.toLowerCase()}`"
        @click="fogBrush = b.r"
      >
        <span class="block rounded-full bg-current" :style="{ width: `${8 + b.r * 4}px`, height: `${8 + b.r * 4}px` }" />
      </button>
      <span class="mx-1 h-6 w-px bg-line-strong" aria-hidden="true" />
      <button type="button" :class="[toolButton, toolOff]" title="Cobrir a cena inteira de novo" @click="$emit('reset-fog')">
        <AppIcon name="refresh" :size="18" />
        <span class="text-sm font-semibold">Cobrir tudo</span>
      </button>
      <p class="w-full px-1 text-center text-xs text-fg-muted">
        {{
          fogEnabled
            ? `${fogBrush === null ? 'Arraste um retângulo' : 'Pinte'} no tabuleiro. Você vê através da névoa; os jogadores não.`
            : 'Ligue a névoa para os jogadores a verem.'
        }}
      </p>
    </div>

    <!-- Paredes: obstáculos que bloqueiam a visão das peças (só o Mestre) -->
    <div
      v-if="tool === 'walls'"
      class="flex max-w-full flex-wrap items-center justify-center gap-1 rounded-xl border border-line-strong bg-hud p-1.5 shadow-lg"
      role="group"
      aria-label="Paredes"
    >
      <p class="px-2 text-sm text-fg">
        {{ wallCount === 1 ? '1 parede' : `${wallCount} paredes` }}
      </p>
      <button v-if="wallCount" type="button" :class="[toolButton, toolOff]" title="Tirar todas as paredes desta cena" @click="$emit('clear-walls')">
        <AppIcon name="trash" :size="18" />
        <span class="text-sm font-semibold">Tirar todas</span>
      </button>
      <p class="w-full px-1 text-center text-xs text-fg-muted">
        Arraste de uma ponta a outra para pôr uma parede; toque numa parede para tirar. As paredes bloqueiam a visão das peças na névoa.
      </p>
    </div>

    <div class="flex max-w-full items-center gap-1 rounded-xl border border-line-strong bg-hud p-1.5 shadow-lg" role="toolbar" aria-label="Ferramentas do tabuleiro">
      <button
        v-for="t in tools"
        :key="t.value"
        type="button"
        :class="[toolButton, tool === t.value ? toolOn : toolOff]"
        :aria-pressed="tool === t.value"
        :title="t.hint"
        :aria-label="t.label"
        @click="tool = t.value"
      >
        <AppIcon :name="t.icon" :size="18" />
        <span class="hidden text-sm font-semibold md:inline">{{ t.label }}</span>
      </button>
      <button
        type="button"
        :class="[toolButton, dice ? toolOn : toolOff]"
        :aria-pressed="dice"
        title="Rolar dados: escolha quantos e de quantos lados"
        aria-label="Dados"
        @click="dice = !dice"
      >
        <AppIcon name="dice" :size="18" />
        <span class="hidden text-sm font-semibold md:inline">Dados</span>
      </button>
      <button
        v-if="canUndo"
        type="button"
        :class="[toolButton, toolOff]"
        title="Desfazer o último desenho, borracha ou limpeza (Ctrl+Z)"
        aria-label="Desfazer"
        @click="$emit('undo')"
      >
        <AppIcon name="undo" :size="18" />
      </button>
      <button v-if="isMaster" type="button" :class="[toolButton, toolOff]" title="Apagar todos os desenhos (Ctrl+Z desfaz)" aria-label="Limpar desenhos" @click="$emit('clear')">
        <AppIcon name="trash" :size="18" />
      </button>

      <span class="mx-1 h-6 w-px bg-line-strong" aria-hidden="true" />

      <button type="button" :class="[toolButton, toolOff]" title="Afastar" aria-label="Afastar" @click="$emit('zoom', -1)">
        <AppIcon name="minus" :size="18" />
      </button>
      <span class="hidden w-12 text-center text-sm font-semibold text-fg-muted tabular-nums sm:block" aria-live="polite">{{ zoomPercent }}%</span>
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
import { computed, useTemplateRef } from 'vue'
import AppIcon, { type IconName } from '@/components/ui/AppIcon.vue'
import { MAP_IMAGE, MAP_LIMITS, resizeStep } from '@/domain/board-map'
import { DRAW_COLORS, DRAW_WIDTHS } from '@/domain/drawing'
import { FOG_BRUSHES } from '@/domain/fog'
import type { BoardBackground, DrawingShape } from '@/types/table.types'
import type { BoardTool } from './TableCanvas.vue'
import DiceTray from './DiceTray.vue'

const props = defineProps<{
  isMaster: boolean
  zoomPercent: number
  background: BoardBackground | null
  showGrid: boolean
  mapBusy: boolean
  fogEnabled: boolean
  /** Paredes na cena (ferramenta Paredes). */
  wallCount?: number
  /** Uma rolagem a caminho do servidor (a bandeja espera). */
  rolling: boolean
  /** Há desenho seu para desfazer (Ctrl+Z). */
  canUndo?: boolean
}>()
const emit = defineEmits<{
  zoom: [direction: 1 | -1]
  fit: []
  clear: []
  undo: []
  upload: [file: File]
  resize: [width: number]
  'toggle-grid': []
  'remove-map': []
  'toggle-fog': []
  'reset-fog': []
  'clear-walls': []
  'roll-dice': [count: number, sides: number]
}>()

const tool = defineModel<BoardTool>('tool', { required: true })
const shape = defineModel<DrawingShape>('shape', { required: true })
const color = defineModel<string>('color', { required: true })
const width = defineModel<number>('width', { required: true })
/** Bandeja de dados aberta. */
const dice = defineModel<boolean>('dice', { default: false })
/** Ferramenta névoa: revelar (true) ou cobrir (false). */
const fogReveal = defineModel<boolean>('fogReveal', { default: true })
/** Ferramenta névoa: raio do pincel em casas (`null` = retângulo). */
const fogBrush = defineModel<number | null>('fogBrush', { default: null })

const TOOLS: { value: BoardTool; label: string; icon: IconName; hint: string }[] = [
  { value: 'move', label: 'Mover', icon: 'pointer', hint: 'Mover peças e andar pela mesa (arraste o fundo ou segure Espaço)' },
  { value: 'draw', label: 'Desenhar', icon: 'pen', hint: 'Desenhar no tabuleiro' },
  { value: 'erase', label: 'Borracha', icon: 'eraser', hint: 'Apagar desenhos (toque ou arraste por cima)' },
  { value: 'ruler', label: 'Régua', icon: 'ruler', hint: 'Medir distâncias: arraste de uma casa a outra (todos veem)' },
  { value: 'map', label: 'Mapa', icon: 'image', hint: 'Colocar, mover e redimensionar o mapa de fundo' },
  { value: 'fog', label: 'Névoa', icon: 'cloud', hint: 'Névoa de guerra: esconder a cena e revelar aos poucos' },
  { value: 'walls', label: 'Paredes', icon: 'wall', hint: 'Paredes que bloqueiam a visão das peças na névoa' },
]
/** Mapa de fundo, névoa e paredes são só do Mestre. */
const MASTER_TOOLS: BoardTool[] = ['map', 'fog', 'walls']
const tools = computed(() => TOOLS.filter((t) => !MASTER_TOOLS.includes(t.value) || props.isMaster))

const fileInput = useTemplateRef<HTMLInputElement>('file')

function onFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = '' // escolher o mesmo arquivo de novo também dispara
  if (file) emit('upload', file)
}

function onWidth(event: Event) {
  const input = event.target as HTMLInputElement
  const value = Number(input.value.replace(',', '.'))
  if (!props.background) return
  if (!Number.isFinite(value) || value <= 0) {
    input.value = String(props.background.width)
    return
  }
  emit('resize', value)
}

const SHAPES: { value: DrawingShape; label: string; icon: IconName }[] = [
  { value: 'free', label: 'Traço livre', icon: 'scribble' },
  { value: 'line', label: 'Linha', icon: 'line' },
  { value: 'rect', label: 'Retângulo', icon: 'square' },
  { value: 'circle', label: 'Círculo (área)', icon: 'circle' },
]

const toolButton =
  'flex h-9 min-w-9 items-center justify-center gap-1.5 rounded-lg px-2 transition-colors focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none'
const toolOn = 'bg-accent-bg text-on-accent'
const toolOff = 'text-fg-muted hover:bg-hud-hover hover:text-fg'
</script>
