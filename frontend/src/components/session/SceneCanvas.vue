<template>
  <div ref="containerRef" class="relative w-full h-full overflow-hidden bg-slate-900 touch-none">
    <v-stage
      ref="stageRef"
      :config="stageConfig"
      :draggable="canPanStage"
      @wheel="handleWheel"
      @dragmove="onStageTransform"
      @touchstart="handleTouchStart"
      @touchmove="handleTouchMove"
      @touchend="handleTouchEnd"
      @click="handleStageClick"
      @tap="handleStageClick"
      :class="{ 'cursor-crosshair': placingToken }"
    >
      <v-layer ref="layerRef">
        <!-- Fundo -->
        <v-image v-if="bgImageNode" ref="bgImageRef" :config="bgImageConfig" @dragend="onBackgroundDragEnd" />

        <!-- Grid Infinito -->
        <v-line
          v-for="line in visibleLines.vertical"
          :key="`v-${line}`"
          :config="{ points: [line, gridBounds.top, line, gridBounds.bottom], stroke: 'rgba(148,163,184,0.2)', strokeWidth: 1, dash: [3, 4] }"
        />
        <v-line
          v-for="line in visibleLines.horizontal"
          :key="`h-${line}`"
          :config="{ points: [gridBounds.left, line, gridBounds.right, line], stroke: 'rgba(148,163,184,0.2)', strokeWidth: 1, dash: [3, 4] }"
        />

        <!-- Tokens -->
        <v-group
          v-for="token in positionedTokens"
          :key="token.id"
          :config="{
            x: token.positionX! * CELL_SIZE + CELL_SIZE / 2,
            y: token.positionY! * CELL_SIZE + CELL_SIZE / 2,
            draggable: canDrag(token),
            onMousedown: () => { if (!canDrag(token)) emit('moveDenied') },
            onTouchstart: () => { if (!canDrag(token)) emit('moveDenied') },
            onClick: () => onTokenClick(token),
            onTap: () => onTokenClick(token),
            onDragstart: onTokenDragStart,
            onDragend: (e: any) => onTokenDragEnd(e, token)
          }"
        >
          <v-circle
            :config="{
              radius: TOKEN_RADIUS,
              fill: '#d97706',
              stroke: selectedToken?.id === token.id ? '#fbbf24' : '#f59e0b',
              strokeWidth: 2
            }"
          />
          <v-text
            :config="{
              text: token.characterName.slice(0, 3).toUpperCase(),
              fontSize: 9,
              fontStyle: 'bold',
              fill: '#fff',
              width: TOKEN_RADIUS * 2,
              height: TOKEN_RADIUS * 2,
              offsetX: TOKEN_RADIUS,
              offsetY: TOKEN_RADIUS,
              align: 'center',
              verticalAlign: 'middle'
            }"
          />

          <v-text
            :config="{
              text: token.characterName,
              fontSize: 10,
              fill: playerColor(token.ownerId),
              y: TOKEN_RADIUS + 4,
              width: 80,
              offsetX: 40,
              align: 'center'
            }"
          />
        </v-group>

        <!-- Ajuste de Fundo -->
        <v-transformer v-if="editingBackground" ref="transformerRef" :config="{ rotateEnabled: false }" />
      </v-layer>
    </v-stage>

    <!-- Botão Ficha -->
    <button
      v-if="selectedToken"
      :style="sheetButtonStyle"
      @click="$emit('showSheet', selectedToken)"
      class="absolute px-2 py-1 rounded-md bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-medium shadow-lg whitespace-nowrap -translate-x-1/2 pointer-events-auto"
    >
      Exibir ficha
    </button>

    <button
      v-if="selectedToken"
      :style="removeButtonStyle"
      @click="emit('tokenRemoved', selectedToken.id); selectedToken = null"
      class="absolute px-2 py-1 rounded-md bg-slate-800 hover:bg-red-900/60 border border-slate-600 hover:border-red-700
            text-slate-300 hover:text-red-300 text-[11px] font-medium shadow-lg whitespace-nowrap
            -translate-x-1/2 pointer-events-auto transition-colors"
    >
      Tirar do tabuleiro
    </button>

    <!-- Botão Ajustar Fundo -->
    <button
      v-if="canEditBackground"
      @click="toggleEditBackground"
      class="absolute bottom-4 right-4 px-3 py-2 rounded-lg bg-slate-800/90 backdrop-blur border border-slate-600 text-slate-100 text-xs shadow-lg pointer-events-auto"
    >
      {{ editingBackground ? 'Salvar posição do fundo' : 'Ajustar fundo' }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue'
import type { SessionCharacterToken } from '@/types/session.types'
import { playerColor } from '@/utils/playerColors'

const CELL_SIZE = 48
const TOKEN_RADIUS = 18

export interface SceneCanvasProps {
  tokens: SessionCharacterToken[]
  backgroundUrl?: string | null
  backgroundTransform?: { x: number; y: number; scale: number } | null
  canDrag: (token: SessionCharacterToken) => boolean
  canEditBackground?: boolean
  placingToken?: SessionCharacterToken | null
  rows?: number
  cols?: number
}

const props = withDefaults(defineProps<SceneCanvasProps>(), {
  backgroundUrl: null,
  backgroundTransform: null,
  canEditBackground: false,
  placingToken: null,
  rows: 8,
  cols: 12
})

const emit = defineEmits<{
  showSheet: [token: SessionCharacterToken]
  tokenMoved: [sessionCharacterId: number, x: number, y: number]
  tokenRemoved: [sessionCharacterId: number]
  backgroundTransformed: [transform: { x: number; y: number; scale: number }]
  moveDenied: []
}>()

const containerRef = ref<HTMLDivElement>()
const stageRef = ref<any>()
const bgImageRef = ref<any>()
const transformerRef = ref<any>()
const bgImageNode = ref<HTMLImageElement | null>(null)
const selectedToken = ref<SessionCharacterToken | null>(null)
const spacePressed = ref(false)
const isTouchDevice = ref(false)
const editingBackground = ref(false)


const stagePosVersion = ref(0)

const stageConfig = ref({ width: 0, height: 0 })
let resizeObserver: ResizeObserver | null = null

let lastCenter: { x: number; y: number } | null = null
let lastDist = 0

const positionedTokens = computed(() =>
  props.tokens.filter(t => t.positionX !== null && t.positionY !== null)
)

const canPanStage = computed(() => !editingBackground.value && (spacePressed.value || isTouchDevice.value))

const bgImageConfig = computed(() => ({
  image: bgImageNode.value,
  x: props.backgroundTransform?.x ?? 0,
  y: props.backgroundTransform?.y ?? 0,
  scaleX: props.backgroundTransform?.scale ?? 1,
  scaleY: props.backgroundTransform?.scale ?? 1,
  draggable: editingBackground.value
}))

const gridBounds = computed(() => {

  stagePosVersion.value
  const stage = stageRef.value?.getStage()
  if (!stage) return { left: 0, right: 0, top: 0, bottom: 0 }

  const scale = stage.scaleX() || 1
  return {
    left: -stage.x() / scale,
    top: -stage.y() / scale,
    right: (stageConfig.value.width - stage.x()) / scale,
    bottom: (stageConfig.value.height - stage.y()) / scale
  }
})

const visibleLines = computed(() => {
  const b = gridBounds.value
  const vertical: number[] = []
  const horizontal: number[] = []

  // Margem de segurança (+ 2 células) para evitar cortes visuais nas bordas
  const startX = Math.floor(b.left / CELL_SIZE) * CELL_SIZE - CELL_SIZE * 2
  const endX = b.right + CELL_SIZE * 2
  for (let x = startX; x <= endX; x += CELL_SIZE) vertical.push(x)

  const startY = Math.floor(b.top / CELL_SIZE) * CELL_SIZE - CELL_SIZE * 2
  const endY = b.bottom + CELL_SIZE * 2
  for (let y = startY; y <= endY; y += CELL_SIZE) horizontal.push(y)

  return { vertical, horizontal }
})

function onStageTransform() {
  stagePosVersion.value++
}

function setupSize() {
  if (!containerRef.value) return
  const rect = containerRef.value.getBoundingClientRect()
  stageConfig.value = { width: rect.width, height: rect.height }
  stagePosVersion.value++
}

function handleWheel(e: any) {
  e.evt.preventDefault()
  const stage = stageRef.value.getStage()
  const oldScale = stage.scaleX()
  const pointer = stage.getPointerPosition()

  const mousePointTo = {
    x: (pointer.x - stage.x()) / oldScale,
    y: (pointer.y - stage.y()) / oldScale
  }

  const direction = e.evt.deltaY > 0 ? -1 : 1
  const scaleBy = 1.08
  const newScale = direction > 0 ? oldScale * scaleBy : oldScale / scaleBy
  const clampedScale = Math.max(0.2, Math.min(4, newScale))

  stage.scale({ x: clampedScale, y: clampedScale })
  stage.position({
    x: pointer.x - mousePointTo.x * clampedScale,
    y: pointer.y - mousePointTo.y * clampedScale
  })
  onStageTransform()
}

// ── Suporte a Pinch Zoom (Mobile 2 dedos) ──
function getDistance(p1: Touch, p2: Touch) {
  return Math.sqrt(Math.pow(p2.clientX - p1.clientX, 2) + Math.pow(p2.clientY - p1.clientY, 2))
}

function getCenter(p1: Touch, p2: Touch) {
  return {
    x: (p1.clientX + p2.clientX) / 2,
    y: (p1.clientY + p2.clientY) / 2
  }
}

function handleTouchStart(e: any) {
  const evt = e.evt as TouchEvent
  if (!evt || !evt.touches) return

  if (evt.touches.length === 2) {
    const stage = stageRef.value?.getStage()
    stage?.stopDrag()
    lastDist = getDistance(evt.touches[0], evt.touches[1])
    lastCenter = getCenter(evt.touches[0], evt.touches[1])
  }
}

function handleTouchMove(e: any) {
  const evt = e.evt as TouchEvent
  if (!evt || !evt.touches) return

  if (evt.touches.length === 2 && lastDist > 0 && lastCenter) {
    evt.preventDefault()
    const stage = stageRef.value?.getStage()
    if (!stage) return

    const dist = getDistance(evt.touches[0], evt.touches[1])
    const newCenter = getCenter(evt.touches[0], evt.touches[1])

    const pointTo = {
      x: (lastCenter.x - stage.x()) / stage.scaleX(),
      y: (lastCenter.y - stage.y()) / stage.scaleX()
    }

    const scale = stage.scaleX() * (dist / lastDist)
    const clampedScale = Math.max(0.2, Math.min(4, scale))

    stage.scale({ x: clampedScale, y: clampedScale })

    const dx = newCenter.x - lastCenter.x
    const dy = newCenter.y - lastCenter.y

    const newPos = {
      x: newCenter.x - pointTo.x * clampedScale + dx,
      y: newCenter.y - pointTo.y * clampedScale + dy
    }

    stage.position(newPos)
    lastDist = dist
    lastCenter = newCenter
    onStageTransform()
  }
}

function handleTouchEnd() {
  lastDist = 0
  lastCenter = null
}

function handleStageClick(event: any) {
  if (event.target !== event.target.getStage()) return

  if (props.placingToken) {
    const stage = event.target.getStage()
    const pointer = stage.getPointerPosition()
    const scale = stage.scaleX()

    const boardX = (pointer.x - stage.x()) / scale
    const boardY = (pointer.y - stage.y()) / scale

    const cellX = Math.round((boardX - CELL_SIZE / 2) / CELL_SIZE)
    const cellY = Math.round((boardY - CELL_SIZE / 2) / CELL_SIZE)

    emit('tokenMoved', props.placingToken.id, cellX, cellY)
    return
  }

  selectedToken.value = null
}

function onTokenDragStart(e: any) {
  e.cancelBubble = true
}

function onTokenDragEnd(e: any, token: SessionCharacterToken) {
  const { x, y } = e.target.position()
  const cellX = Math.round((x - CELL_SIZE / 2) / CELL_SIZE)
  const cellY = Math.round((y - CELL_SIZE / 2) / CELL_SIZE)
  emit('tokenMoved', token.id, cellX, cellY)
}

function onTokenClick(token: SessionCharacterToken) {
  selectedToken.value = selectedToken.value?.id === token.id ? null : token
}

async function toggleEditBackground() {
  if (editingBackground.value) {
    const node = bgImageRef.value?.getNode()
    if (node) {
      emit('backgroundTransformed', {
        x: node.x(),
        y: node.y(),
        scale: node.scaleX()
      })
    }
    editingBackground.value = false
  } else {
    editingBackground.value = true
    await nextTick()
    const node = bgImageRef.value?.getNode()
    const transformer = transformerRef.value?.getNode()
    if (node && transformer) {
      transformer.nodes([node])
    }
  }
}

function onBackgroundDragEnd() {}

const sheetButtonStyle = computed(() => {
  stagePosVersion.value
  if (!selectedToken.value || selectedToken.value.positionX === null) return { display: 'none' }
  const stage = stageRef.value?.getStage()
  if (!stage) return { display: 'none' }

  const scale = stage.scaleX()
  const worldX = selectedToken.value.positionX * CELL_SIZE + CELL_SIZE / 2
  const worldY = selectedToken.value.positionY! * CELL_SIZE
  return {
    left: `${worldX * scale + stage.x()}px`,
    top: `${worldY * scale + stage.y() - 20}px`
  }
})

watch(() => props.backgroundUrl, (url) => {
  if (!url) { bgImageNode.value = null; return }
  const img = new Image()
  img.crossOrigin = 'anonymous'
  img.src = url
  img.onload = () => { bgImageNode.value = img }
}, { immediate: true })

function handleKeyDown(e: KeyboardEvent) {
  if (e.code === 'Space') { e.preventDefault(); spacePressed.value = true }
}
function handleKeyUp(e: KeyboardEvent) {
  if (e.code === 'Space') spacePressed.value = false
}

const removeButtonStyle = computed(() => {
  stagePosVersion.value
  if (!selectedToken.value || selectedToken.value.positionX === null) return { display: 'none' }
  const stage = stageRef.value?.getStage()
  if (!stage) return { display: 'none' }

  const scale = stage.scaleX()
  const worldX = selectedToken.value.positionX * CELL_SIZE + CELL_SIZE / 2
  const worldY = selectedToken.value.positionY! * CELL_SIZE
  return {
    left: `${worldX * scale + stage.x()}px`,
    top: `${worldY * scale + stage.y() - 46}px`   // um pouco acima do "Exibir ficha"
  }
})

onMounted(() => {
  isTouchDevice.value = 'ontouchstart' in window || navigator.maxTouchPoints > 0
  setupSize()

  resizeObserver = new ResizeObserver(() => setupSize())
  resizeObserver.observe(containerRef.value!)

  window.addEventListener('keydown', handleKeyDown)
  window.addEventListener('keyup', handleKeyUp)
})

onUnmounted(() => {
  resizeObserver?.disconnect()
  window.removeEventListener('keydown', handleKeyDown)
  window.removeEventListener('keyup', handleKeyUp)
})
</script>