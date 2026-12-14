<template>
  <!-- Barra de ferramentas do mapa (embaixo, no meio): ícones com o nome embaixo no computador
       (só o ícone no celular), com dica; a ativa fica com o fundo azul suave -->
  <div class="pointer-events-auto flex max-w-full flex-col items-center gap-2">
    <!-- Bandeja de dados -->
    <DiceTray v-if="dice" :busy="rolling" @roll="(count, sides) => $emit('roll-dice', count, sides)" />

    <!-- Opções do desenho: lápis ou borracha; formas, cores e traços do lápis -->
    <div
      v-if="drawGroup"
      class="hud flex max-w-full flex-wrap items-center justify-center gap-1 rounded-xl p-1.5 shadow-lg"
      role="group"
      aria-label="Opções do desenho"
    >
      <button type="button" :class="[toolButton, tool === 'draw' && toolOn]" :aria-pressed="tool === 'draw'" data-tip="Desenhar no tabuleiro" @click="tool = 'draw'">
        <AppIcon name="pen" :size="18" />
        <span class="text-sm font-semibold">Lápis</span>
      </button>
      <button
        type="button"
        :class="[toolButton, tool === 'erase' && toolOn]"
        :aria-pressed="tool === 'erase'"
        data-tip="Apagar desenhos (toque ou arraste por cima)"
        data-testid="tool-erase"
        @click="tool = 'erase'"
      >
        <AppIcon name="eraser" :size="18" />
        <span class="text-sm font-semibold">Borracha</span>
      </button>
      <template v-if="tool === 'draw'">
        <span :class="SEP" aria-hidden="true" />
        <button
          v-for="option in SHAPES"
          :key="option.value"
          type="button"
          :class="[toolButton, shape === option.value && toolOn]"
          :aria-pressed="shape === option.value"
          :data-tip="option.label"
          :aria-label="option.label"
          @click="shape = option.value"
        >
          <AppIcon :name="option.icon" :size="18" />
        </button>
        <span :class="SEP" aria-hidden="true" />
        <button
          v-for="c in DRAW_COLORS"
          :key="c.value"
          type="button"
          class="size-7 rounded-full border-2 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
          :class="color === c.value ? 'border-fg ring-2 ring-accent-bg ring-offset-1 ring-offset-hud' : 'border-black/20'"
          :style="{ backgroundColor: c.value }"
          :aria-pressed="color === c.value"
          :data-tip="c.label"
          :aria-label="`Cor: ${c.label}`"
          @click="color = c.value"
        />
        <span :class="SEP" aria-hidden="true" />
        <button
          v-for="w in DRAW_WIDTHS"
          :key="w.value"
          type="button"
          :class="[toolButton, width === w.value && toolOn]"
          :aria-pressed="width === w.value"
          :data-tip="w.label"
          :aria-label="`Traço ${w.label.toLowerCase()}`"
          @click="width = w.value"
        >
          <span class="block rounded-full bg-current" :style="{ width: '18px', height: `${Math.round(w.value * 22)}px` }" />
        </button>
      </template>
      <template v-if="isMaster">
        <span :class="SEP" aria-hidden="true" />
        <button type="button" :class="toolButton" data-tip="Apagar todos os desenhos (Ctrl+Z desfaz)" aria-label="Limpar desenhos" @click="$emit('clear')">
          <AppIcon name="trash" :size="18" />
          <span class="hidden text-sm font-semibold sm:inline">Limpar tudo</span>
        </button>
      </template>
      <p v-if="tool === 'erase'" class="hud-muted w-full px-1 text-center text-xs">
        {{ isMaster ? 'Toque ou passe por cima de um desenho para apagar.' : 'Toque ou passe por cima de um desenho seu para apagar.' }}
      </p>
    </div>

    <!-- Opções do mapa de fundo (só o Mestre) -->
    <div
      v-if="tool === 'map'"
      class="hud flex max-w-full flex-wrap items-center justify-center gap-1 rounded-xl p-1.5 shadow-lg"
      role="group"
      aria-label="Mapa de fundo"
    >
      <input ref="file" type="file" :accept="MAP_IMAGE.accept" class="sr-only" tabindex="-1" aria-hidden="true" @change="onFile" />
      <button
        type="button"
        :class="toolButton"
        :disabled="mapBusy"
        :data-tip="background ? 'Trocar a imagem (mantém o lugar e o tamanho)' : 'Enviar uma imagem de mapa'"
        :aria-label="background ? 'Trocar o mapa' : 'Enviar mapa'"
        @click="fileInput?.click()"
      >
        <AppIcon :name="mapBusy ? 'refresh' : 'upload'" :size="18" :class="mapBusy && 'animate-spin'" />
        <span class="text-sm font-semibold" :class="background && 'hidden sm:inline'">{{ background ? 'Trocar' : 'Enviar mapa' }}</span>
      </button>

      <template v-if="background">
        <span :class="SEP" aria-hidden="true" />
        <button type="button" :class="toolButton" data-tip="Diminuir o mapa" aria-label="Diminuir o mapa" @click="$emit('resize', resizeStep(background.width, -1))">
          <AppIcon name="minus" :size="18" />
        </button>
        <label class="hud-muted flex items-center gap-1 text-sm">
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
        <button type="button" :class="toolButton" data-tip="Aumentar o mapa" aria-label="Aumentar o mapa" @click="$emit('resize', resizeStep(background.width, 1))">
          <AppIcon name="plus" :size="18" />
        </button>
      </template>

      <span :class="SEP" aria-hidden="true" />
      <button
        type="button"
        :class="[toolButton, showGrid && toolOn]"
        :aria-pressed="showGrid"
        data-tip="Mostrar ou esconder a grade"
        @click="$emit('toggle-grid')"
      >
        <AppIcon name="board" :size="18" />
        <span class="text-sm font-semibold">Grade</span>
      </button>
      <button v-if="background" type="button" :class="toolButton" data-tip="Tirar o mapa do tabuleiro" aria-label="Tirar o mapa" @click="$emit('remove-map')">
        <AppIcon name="trash" :size="18" />
      </button>
      <p class="hud-muted w-full px-1 text-center text-xs">
        {{ background ? 'Arraste o tabuleiro para mover o mapa.' : 'JPG, PNG ou WebP, até 5MB. Todos veem o mapa.' }}
      </p>
    </div>

    <!-- Névoa de guerra e paredes (só o Mestre) -->
    <div
      v-if="fogGroup"
      class="hud flex max-w-full flex-wrap items-center justify-center gap-1 rounded-xl p-1.5 shadow-lg"
      role="group"
      aria-label="Névoa de guerra"
    >
      <button
        type="button"
        :class="[toolButton, fogEnabled && toolOn]"
        :aria-pressed="fogEnabled"
        data-tip="Ligar ou desligar a névoa para os jogadores"
        @click="$emit('toggle-fog')"
      >
        <AppIcon :name="fogEnabled ? 'eye-off' : 'eye'" :size="18" />
        <span class="text-sm font-semibold">{{ fogEnabled ? 'Névoa ligada' : 'Névoa desligada' }}</span>
      </button>
      <button
        type="button"
        :class="[toolButton, fogPreview && toolOn]"
        :aria-pressed="fogPreview"
        :disabled="!fogEnabled"
        class="disabled:opacity-50"
        :data-tip="fogEnabled ? 'Ver a névoa como os jogadores veem (com as paredes)' : 'Ligue a névoa para ver como os jogadores'"
        data-testid="fog-preview"
        @click="fogPreview = !fogPreview"
      >
        <AppIcon name="users" :size="18" />
        <span class="text-sm font-semibold">Ver como jogador</span>
      </button>
      <span :class="SEP" aria-hidden="true" />
      <!-- Pintar a névoa ou pôr paredes -->
      <button type="button" :class="[toolButton, tool === 'fog' && toolOn]" :aria-pressed="tool === 'fog'" data-tip="Revelar e cobrir partes do mapa" @click="tool = 'fog'">
        <AppIcon name="cloud" :size="18" />
        <span class="text-sm font-semibold">Névoa</span>
      </button>
      <button
        type="button"
        :class="[toolButton, tool === 'walls' && toolOn]"
        :aria-pressed="tool === 'walls'"
        data-tip="Paredes que bloqueiam a visão das peças na névoa"
        data-testid="tool-walls"
        @click="tool = 'walls'"
      >
        <AppIcon name="wall" :size="18" />
        <span class="text-sm font-semibold">Paredes</span>
      </button>

      <!-- Névoa: revelar/cobrir com retângulo ou pincel -->
      <div v-if="tool === 'fog'" class="flex w-full flex-wrap items-center justify-center gap-1">
        <button type="button" :class="[toolButton, fogReveal && toolOn]" :aria-pressed="fogReveal" data-tip="Arraste para revelar uma área" @click="fogReveal = true">
          <AppIcon name="eye" :size="18" />
          <span class="text-sm font-semibold">Revelar</span>
        </button>
        <button type="button" :class="[toolButton, !fogReveal && toolOn]" :aria-pressed="!fogReveal" data-tip="Arraste para cobrir de novo" @click="fogReveal = false">
          <AppIcon name="eye-off" :size="18" />
          <span class="text-sm font-semibold">Cobrir</span>
        </button>
        <span :class="SEP" aria-hidden="true" />
        <!-- Forma: retângulo arrastado ou pincel redondo (três tamanhos) -->
        <button
          type="button"
          :class="[toolButton, fogBrush === null && toolOn]"
          :aria-pressed="fogBrush === null"
          data-tip="Arraste um retângulo"
          aria-label="Retângulo"
          @click="fogBrush = null"
        >
          <AppIcon name="square" :size="18" />
        </button>
        <button
          v-for="b in FOG_BRUSHES"
          :key="b.r"
          type="button"
          :class="[toolButton, fogBrush === b.r && toolOn]"
          :aria-pressed="fogBrush === b.r"
          :data-tip="`Pincel ${b.label.toLowerCase()}: pinte para revelar ou cobrir`"
          :aria-label="`Pincel ${b.label.toLowerCase()}`"
          @click="fogBrush = b.r"
        >
          <span class="block rounded-full bg-current" :style="{ width: `${8 + b.r * 4}px`, height: `${8 + b.r * 4}px` }" />
        </button>
        <span :class="SEP" aria-hidden="true" />
        <button type="button" :class="toolButton" data-tip="Cobrir a cena inteira de novo" @click="$emit('reset-fog')">
          <AppIcon name="refresh" :size="18" />
          <span class="text-sm font-semibold">Cobrir tudo</span>
        </button>
      </div>

      <!-- Paredes: obstáculos que bloqueiam a visão das peças -->
      <div v-else class="flex w-full flex-wrap items-center justify-center gap-1">
        <p class="hud-text px-2 text-sm" data-testid="wall-count">{{ wallCount === 1 ? '1 parede' : `${wallCount ?? 0} paredes` }}</p>
        <button v-if="wallCount" type="button" :class="toolButton" data-tip="Tirar todas as paredes desta cena" @click="$emit('clear-walls')">
          <AppIcon name="trash" :size="18" />
          <span class="text-sm font-semibold">Tirar todas</span>
        </button>
      </div>

      <p class="hud-muted w-full px-1 text-center text-xs">{{ fogHint }}</p>
    </div>

    <div class="hud flex max-w-full flex-wrap items-center justify-center gap-1 rounded-xl p-1.5 shadow-lg" role="toolbar" aria-label="Ferramentas do tabuleiro">
      <button
        v-for="t in tools"
        :key="t.value"
        type="button"
        :class="[mainButton, isActive(t.value) && toolOn]"
        :aria-pressed="isActive(t.value)"
        :data-tip="`${t.label}: ${t.hint}`"
        :aria-label="t.label"
        @click="pick(t.value)"
      >
        <AppIcon :name="t.icon" :size="18" />
        <span :class="MAIN_LABEL" aria-hidden="true">{{ t.label }}</span>
      </button>
      <!-- No celular a barra não teria espaço: fica sem esta divisória -->
      <span :class="[SEP, 'max-sm:hidden']" aria-hidden="true" />
      <button
        type="button"
        :class="[mainButton, dice && toolOn]"
        :aria-pressed="dice"
        data-tip="Dados: escolha quantos e de quantos lados"
        aria-label="Dados"
        @click="dice = !dice"
      >
        <AppIcon name="dice" :size="18" />
        <span :class="MAIN_LABEL" aria-hidden="true">Dados</span>
      </button>
      <button
        v-if="canUndo"
        type="button"
        :class="toolButton"
        data-tip="Desfazer o último desenho, borracha ou limpeza (Ctrl+Z)"
        aria-label="Desfazer"
        @click="$emit('undo')"
      >
        <AppIcon name="undo" :size="18" />
      </button>

      <span :class="SEP" aria-hidden="true" />

      <button type="button" :class="toolButton" data-tip="Afastar" aria-label="Afastar" @click="$emit('zoom', -1)">
        <AppIcon name="minus" :size="18" />
      </button>
      <span class="hud-muted hidden w-12 text-center text-sm font-semibold tabular-nums sm:block" aria-live="polite">{{ zoomPercent }}%</span>
      <button type="button" :class="toolButton" data-tip="Aproximar" aria-label="Aproximar" @click="$emit('zoom', 1)">
        <AppIcon name="plus" :size="18" />
      </button>
      <button type="button" :class="toolButton" data-tip="Mostrar todas as peças" aria-label="Mostrar todas as peças" @click="$emit('fit')">
        <AppIcon name="locate" :size="18" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, useTemplateRef, watch } from 'vue'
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
/** Mestre vendo a névoa como os jogadores (com as paredes). */
const fogPreview = defineModel<boolean>('fogPreview', { default: false })

/** Botões da barra. Desenhar inclui a Borracha; Névoa inclui as Paredes (escolhidas nas opções). */
const TOOLS: { value: BoardTool; label: string; icon: IconName; hint: string }[] = [
  { value: 'move', label: 'Mover', icon: 'pointer', hint: 'Mover peças e andar pela mesa (arraste o fundo ou segure Espaço)' },
  { value: 'draw', label: 'Desenhar', icon: 'pen', hint: 'Desenhar e apagar (borracha) no tabuleiro' },
  { value: 'ruler', label: 'Régua', icon: 'ruler', hint: 'Medir distâncias: arraste de uma casa a outra (todos veem)' },
  { value: 'map', label: 'Mapa', icon: 'image', hint: 'Colocar, mover e redimensionar o mapa de fundo' },
  { value: 'fog', label: 'Névoa', icon: 'cloud', hint: 'Névoa de guerra e paredes: esconder a cena e revelar aos poucos' },
]
/** Mapa de fundo, névoa e paredes são só do Mestre. */
const MASTER_TOOLS: BoardTool[] = ['map', 'fog']
const tools = computed(() => TOOLS.filter((t) => !MASTER_TOOLS.includes(t.value) || props.isMaster))

/** Ferramentas que moram dentro de outro botão da barra. */
const GROUP_OF: Partial<Record<BoardTool, BoardTool>> = { erase: 'draw', walls: 'fog' }
const groupOf = (t: BoardTool) => GROUP_OF[t] ?? t
const drawGroup = computed(() => groupOf(tool.value) === 'draw')
const fogGroup = computed(() => groupOf(tool.value) === 'fog')
const isActive = (value: BoardTool) => groupOf(tool.value) === value
/** Última escolha dentro de cada grupo (voltar a Desenhar volta para a borracha, se era ela). */
const lastInGroup: Partial<Record<BoardTool, BoardTool>> = {}
watch(tool, (t) => (lastInGroup[groupOf(t)] = t), { immediate: true })
function pick(value: BoardTool) {
  if (isActive(value)) return
  tool.value = lastInGroup[value] ?? value
}

const fogHint = computed(() => {
  if (!props.fogEnabled) return 'Ligue a névoa para os jogadores a verem.'
  if (tool.value === 'walls') {
    return 'Arraste de uma ponta a outra para pôr uma parede; toque numa parede para tirar. Elas bloqueiam a visão das peças (dê Visão às peças no cartão delas). Use Ver como jogador para testar.'
  }
  return `${fogBrush.value === null ? 'Arraste um retângulo' : 'Pinte'} no tabuleiro. Você vê através da névoa; os jogadores não.`
})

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
  'hud-btn flex h-9 min-w-9 items-center justify-center gap-1.5 rounded-lg px-2 transition-colors focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none'
/** Botões principais: no computador, o ícone com o nome embaixo. */
const mainButton =
  'hud-btn flex h-9 min-w-9 items-center justify-center rounded-lg px-2 transition-colors focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none sm:h-12 sm:min-w-14 sm:flex-col sm:gap-1'
const MAIN_LABEL = 'hidden text-[0.7rem] leading-none font-semibold sm:block'
const toolOn = 'hud-btn-on'
const SEP = 'hud-sep mx-1 h-6 w-px'
</script>
