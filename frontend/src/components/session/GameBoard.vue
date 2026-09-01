<template>
  <div 
    ref="containerRef" 
    class="relative w-full h-full min-h-[400px] overflow-hidden bg-slate-950 select-none touch-none cursor-grab active:cursor-grabbing"
    @pointerdown="handlePointerDown"
    @pointermove="handlePointerMove"
    @pointerup="handlePointerUp"
    @wheel.prevent="handleWheel"
  >
    <canvas ref="canvasRef" class="block w-full h-full" />

    <!-- Overlay de Ações para Token Selecionado -->
    <div
      v-if="selectedToken"
      class="absolute top-4 left-1/2 -translate-x-1/2 z-20 bg-slate-800/90 backdrop-blur border border-slate-700 px-4 py-2 rounded-full shadow-2xl flex items-center gap-3 text-white text-sm"
    >
      <span class="font-semibold text-amber-400">{{ selectedToken.characterName }}</span>
      <button
        @click="emit('openSheet')"
        class="bg-amber-600 hover:bg-amber-500 text-white text-xs px-3 py-1.5 rounded-lg transition-colors font-medium shadow"
      >
        📋 Exibir Ficha
      </button>
      <button @click="emit('clearSelection')" class="text-slate-400 hover:text-white text-xs">✕</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue'
import type { SessionCharacterToken } from '@/types/session.types'

const CELL_SIZE = 50

const props = withDefaults(
  defineProps<{
    rows?: number
    cols?: number
    tokens: SessionCharacterToken[]
    selectedToken?: SessionCharacterToken | null
    bgImage?: string
    canMoveToken: (token: SessionCharacterToken) => boolean
  }>(),
  {
    rows: 20,
    cols: 30
  }
)

const emit = defineEmits<{
  (e: 'tokenSelect', token: SessionCharacterToken | null): void
  (e: 'tokenMove', tokenId: number, x: number, y: number): void
  (e: 'openSheet'): void
  (e: 'clearSelection'): void
}>()

const containerRef = ref<HTMLDivElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)

// Estado da Câmera (Pan & Zoom)
const scale = ref(1)
const panX = ref(0)
const panY = ref(0)

// Interações
let isDraggingMap = false
let isDraggingToken = false
let draggedTokenId: number | null = null
let startPointerX = 0
let startPointerY = 0

// Imagem de Fundo em Cache
const loadedBgImage = ref<HTMLImageElement | null>(null)

watch(() => props.bgImage, (newUrl) => {
  if (!newUrl) {
    loadedBgImage.value = null
    draw()
    return
  }
  const img = new Image()
  img.crossOrigin = 'anonymous'
  img.src = newUrl
  img.onload = () => {
    loadedBgImage.value = img
    draw()
  }
})

function draw() {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const boardWidth = props.cols * CELL_SIZE
  const boardHeight = props.rows * CELL_SIZE

  // Limpar Tela
  ctx.clearRect(0, 0, canvas.width, canvas.height)

  ctx.save()
  // Aplica Transformações Globais (Pan & Zoom)
  ctx.translate(panX.value, panY.value)
  ctx.scale(scale.value, scale.value)

  // 1. Desenhar Fundo da Mesa
  if (loadedBgImage.value) {
    ctx.drawImage(loadedBgImage.value, 0, 0, boardWidth, boardHeight)
  } else {
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(0, 0, boardWidth, boardHeight)
  }

  // 2. Desenhar Grade (Grid)
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.15)'
  ctx.lineWidth = 1

  for (let x = 0; x <= boardWidth; x += CELL_SIZE) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, boardHeight)
    ctx.stroke()
  }
  for (let y = 0; y <= boardHeight; y += CELL_SIZE) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(boardWidth, y)
    ctx.stroke()
  }

  // 3. Desenhar Tokens
  props.tokens.forEach((token) => {
    if (token.positionX === null || token.positionY === null) return

    const tokenX = token.positionX * CELL_SIZE + CELL_SIZE / 2
    const tokenY = token.positionY * CELL_SIZE + CELL_SIZE / 2
    const radius = CELL_SIZE / 2 - 4

    ctx.save()
    ctx.beginPath()
    ctx.arc(tokenX, tokenY, radius, 0, Math.PI * 2)

    // Borda de Destaque
    if (props.selectedToken?.id === token.id) {
      ctx.strokeStyle = '#f59e0b'
      ctx.lineWidth = 4
    } else {
      ctx.strokeStyle = '#cbd5e1'
      ctx.lineWidth = 2
    }

    ctx.fillStyle = '#d97706'
    ctx.fill()
    ctx.stroke()

    // Texto com Inicial do Personagem
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 12px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(token.characterName.substring(0, 3).toUpperCase(), tokenX, tokenY)

    ctx.restore()
  })

  ctx.restore()
}

// Converter Coordenadas da Tela para Células do Grid
function screenToGrid(screenX: number, screenY: number) {
  if (!canvasRef.value) return { x: 0, y: 0 }
  const rect = canvasRef.value.getBoundingClientRect()
  const canvasX = (screenX - rect.left - panX.value) / scale.value
  const canvasY = (screenY - rect.top - panY.value) / scale.value

  return {
    x: Math.floor(canvasX / CELL_SIZE),
    y: Math.floor(canvasY / CELL_SIZE)
  }
}

function handlePointerDown(e: PointerEvent) {
  startPointerX = e.clientX
  startPointerY = e.clientY

  const gridPos = screenToGrid(e.clientX, e.clientY)
  const clickedToken = props.tokens.find(
    (t) => t.positionX === gridPos.x && t.positionY === gridPos.y
  )

  if (clickedToken && props.canMoveToken(clickedToken)) {
    isDraggingToken = true
    draggedTokenId = clickedToken.id
    emit('tokenSelect', clickedToken)
  } else {
    isDraggingMap = true
    if (!clickedToken) {
      emit('tokenSelect', null)
    }
  }
}

function handlePointerMove(e: PointerEvent) {
  if (isDraggingMap) {
    panX.value += e.clientX - startPointerX
    panY.value += e.clientY - startPointerY
    startPointerX = e.clientX
    startPointerY = e.clientY
    draw()
  }
}

function handlePointerUp(e: PointerEvent) {
  if (isDraggingToken && draggedTokenId !== null) {
    const gridPos = screenToGrid(e.clientX, e.clientY)
    if (gridPos.x >= 0 && gridPos.x < props.cols && gridPos.y >= 0 && gridPos.y < props.rows) {
      emit('tokenMove', draggedTokenId, gridPos.x, gridPos.y)
    }
  }

  isDraggingMap = false
  isDraggingToken = false
  draggedTokenId = null
}

function handleWheel(e: WheelEvent) {
  const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9
  const newScale = Math.min(Math.max(scale.value * zoomFactor, 0.4), 3)

  panX.value -= (e.clientX - panX.value) * (newScale / scale.value - 1)
  panY.value -= (e.clientY - panY.value) * (newScale / scale.value - 1)
  scale.value = newScale

  draw()
}

function resizeCanvas() {
  if (containerRef.value && canvasRef.value) {
    canvasRef.value.width = containerRef.value.clientWidth
    canvasRef.value.height = containerRef.value.clientHeight
    draw()
  }
}

onMounted(() => {
  resizeCanvas()
  window.addEventListener('resize', resizeCanvas)
})

onUnmounted(() => {
  window.removeEventListener('resize', resizeCanvas)
})

watch(() => props.tokens, draw, { deep: true })
watch(() => props.selectedToken, draw)
</script>