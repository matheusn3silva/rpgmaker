<template>
  <!-- Área com rolagem: a grade pode ser maior que a tela (principalmente no celular) -->
  <div class="flex overflow-auto rounded-md border border-line bg-raised" :class="scrollerClass">
    <div
      ref="grid"
      class="battle-grid relative m-auto shrink-0 select-none"
      :style="{ width: `${cols * cellSize}px`, height: `${rows * cellSize}px`, backgroundSize: `${cellSize}px ${cellSize}px` }"
      aria-label="Tabuleiro"
      @pointerdown="onGridDown"
      @pointerup="onGridUp"
    >
      <!-- Casa de destino enquanto arrasta -->
      <div
        v-if="drag?.moved && dropCell"
        class="pointer-events-none absolute rounded-sm border-2"
        :class="dropBlocked ? 'border-danger bg-danger/15' : 'border-accent-bg bg-accent-bg/25'"
        :style="cellBox(dropCell)"
      />

      <button
        v-for="token in tokens"
        :key="token.id"
        type="button"
        class="group absolute flex items-center justify-center outline-none"
        :class="[
          token.canMove ? 'cursor-grab touch-none' : 'cursor-pointer',
          drag?.id === token.id ? 'z-30 cursor-grabbing' : 'transition-[left,top] duration-200 ease-out',
          selected === token.id && 'z-20',
        ]"
        :style="tokenBox(token)"
        :aria-label="tokenLabel(token)"
        :aria-pressed="selected === token.id"
        @pointerdown.stop="onTokenDown($event, token)"
        @pointermove="onTokenMove"
        @pointerup.stop="onTokenUp($event, token)"
        @pointercancel="drag = null"
        @keydown="onKey($event, token)"
      >
        <!-- Medalhão da peça -->
        <span
          class="flex size-full items-center justify-center overflow-hidden rounded-full border-[3px] bg-surface shadow-md transition-shadow"
          :class="[
            RING[token.character.class.archetype],
            selected === token.id && 'ring-3 ring-accent-bg ring-offset-1 ring-offset-surface',
            'group-focus-visible:ring-3 group-focus-visible:ring-accent',
          ]"
        >
          <img v-if="token.character.photoUrl" :src="token.character.photoUrl" alt="" class="size-full object-cover" draggable="false" />
          <span v-else class="font-display font-bold" :class="LETTER[token.character.class.archetype]" :style="{ fontSize: `${cellSize * 0.4}px` }">
            {{ token.character.name.charAt(0) }}
          </span>
        </span>
        <!-- Nome: aparece ao passar o mouse, focar ou selecionar -->
        <span
          class="pointer-events-none absolute top-full left-1/2 z-10 mt-0.5 -translate-x-1/2 whitespace-nowrap rounded border border-line bg-surface px-1.5 text-xs font-semibold text-fg shadow"
          :class="selected === token.id || drag?.id === token.id ? 'block' : 'hidden group-hover:block group-focus-visible:block'"
        >
          {{ token.character.name }}
        </span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import { arrowStep, cellAt, isOccupied, type Cell } from '@/domain/board'
import type { Archetype } from '@/domain/labels'
import type { BoardToken } from '@/types/table.types'

/**
 * Grade de combate com as peças. Mover:
 *  - arrastar a peça (mouse ou dedo);
 *  - tocar na peça e depois na casa de destino;
 *  - com a peça focada, usar as setas do teclado.
 * O componente só AVISA o movimento (`move`); quem chama salva e atualiza `tokens`.
 */
const props = defineProps<{
  cols: number
  rows: number
  tokens: BoardToken[]
  cellSize: number
  scrollerClass?: string
}>()

const emit = defineEmits<{ move: [id: number, cell: Cell]; blocked: [] }>()
const selected = defineModel<number | null>('selected', { default: null })

const RING: Record<Archetype, string> = { ASHEN: 'border-ashen', SHARD: 'border-shard', LUMEN: 'border-lumen' }
const LETTER: Record<Archetype, string> = { ASHEN: 'text-ashen', SHARD: 'text-shard', LUMEN: 'text-lumen' }
/** Abaixo disso, o gesto é um toque (selecionar), não um arraste. */
const DRAG_THRESHOLD = 6

const grid = useTemplateRef<HTMLDivElement>('grid')

interface DragState {
  id: number
  startX: number
  startY: number
  left: number
  top: number
  originLeft: number
  originTop: number
  moved: boolean
}
const drag = ref<DragState | null>(null)
const gridPress = ref<{ x: number; y: number } | null>(null)

const dropCell = computed<Cell | null>(() => {
  const d = drag.value
  if (!d) return null
  const half = props.cellSize / 2
  return cellAt(d.left + half, d.top + half, props.cellSize, props.cols, props.rows)
})
const dropBlocked = computed(() => !!dropCell.value && isOccupied(dropCell.value, props.tokens, drag.value?.id))

function cellBox(cell: Cell) {
  return { left: `${cell.x * props.cellSize}px`, top: `${cell.y * props.cellSize}px`, width: `${props.cellSize}px`, height: `${props.cellSize}px` }
}

function tokenBox(token: BoardToken) {
  const d = drag.value
  const dragging = d?.id === token.id && d.moved
  return {
    left: `${dragging ? d.left : token.x * props.cellSize}px`,
    top: `${dragging ? d.top : token.y * props.cellSize}px`,
    width: `${props.cellSize}px`,
    height: `${props.cellSize}px`,
    // Folga em px (porcentagem seria relativa à largura da grade inteira)
    padding: `${Math.max(2, Math.round(props.cellSize * 0.08))}px`,
  }
}

function tokenLabel(token: BoardToken) {
  const where = `coluna ${token.x + 1}, linha ${token.y + 1}`
  return token.canMove ? `${token.character.name}, ${where}. Arraste ou use as setas para mover.` : `${token.character.name}, ${where}`
}

/** Tenta mover; avisa `blocked` se a casa estiver ocupada. */
function tryMove(id: number, cell: Cell) {
  const token = props.tokens.find((t) => t.id === id)
  if (!token || (token.x === cell.x && token.y === cell.y)) return
  if (isOccupied(cell, props.tokens, id)) {
    emit('blocked')
    return
  }
  emit('move', id, cell)
}

// ── Peça: arrastar ou tocar ─────────────────────────────────

function onTokenDown(event: PointerEvent, token: BoardToken) {
  if (event.button !== 0) return
  if (!token.canMove) return // só seleciona no pointerup
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  const left = token.x * props.cellSize
  const top = token.y * props.cellSize
  drag.value = { id: token.id, startX: event.clientX, startY: event.clientY, left, top, originLeft: left, originTop: top, moved: false }
}

function onTokenMove(event: PointerEvent) {
  const d = drag.value
  if (!d) return
  const dx = event.clientX - d.startX
  const dy = event.clientY - d.startY
  if (!d.moved && Math.abs(dx) + Math.abs(dy) < DRAG_THRESHOLD) return
  d.moved = true
  d.left = d.originLeft + dx
  d.top = d.originTop + dy
}

function onTokenUp(event: PointerEvent, token: BoardToken) {
  const d = drag.value
  drag.value = null
  if (d?.moved) {
    const half = props.cellSize / 2
    tryMove(token.id, cellAt(d.left + half, d.top + half, props.cellSize, props.cols, props.rows))
    return
  }
  // Toque: seleciona/deseleciona (ou, com outra peça selecionada, troca a seleção)
  selected.value = selected.value === token.id ? null : token.id
}

// ── Casa vazia: com uma peça selecionada, toque leva a peça até lá ──

function onGridDown(event: PointerEvent) {
  gridPress.value = { x: event.clientX, y: event.clientY }
}

function onGridUp(event: PointerEvent) {
  const press = gridPress.value
  gridPress.value = null
  if (!press || !grid.value) return
  // Arrastou o fundo (rolagem no celular): não é um toque
  if (Math.abs(event.clientX - press.x) + Math.abs(event.clientY - press.y) >= DRAG_THRESHOLD) return

  const token = props.tokens.find((t) => t.id === selected.value)
  if (!token?.canMove) {
    selected.value = null
    return
  }
  const rect = grid.value.getBoundingClientRect()
  tryMove(token.id, cellAt(event.clientX - rect.left, event.clientY - rect.top, props.cellSize, props.cols, props.rows))
}

// ── Teclado ─────────────────────────────────────────────────

function onKey(event: KeyboardEvent, token: BoardToken) {
  if (event.key === 'Escape') {
    selected.value = null
    return
  }
  const step = arrowStep(event.key)
  if (!step || !token.canMove) return
  event.preventDefault()
  const cell = { x: token.x + step.x, y: token.y + step.y }
  if (cell.x < 0 || cell.y < 0 || cell.x >= props.cols || cell.y >= props.rows) return
  selected.value = token.id
  tryMove(token.id, cell)
}
</script>
