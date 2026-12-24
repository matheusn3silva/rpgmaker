<template>
  <!--
    Tabuleiro infinito. Quatro camadas:
     - mapa de fundo: uma <img> num plano com o mesmo transform das peças (o navegador só reposiciona);
     - <canvas>: a grade e os desenhos (redesenhados só quando algo muda);
     - peças: botões num plano que só recebe UM transform (andar/zoom não re-renderiza as peças);
     - névoa de guerra: outro <canvas> por cima de tudo (o Mestre a vê translúcida).
  -->
  <div
    ref="root"
    class="relative size-full touch-none overflow-hidden bg-page outline-none select-none"
    :class="cursorClass"
    @pointerdown="onDown"
    @pointermove="onMove"
    @pointerup="onUp"
    @pointercancel="onCancel"
    @pointerleave="onLeave"
    @wheel.prevent="onWheel"
    @contextmenu.prevent
  >
    <div v-if="background" class="pointer-events-none absolute top-0 left-0 origin-top-left" :style="layerStyle" aria-hidden="true">
      <!-- max-w-none: sem ele, o "max-width: 100%" do Tailwind encolhe a imagem (o plano não tem largura) -->
      <img
        :src="background.url"
        alt=""
        draggable="false"
        class="absolute h-auto max-w-none"
        :class="tool === 'map' && 'outline-[6px] outline-offset-0 outline-accent-bg/80 outline-dashed'"
        :style="mapStyle"
        @load="onMapLoad"
        @error="mapAspect = 0"
      />
    </div>

    <canvas ref="canvas" class="pointer-events-none absolute inset-0 size-full" aria-hidden="true" />

    <div class="absolute top-0 left-0 origin-top-left" :style="layerStyle">
      <!-- Casas de destino enquanto arrasta (a área inteira, nas peças grandes; uma por peça do grupo) -->
      <div
        v-for="area in dropAreas"
        :key="area.id"
        class="pointer-events-none absolute rounded-sm border-[3px]"
        :class="dropBlocked ? 'border-danger bg-danger/15' : 'border-accent-bg bg-accent-bg/25'"
        :style="cellStyle(area, area.size)"
        data-testid="drop-cell"
      />

      <!-- Prévia da visão (o Mestre escolhendo o raio na barra da Visão), por baixo das peças -->
      <div
        v-if="visionCircle"
        class="pointer-events-none absolute rounded-full border-[3px] border-dashed border-accent bg-accent/10 transition-[left,top,width,height] duration-200 ease-out"
        :style="visionCircle"
        aria-hidden="true"
        data-testid="vision-preview"
      />

      <button
        v-for="token in shownTokens"
        :key="token.id"
        type="button"
        :data-token-id="token.id"
        class="group absolute flex items-center justify-center outline-none"
        :class="[
          aimTargets ? 'cursor-crosshair' : tool === 'move' ? (canControl(token) ? 'cursor-grab' : 'cursor-pointer') : 'pointer-events-none',
          // Andar desliza; mudar o tamanho cresce/encolhe com um leve pulo (não ao arrastar a alça)
          isDragging(token.id) ? 'z-30 cursor-grabbing' : resizeDraft?.id === token.id ? '' : TOKEN_TRANSITION,
          isPicked(token.id) && 'z-20',
        ]"
        :style="tokenStyle(token)"
        :aria-label="tokenLabel(token)"
        :aria-pressed="isPicked(token.id)"
        @keydown="onTokenKey($event, token)"
      >
        <span
          class="flex size-full items-center justify-center overflow-hidden rounded-full border-[5px] bg-surface shadow-md"
          :class="[
            ringClass(token),
            token.dead && 'opacity-75 grayscale',
            isPicked(token.id) && 'ring-[5px] ring-accent-bg ring-offset-2 ring-offset-surface',
            'group-focus-visible:ring-[5px] group-focus-visible:ring-accent',
          ]"
        >
          <img v-if="token.character?.photoUrl" :src="token.character.photoUrl" alt="" class="size-full object-cover" draggable="false" />
          <span
            v-else-if="token.character"
            class="font-display font-bold"
            :class="token.character.class?.archetype ? LETTER[token.character.class.archetype] : 'text-fg-muted'"
            :style="{ fontSize: `${26 * token.size}px` }"
          >
            {{ token.name.charAt(0) }}
          </span>
          <img v-else-if="token.creature?.imageUrl" :src="token.creature.imageUrl" alt="" class="size-full object-cover" draggable="false" />
          <AppIcon v-else name="skull" :size="28 * token.size" class="text-danger" />
        </span>

        <!-- Batalha: anel em volta de quem está na vez -->
        <span
          v-if="currentTokenId === token.id"
          class="pointer-events-none absolute -inset-1.5 animate-pulse rounded-full border-4 border-dashed border-accent"
          data-testid="token-turn"
        />

        <!-- Modo de mirar (habilidade com alvos): a peça escolhida como alvo ganha a mira -->
        <span
          v-if="aimTargets?.includes(token.id)"
          class="pointer-events-none absolute -inset-2 flex items-start justify-end rounded-full border-4 border-danger"
          data-testid="token-target"
        >
          <span class="-mt-2 -mr-2 flex rounded-full bg-danger-bg p-1 text-on-danger shadow-md">
            <AppIcon name="target" :size="16" />
          </span>
        </span>

        <!-- Morta: caveira por cima do retrato -->
        <span v-if="token.dead" class="pointer-events-none absolute inset-0 flex items-center justify-center" data-testid="token-dead">
          <span class="flex items-center justify-center rounded-full border-2 border-danger bg-surface p-1.5 shadow-md">
            <AppIcon name="skull" :size="24 * token.size" class="text-danger" />
          </span>
        </span>

        <!-- Barra de Vida (criaturas: só o Mestre vê) -->
        <span
          v-if="showHp(token) && !token.dead"
          class="pointer-events-none absolute right-1.5 bottom-0 left-1.5 flex h-[7px] overflow-hidden rounded-full border border-black/40 bg-black/45"
        >
          <span class="block h-full shrink-0" :class="HP_BAR[hpTone(token.hp, token.maxHp)]" :style="{ width: `${hpBar(token).hp}%` }" />
          <span v-if="token.shield" class="block h-full shrink-0 bg-shield" :style="{ width: `${hpBar(token).shield}%` }" />
        </span>

        <!-- Efeitos: uma bolinha por efeito (verde = bom, vermelha = ruim), até 3 e o resto em número -->
        <span v-if="token.effects.length" class="pointer-events-none absolute -top-1 -right-1 flex items-center gap-0.5" data-testid="token-effects">
          <!-- Os mesmos ícones da aba Combate, pequenos e sólidos, para aparecer sobre o mapa -->
          <EffectBadge v-for="effect in token.effects.slice(0, 3)" :key="effect.id" :effect="effect" size="xs" />
          <span v-if="token.effects.length > 3" class="rounded-full bg-surface px-1 text-[11px] leading-5 font-bold text-fg shadow-md ring-2 ring-surface">
            +{{ token.effects.length - 3 }}
          </span>
        </span>

        <!-- Dano e cura: o número sobe da peça e some (só para quem vê a Vida dela) -->
        <span
          v-for="f in floatsOf(token.id)"
          :key="f.id"
          class="hp-float pointer-events-none absolute bottom-[70%] left-1/2 z-40 -translate-x-1/2 font-bold whitespace-nowrap tabular-nums opacity-0 motion-safe:animate-hp-float motion-reduce:animate-hp-fade"
          :class="f.kind === 'damage' ? 'text-danger' : 'text-success'"
          :style="{ fontSize: `${20 + 4 * token.size}px` }"
          aria-hidden="true"
          data-testid="hp-float"
        >
          {{ f.label }}
        </span>

        <!-- Nome: ao passar o mouse, focar ou selecionar -->
        <span
          class="pointer-events-none absolute top-full left-1/2 z-10 mt-1 -translate-x-1/2 rounded border border-line bg-surface px-2 py-0.5 text-[15px] font-semibold whitespace-nowrap text-fg shadow"
          :class="isPicked(token.id) || drag?.id === token.id ? 'block' : 'hidden group-hover:block group-focus-visible:block'"
        >
          {{ token.name }}<template v-if="token.dead"> (morto)</template>
        </span>
      </button>

      <!-- Redimensionar (como no Owlbear): a peça selecionada ganha uma alça no canto; arrastar muda o tamanho -->
      <template v-if="resizable">
        <div
          v-if="resizeDraft"
          class="pointer-events-none absolute rounded-sm border-[3px] border-dashed"
          :class="resizeBlocked ? 'border-danger bg-danger/15' : 'border-accent-bg bg-accent-bg/15'"
          :style="cellStyle(resizable, resizeDraft.size)"
          data-testid="resize-preview"
        />
        <span
          class="absolute z-40 cursor-nwse-resize rounded-sm border-2 border-surface bg-accent-bg shadow-md"
          :style="handleStyle"
          data-resize-handle
          data-testid="resize-handle"
          title="Arraste para mudar o tamanho"
          aria-hidden="true"
        />
      </template>
    </div>

    <canvas
      v-show="fogVisible"
      ref="fogCanvas"
      class="pointer-events-none absolute inset-0 size-full"
      :class="seeThrough ? 'opacity-55' : ''"
      aria-hidden="true"
      data-testid="fog"
    />

    <!-- Retângulo de seleção (Ctrl/Shift + arrastar no vazio, como no Windows) -->
    <div
      v-if="marqueeStyle"
      class="pointer-events-none absolute rounded-sm border-2 border-dashed border-accent bg-accent/10"
      :style="marqueeStyle"
      data-testid="marquee"
    />

    <!-- Régua (a sua e a de quem mais estiver medindo) e a distância ao arrastar uma peça -->
    <svg v-if="rulerLines.length" class="pointer-events-none absolute inset-0 size-full" aria-hidden="true">
      <g v-for="r in rulerLines" :key="r.key">
        <line :x1="r.a.x" :y1="r.a.y" :x2="r.b.x" :y2="r.b.y" class="stroke-surface" stroke-width="7" stroke-linecap="round" opacity="0.85" />
        <line :x1="r.a.x" :y1="r.a.y" :x2="r.b.x" :y2="r.b.y" :class="r.mine ? 'stroke-accent' : 'stroke-fg-muted'" stroke-width="3" stroke-linecap="round" stroke-dasharray="10 6" />
        <circle :cx="r.a.x" :cy="r.a.y" r="6" class="stroke-surface" :class="r.mine ? 'fill-accent' : 'fill-fg-muted'" stroke-width="2" />
        <circle :cx="r.b.x" :cy="r.b.y" r="6" class="stroke-surface" :class="r.mine ? 'fill-accent' : 'fill-fg-muted'" stroke-width="2" />
      </g>
    </svg>
    <span
      v-for="label in rulerLabels"
      :key="label.key"
      class="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-md border border-line bg-surface px-2 py-0.5 text-sm font-semibold whitespace-nowrap text-fg tabular-nums shadow"
      :style="{ left: `${label.x}px`, top: `${label.y - 10}px` }"
      :role="label.mine ? 'status' : undefined"
      :data-testid="label.mine ? 'ruler-label' : 'ruler-label-other'"
    >
      {{ label.text }}
    </span>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, useTemplateRef, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import {
  arrowStep,
  cellAt,
  hpTone,
  hpVisible,
  isOccupied,
  keepOnScreen,
  panBy,
  sizeFromCorner,
  resourcePercent,
  screenToWorld,
  visibleCells,
  worldToScreen,
  zoomAt,
  type Camera,
  type Cell,
  resizeHandlePx,
  type Point,
} from '@/domain/board'
import { circleRadius, drawingAt, flatten, simplifyPath, toPoints } from '@/domain/drawing'
import { hpWithShield } from '@/domain/token-effects'
import { HP_FLOAT_MS, hpChange, hpChangeLabel, type HpChange, type HpSnapshot } from '@/domain/hp-floats'
import EffectBadge from './EffectBadge.vue'
import { addBrushPoint, fogRectFromDrag, isBrush, visionRadius } from '@/domain/fog'
import { cellCenter, formatDistance, rulerCells, sameRuler } from '@/domain/ruler'
import { isTypingTarget } from '@/domain/drawing-history'
import { groupMoveBlocked, groupMoves, isDoubleTap, tokensInRect, toggleInSelection, type TokenMove, type TokenTap } from '@/domain/selection'
import type { Archetype } from '@/domain/labels'
import { useThemeStore } from '@/stores/theme.store'
import type { BoardBackground, BoardDrawing, BoardFog, BoardToken, DrawingInput, DrawingShape, FogShape, Wall } from '@/types/table.types'
import { type Segment, wallAt, wallFromDrag } from '@/domain/vision'

/** `map` e `fog`: só o Mestre; arrastar move o mapa de fundo / revela ou cobre a névoa. `ruler`: medir. */
export type BoardTool = 'move' | 'draw' | 'erase' | 'map' | 'fog' | 'walls' | 'ruler'

/**
 * Como usar:
 *  - arrastar o fundo (ou segurar Espaço, ou o botão do meio) anda pela mesa;
 *  - roda do mouse / pinça com dois dedos: zoom;
 *  - peça: arrastar, ou tocar nela e depois na casa; setas do teclado com ela focada;
 *  - peça selecionada (sua): a alça do canto muda o tamanho (1 a 5 casas);
 *  - ferramenta "desenhar": traço livre, linha, retângulo ou círculo; "borracha": toque/arraste sobre o desenho;
 *  - ferramenta "mapa" (Mestre): arrastar em qualquer lugar move o mapa de fundo;
 *  - ferramenta "névoa" (Mestre): arrastar marca um retângulo para revelar (ou cobrir de novo);
 *  - ferramenta "régua": arrastar mede de casa a casa (todos veem enquanto você mede).
 * O componente só AVISA (`move`, `resize`, `draw`, `erase`, `move-map`, `fog`); quem chama salva e atualiza as listas.
 */
const props = defineProps<{
  tokens: BoardToken[]
  drawings: BoardDrawing[]
  tool: BoardTool
  drawShape: DrawingShape
  drawColor: string
  drawWidth: number
  isMaster: boolean
  canControl: (token: BoardToken) => boolean
  canErase: (drawing: BoardDrawing) => boolean
  background: BoardBackground | null
  showGrid: boolean
  fog: BoardFog
  /** Ferramenta névoa: revelar (true) ou cobrir de novo (false). */
  fogReveal: boolean
  /** Ferramenta névoa: raio do pincel em casas (`null`/ausente = arrastar um retângulo). */
  fogBrush?: number | null
  /** Paredes que bloqueiam a visão (o Mestre as vê nas ferramentas Paredes e Névoa). */
  walls?: Wall[]
  /**
   * (Jogador, névoa ligada) O que as suas peças enxergam agora: polígonos em casas.
   * Com o Mestre, vem só em "Ver como jogador": ele passa a ver a névoa como os jogadores.
   */
  visionAreas?: Point[][]
  /** (Jogador, névoa ligada) O que você já viu: faixas `[y, x0, x1, …]`, em penumbra. */
  explored?: number[]
  /** Peças fora da vista (na névoa ou na penumbra): não aparecem. */
  hiddenTokenIds?: number[]
  /** Réguas de quem mais está medindo nesta cena. */
  rulers?: { id: string; name: string; from: Point; to: Point }[]
  /** Batalha: peça que está na vez (ganha um anel em volta). */
  currentTokenId?: number | null
  /** Modo "Selecionar várias" (celular): tocar põe/tira da seleção e arrastar no vazio faz o retângulo. */
  multiSelect?: boolean
  /** (Mestre) Raio da visão que ele está escolhendo na barra da Visão: um círculo tracejado no mapa. */
  visionPreview?: { tokenId: number; vision: number | null } | null
  /**
   * Modo de mirar (habilidade com alvos): as peças escolhidas como alvo. Enquanto não for
   * `null`, tocar numa peça avisa (`aim`) em vez de escolher ou arrastar.
   */
  aimTargets?: number[] | null
}>()

const emit = defineEmits<{
  move: [id: number, cell: Cell]
  /** Várias peças selecionadas soltas juntas (mesmo deslocamento). */
  'move-group': [moves: TokenMove[]]
  /** Novo lado (em casas) da peça, pela alça do canto. */
  resize: [id: number, size: number]
  draw: [input: DrawingInput]
  erase: [id: number]
  blocked: []
  'move-map': [pos: Point]
  fog: [shape: FogShape]
  /** (Mestre) Parede nova, arrastada de uma ponta a outra. */
  'add-wall': [wall: Segment]
  /** (Mestre) Tocou numa parede com a ferramenta Paredes: tirar. */
  'remove-wall': [id: string]
  /** A sua régua mudou de casa (`null` = soltou): quem chama manda para os outros. */
  ruler: [line: { from: Point; to: Point } | null]
  /** Dois toques numa peça (ou Enter nela já escolhida): abrir a Ficha dela. */
  open: [id: number]
  /** Modo de mirar: tocou numa peça (escolher ou tirar dos alvos). */
  aim: [id: number]
}>()

const camera = defineModel<Camera>('camera', { required: true })
const selected = defineModel<number | null>('selected', { default: null })
/** Seleção de várias peças (vazia = só `selected`, ou nada). `selected` é a principal (a Ficha e a Visão são dela). */
const selection = defineModel<number[]>('selection', { default: () => [] })

/** Peças escolhidas agora (a seleção múltipla ou a única selecionada). */
const picked = computed<number[]>(() => (selection.value.length ? selection.value : selected.value !== null ? [selected.value] : []))
const isPicked = (id: number) => picked.value.includes(id)

/** Escolhe estas peças: uma só vira a seleção simples; várias, a múltipla (a principal é a primeira). */
function pick(ids: number[]) {
  if (ids.length <= 1) {
    selection.value = []
    selected.value = ids[0] ?? null
    return
  }
  selection.value = ids
  if (selected.value === null || !ids.includes(selected.value)) selected.value = ids[0]!
}

/** Tamanho-base da casa no plano das peças (o zoom é um `scale` sobre ele). */
const UNIT = 64
/** Peça andando (200 ms) e mudando de tamanho (350 ms, passando um pouco do tamanho e voltando). */
const TOKEN_TRANSITION =
  '[transition:left_200ms_ease-out,top_200ms_ease-out,width_350ms_cubic-bezier(0.34,1.56,0.64,1),height_350ms_cubic-bezier(0.34,1.56,0.64,1)]'
/** Abaixo disso (px), o gesto é um toque, não um arraste. */
const TAP_SLOP = 6
/** Distância (px) até uma parede para um toque acertá-la. */
const WALL_TOUCH = 12

const RING: Record<Archetype, string> = { ASHEN: 'border-ashen', SHARD: 'border-shard', LUMEN: 'border-lumen' }
const LETTER: Record<Archetype, string> = { ASHEN: 'text-ashen', SHARD: 'text-shard', LUMEN: 'text-lumen' }
const HP_BAR = { ok: 'bg-success', hurt: 'bg-ember', critical: 'bg-danger' } as const

const root = useTemplateRef<HTMLDivElement>('root')
const canvas = useTemplateRef<HTMLCanvasElement>('canvas')
const fogCanvas = useTemplateRef<HTMLCanvasElement>('fogCanvas')
const themeStore = useThemeStore()

const size = ref({ width: 0, height: 0 })
const spaceHeld = ref(false)
/** Arrastando o fundo agora (para o cursor de "mãozinha fechada"). */
const panning = ref(false)
const hoverDrawingId = ref<number | null>(null)
/** Altura ÷ largura da imagem do mapa (0 = ainda não carregou). */
const mapAspect = ref(0)
/** Posição do mapa enquanto o Mestre arrasta (antes de salvar). */
const mapDraft = ref<Point | null>(null)

defineExpose({ size, mapAspect })

// ── Estado dos gestos ───────────────────────────────────────

interface TokenDrag {
  id: number
  /** Casa onde a peça estava (o grupo anda o mesmo tanto que ela). */
  origin: Cell
  /** Seleção múltipla: as peças que andam juntas (inclui `id`). */
  group?: number[]
  /** Onde o dedo pegou a peça, em casas, a partir do canto dela. */
  grab: Point
  /** Canto superior esquerdo da peça (em casas) enquanto arrasta. */
  pos: Point
  startX: number
  startY: number
  moved: boolean
}
type Gesture =
  | { kind: 'pan'; lastX: number; lastY: number; startX: number; startY: number; moved: boolean; tap: boolean }
  | { kind: 'token'; id: number; additive: boolean }
  | { kind: 'marquee'; start: Point; startX: number; startY: number; moved: boolean }
  | { kind: 'draw'; points: Point[] }
  | { kind: 'erase'; erased: Set<number> }
  | { kind: 'pinch'; startDist: number; startMid: Point; startCamera: Camera }
  | { kind: 'map'; grab: Point; origin: Point; startX: number; startY: number; moved: boolean }
  | { kind: 'fog'; start: Point }
  | { kind: 'wall'; start: Point; startX: number; startY: number; moved: boolean }
  | { kind: 'resize'; id: number }
  | { kind: 'ruler'; from: Point }

const drag = ref<TokenDrag | null>(null)
const draft = shallowRef<{ shape: DrawingShape; points: Point[] } | null>(null)
/** Retângulo (já em casas inteiras) ou pincelada da névoa enquanto o Mestre arrasta. */
const fogDraft = shallowRef<FogShape | null>(null)
/** Pincel da névoa: onde o mouse está (mostra o tamanho antes de pintar). */
const brushHover = shallowRef<Point | null>(null)
/** Parede sendo arrastada (pontas já encaixadas). */
const wallDraft = shallowRef<Segment | null>(null)
/** Parede sob o mouse (ferramenta Paredes: tocar tira). */
const hoverWallId = ref<string | null>(null)
/** Peças que aparecem: as fora da vista do jogador ficam escondidas. */
const shownTokens = computed(() => {
  const hidden = props.hiddenTokenIds
  return hidden?.length ? props.tokens.filter((t) => !hidden.includes(t.id)) : props.tokens
})
/** Mestre vendo através da névoa (meio transparente). Em "Ver como jogador", vê como eles. */
const seeThrough = computed(() => props.isMaster && !props.visionAreas)
/** A névoa aparece se estiver ligada, ou enquanto o Mestre usa a ferramenta (para ver o que faz). */
const fogVisible = computed(() => props.fog.enabled || props.tool === 'fog' || props.tool === 'walls')
/** A sua régua enquanto mede (centro da casa de saída → centro da casa atual). */
const rulerDraft = shallowRef<{ from: Point; to: Point } | null>(null)
/** Tamanho que a peça vai ter enquanto a alça do canto é arrastada. */
const resizeDraft = ref<{ id: number; size: number } | null>(null)
let gesture: Gesture | null = null
const pointers = new Map<number, Point>()

const layerStyle = computed(() => {
  const { x, y, scale } = camera.value
  return { transform: `translate(${-x * scale}px, ${-y * scale}px) scale(${scale / UNIT})` }
})

const mapStyle = computed(() => {
  const bg = props.background!
  const pos = mapDraft.value ?? bg
  return { left: `${pos.x * UNIT}px`, top: `${pos.y * UNIT}px`, width: `${bg.width * UNIT}px` }
})

function onMapLoad(event: Event) {
  const img = event.target as HTMLImageElement
  mapAspect.value = img.naturalWidth ? img.naturalHeight / img.naturalWidth : 0
}

const cursorClass = computed(() => {
  if (panning.value) return 'cursor-grabbing'
  if (spaceHeld.value) return 'cursor-grab'
  if (props.tool === 'map') return props.background ? 'cursor-move' : 'cursor-default'
  if (props.tool === 'fog' || props.tool === 'ruler') return 'cursor-crosshair'
  if (props.tool === 'walls') return hoverWallId.value ? 'cursor-pointer' : 'cursor-crosshair'
  if (props.tool === 'draw') return 'cursor-crosshair'
  if (props.tool === 'erase') return hoverDrawingId.value ? 'cursor-pointer' : 'cursor-cell'
  return 'cursor-default'
})

const dropCell = computed<Cell | null>(() => {
  const d = drag.value
  return d ? cellAt({ x: d.pos.x + 0.5, y: d.pos.y + 0.5 }) : null
})
/** Retângulo de seleção (de onde começou até o mouse), em casas. */
const marquee = shallowRef<{ from: Point; to: Point } | null>(null)
const marqueeStyle = computed(() => {
  const m = marquee.value
  if (!m) return null
  const a = worldToScreen(camera.value, m.from.x, m.from.y)
  const b = worldToScreen(camera.value, m.to.x, m.to.y)
  return { left: `${Math.min(a.x, b.x)}px`, top: `${Math.min(a.y, b.y)}px`, width: `${Math.abs(b.x - a.x)}px`, height: `${Math.abs(b.y - a.y)}px` }
})

/** Quanto o arraste andou, em casas inteiras (o grupo todo anda isso). */
const dragDelta = computed<Cell | null>(() => {
  const d = drag.value
  if (!d?.moved || !dropCell.value) return null
  return { x: dropCell.value.x - d.origin.x, y: dropCell.value.y - d.origin.y }
})
/** Casas novas das peças do grupo (arraste de várias). */
const groupDrop = computed<TokenMove[] | null>(() => {
  const d = drag.value
  const delta = dragDelta.value
  return d?.group && delta ? groupMoves(props.tokens, d.group, delta) : null
})
/** Onde cada peça vai cair (uma área por peça). */
const dropAreas = computed(() => {
  if (groupDrop.value) return groupDrop.value.map((m) => ({ ...m, size: props.tokens.find((t) => t.id === m.id)?.size ?? 1 }))
  return drag.value?.moved && dropCell.value ? [{ id: drag.value.id, ...dropCell.value, size: dragSize.value }] : []
})
const isDragging = (id: number) => !!drag.value?.moved && (drag.value.id === id || !!drag.value.group?.includes(id))

/** Lado (em casas) da peça sendo arrastada. */
const dragSize = computed(() => props.tokens.find((t) => t.id === drag.value?.id)?.size ?? 1)
const dropBlocked = computed(() => {
  if (groupDrop.value) return groupMoveBlocked(groupDrop.value, props.tokens)
  return !!dropCell.value && isOccupied({ ...dropCell.value, size: dragSize.value }, props.tokens, drag.value?.id)
})

function cellStyle(cell: Cell, size = 1) {
  return { left: `${cell.x * UNIT}px`, top: `${cell.y * UNIT}px`, width: `${size * UNIT}px`, height: `${size * UNIT}px` }
}

/** A peça selecionada que pode mudar de tamanho agora (sua, ferramenta Mover, sem arrastar). */
const resizable = computed(() => {
  if (props.tool !== 'move' || drag.value?.moved) return null
  const token = props.tokens.find((t) => t.id === selected.value)
  return token && props.canControl(token) ? token : null
})
const resizeBlocked = computed(() => {
  const token = resizable.value
  const draft = resizeDraft.value
  return !!token && !!draft && isOccupied({ x: token.x, y: token.y, size: draft.size }, props.tokens, token.id)
})

/** Alça no canto inferior direito, sempre com uns 18 px na tela (o plano das peças tem zoom). */
const handleStyle = computed(() => {
  const token = resizable.value!
  const size = resizeDraft.value?.id === token.id ? resizeDraft.value.size : token.size
  const side = (resizeHandlePx(size * camera.value.scale) * UNIT) / camera.value.scale
  return {
    left: `${(token.x + size) * UNIT - side * 0.75}px`,
    top: `${(token.y + size) * UNIT - side * 0.75}px`,
    width: `${side}px`,
    height: `${side}px`,
  }
})

function tokenStyle(token: BoardToken) {
  const d = drag.value
  // Peça arrastada segue o dedo; as outras do grupo andam o mesmo tanto
  const pos =
    d?.moved && d.id === token.id
      ? d.pos
      : d?.moved && d.group?.includes(token.id)
        ? { x: token.x + d.pos.x - d.origin.x, y: token.y + d.pos.y - d.origin.y }
        : token
  const side = (resizeDraft.value?.id === token.id ? resizeDraft.value.size : token.size) * UNIT
  return { left: `${pos.x * UNIT}px`, top: `${pos.y * UNIT}px`, width: `${side}px`, height: `${side}px`, padding: '5px' }
}

/** Círculo da prévia da visão: o mesmo raio que a névoa usa (`visionRadius`), em volta do centro da peça. */
const visionCircle = computed(() => {
  const preview = props.visionPreview
  const token = preview && props.tokens.find((t) => t.id === preview.tokenId)
  if (!preview || !token) return null
  const r = visionRadius({ size: token.size, vision: preview.vision }) * UNIT
  const cx = (token.x + token.size / 2) * UNIT
  const cy = (token.y + token.size / 2) * UNIT
  return { left: `${cx - r}px`, top: `${cy - r}px`, width: `${2 * r}px`, height: `${2 * r}px` }
})

function ringClass(token: BoardToken) {
  if (!token.character) return 'border-danger'
  // Sem arquétipo (sistema que não usa essa parte): aro neutro
  return token.character.class?.archetype ? RING[token.character.class.archetype] : 'border-line-strong'
}

function showHp(token: BoardToken) {
  return hpVisible(token, props.canControl(token))
}

// ── Dano e cura na peça (pedido do autor em 2026-12-24: "deixe mais dinâmica"; regras em domain/hp-floats.ts) ──

interface HpFloat {
  id: number
  tokenId: number
  kind: HpChange['kind']
  label: string
}
/** Os números subindo agora. */
const floats = ref<HpFloat[]>([])
let floatSeq = 0
const floatTimers = new Set<ReturnType<typeof setTimeout>>()
/** O que cada peça tinha (só as que quem olha vê a Vida). */
const lastHp = new Map<number, HpSnapshot>()

const floatsOf = (tokenId: number) => floats.value.filter((f) => f.tokenId === tokenId)

watch(
  () => props.tokens.map((t) => ({ id: t.id, now: showHp(t) ? { hp: t.hp, shield: t.shield, maxHp: t.maxHp } : null })),
  (list) => {
    const seen = new Set<number>()
    for (const { id, now } of list) {
      seen.add(id)
      const change = hpChange(lastHp.get(id) ?? null, now)
      if (now) lastHp.set(id, now)
      else lastHp.delete(id)
      if (!change) continue
      const float = { id: ++floatSeq, tokenId: id, kind: change.kind, label: hpChangeLabel(change) }
      floats.value = [...floats.value, float]
      const timer = setTimeout(() => {
        floatTimers.delete(timer)
        floats.value = floats.value.filter((f) => f.id !== float.id)
      }, HP_FLOAT_MS)
      floatTimers.add(timer)
    }
    for (const id of lastHp.keys()) if (!seen.has(id)) lastHp.delete(id)
  },
  { immediate: true },
)

/** Larguras (%) da Vida e do escudo na barra da peça. */
function hpBar(token: BoardToken) {
  return token.shield ? hpWithShield(token.hp, token.shield, token.maxHp) : { hp: resourcePercent(token.hp, token.maxHp), shield: 0 }
}

function tokenLabel(token: BoardToken) {
  const where = `coluna ${token.x}, linha ${token.y}`
  const shield = token.shield ? ` e ${token.shield} de escudo` : ''
  const effects = token.effects.length ? `, efeitos: ${token.effects.map((e) => e.name).join(', ')}` : ''
  const life = (showHp(token) ? `, Vida ${token.hp} de ${token.maxHp}${shield}` : '') + effects
  const hint = props.canControl(token) ? '. Arraste ou use as setas para mover.' : ''
  const size = token.size > 1 ? `, ${token.size} por ${token.size} casas` : ''
  const dead = token.dead ? ', morto' : ''
  return `${token.name}${token.character ? '' : token.npc ? ' (NPC)' : ' (criatura)'}${dead}, ${where}${size}${life}${hint}`
}

// ── Coordenadas ─────────────────────────────────────────────

function localPoint(event: PointerEvent | WheelEvent): Point {
  const rect = root.value!.getBoundingClientRect()
  return { x: event.clientX - rect.left, y: event.clientY - rect.top }
}

function worldPoint(event: PointerEvent): Point {
  const p = localPoint(event)
  return screenToWorld(camera.value, p.x, p.y)
}

// ── Gestos ──────────────────────────────────────────────────

function startPinch() {
  const [a, b] = [...pointers.values()]
  if (!a || !b) return
  drag.value = null
  draft.value = null
  gesture = {
    kind: 'pinch',
    startDist: Math.hypot(a.x - b.x, a.y - b.y) || 1,
    startMid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
    startCamera: { ...camera.value },
  }
}

function onDown(event: PointerEvent) {
  if (event.pointerType === 'mouse' && event.button !== 0 && event.button !== 1) return
  root.value?.setPointerCapture(event.pointerId)
  pointers.set(event.pointerId, localPoint(event))
  if (pointers.size === 2) return startPinch()
  if (pointers.size > 2) return

  const p = localPoint(event)
  const panGesture: Gesture = { kind: 'pan', lastX: p.x, lastY: p.y, startX: p.x, startY: p.y, moved: false, tap: true }

  // Espaço ou botão do meio: sempre anda pela mesa
  if (spaceHeld.value || event.button === 1) {
    gesture = { ...panGesture, tap: false }
    return
  }

  // Modo de mirar: tocar numa peça a escolhe (ou tira) como alvo; arrastar no vazio anda pela mesa
  if (props.aimTargets) {
    const el = (event.target as HTMLElement).closest<HTMLElement>('[data-token-id]')
    gesture = el ? { kind: 'token', id: Number(el.dataset.tokenId), additive: false } : panGesture
    return
  }

  if (props.tool === 'draw') {
    const w = worldPoint(event)
    gesture = { kind: 'draw', points: [w] }
    draft.value = { shape: props.drawShape, points: [w, w] }
    return
  }

  if (props.tool === 'erase') {
    gesture = { kind: 'erase', erased: new Set() }
    eraseAt(event)
    return
  }

  if (props.tool === 'map') {
    const bg = props.background
    // Sem mapa, o gesto só anda pela mesa
    gesture = bg ? { kind: 'map', grab: worldPoint(event), origin: { x: bg.x, y: bg.y }, startX: p.x, startY: p.y, moved: false } : { ...panGesture, tap: false }
    return
  }

  if (props.tool === 'ruler') {
    const from = cellCenter(worldPoint(event))
    gesture = { kind: 'ruler', from }
    setRuler({ from, to: from })
    return
  }

  if (props.tool === 'walls') {
    gesture = { kind: 'wall', start: worldPoint(event), startX: p.x, startY: p.y, moved: false }
    return
  }

  if (props.tool === 'fog') {
    const w = worldPoint(event)
    gesture = { kind: 'fog', start: w }
    const r = props.fogBrush
    fogDraft.value = r ? { shape: 'brush', points: addBrushPoint([], w, r), r, reveal: props.fogReveal } : fogRectFromDrag(w, w, props.fogReveal)
    return
  }

  // Alça do canto da peça selecionada: muda o tamanho
  const target = event.target as HTMLElement
  if (resizable.value && target.closest('[data-resize-handle]')) {
    gesture = { kind: 'resize', id: resizable.value.id }
    resizeDraft.value = { id: resizable.value.id, size: resizable.value.size }
    return
  }

  // Ctrl/Shift (ou o modo "Selecionar várias"): seleção de várias peças, como no Windows
  const additive = event.ctrlKey || event.metaKey || event.shiftKey || !!props.multiSelect
  const tokenEl = target.closest<HTMLElement>('[data-token-id]')
  const token = tokenEl ? props.tokens.find((t) => t.id === Number(tokenEl.dataset.tokenId)) : undefined
  if (token) {
    gesture = { kind: 'token', id: token.id, additive }
    if (props.canControl(token)) {
      const w = worldPoint(event)
      // Arrastar uma peça da seleção leva as outras (só as que você controla)
      const group = isPicked(token.id) && picked.value.length > 1 ? controllableIds(picked.value) : undefined
      drag.value = {
        id: token.id,
        origin: { x: token.x, y: token.y },
        group: group && group.length > 1 ? group : undefined,
        grab: { x: w.x - token.x, y: w.y - token.y },
        pos: { x: token.x, y: token.y },
        startX: p.x,
        startY: p.y,
        moved: false,
      }
    }
    return
  }
  if (additive && props.tool === 'move') {
    gesture = { kind: 'marquee', start: worldPoint(event), startX: p.x, startY: p.y, moved: false }
    return
  }
  gesture = panGesture
}

function onMove(event: PointerEvent) {
  if (pointers.has(event.pointerId)) pointers.set(event.pointerId, localPoint(event))

  if (!gesture) {
    brushHover.value = props.tool === 'fog' && props.fogBrush && event.pointerType === 'mouse' ? worldPoint(event) : null
    if (props.tool === 'walls' && event.pointerType === 'mouse') {
      hoverWallId.value = wallAt(props.walls ?? [], worldPoint(event), WALL_TOUCH / camera.value.scale)?.id ?? null
    }
    if (props.tool === 'erase' && event.pointerType === 'mouse') {
      const hit = drawingAt(props.drawings.filter(props.canErase), worldPoint(event), 6 / camera.value.scale)
      hoverDrawingId.value = hit?.id ?? null
    }
    return
  }

  if (gesture.kind === 'pinch') {
    const [a, b] = [...pointers.values()]
    if (!a || !b) return
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
    const factor = Math.hypot(a.x - b.x, a.y - b.y) / gesture.startDist
    const zoomed = zoomAt(gesture.startCamera, factor, gesture.startMid.x, gesture.startMid.y)
    camera.value = panBy(zoomed, mid.x - gesture.startMid.x, mid.y - gesture.startMid.y)
    return
  }

  const p = localPoint(event)
  if (gesture.kind === 'pan') {
    if (!gesture.moved && Math.abs(p.x - gesture.startX) + Math.abs(p.y - gesture.startY) < TAP_SLOP) return
    gesture.moved = true
    panning.value = true
    camera.value = panBy(camera.value, p.x - gesture.lastX, p.y - gesture.lastY)
    gesture.lastX = p.x
    gesture.lastY = p.y
  } else if (gesture.kind === 'marquee') {
    if (!gesture.moved && Math.abs(p.x - gesture.startX) + Math.abs(p.y - gesture.startY) < TAP_SLOP) return
    gesture.moved = true
    marquee.value = { from: gesture.start, to: worldPoint(event) }
  } else if (gesture.kind === 'token' && drag.value) {
    const d = drag.value
    if (!d.moved && Math.abs(p.x - d.startX) + Math.abs(p.y - d.startY) < TAP_SLOP) return
    d.moved = true
    const w = worldPoint(event)
    d.pos = { x: w.x - d.grab.x, y: w.y - d.grab.y }
  } else if (gesture.kind === 'draw') {
    const w = worldPoint(event)
    if (props.drawShape === 'free') {
      gesture.points.push(w)
      draft.value = { shape: 'free', points: [...gesture.points] }
    } else {
      draft.value = { shape: props.drawShape, points: [gesture.points[0]!, w] }
    }
  } else if (gesture.kind === 'ruler') {
    setRuler({ from: gesture.from, to: cellCenter(worldPoint(event)) })
  } else if (gesture.kind === 'resize') {
    const token = props.tokens.find((t) => t.id === (gesture as { id: number }).id)
    if (token) resizeDraft.value = { id: token.id, size: sizeFromCorner(token, worldPoint(event)) }
  } else if (gesture.kind === 'erase') {
    eraseAt(event)
  } else if (gesture.kind === 'fog') {
    const current = fogDraft.value
    if (current && isBrush(current)) {
      const points = addBrushPoint(current.points, worldPoint(event), current.r)
      if (points !== current.points) fogDraft.value = { ...current, points }
      if (event.pointerType === 'mouse') brushHover.value = worldPoint(event)
    } else {
      fogDraft.value = fogRectFromDrag(gesture.start, worldPoint(event), props.fogReveal)
    }
  } else if (gesture.kind === 'wall') {
    if (!gesture.moved && Math.abs(p.x - gesture.startX) + Math.abs(p.y - gesture.startY) < TAP_SLOP) return
    gesture.moved = true
    wallDraft.value = wallFromDrag(gesture.start, worldPoint(event))
  } else if (gesture.kind === 'map') {
    if (!gesture.moved && Math.abs(p.x - gesture.startX) + Math.abs(p.y - gesture.startY) < TAP_SLOP) return
    gesture.moved = true
    const w = worldPoint(event)
    mapDraft.value = { x: gesture.origin.x + w.x - gesture.grab.x, y: gesture.origin.y + w.y - gesture.grab.y }
  }
}

function onUp(event: PointerEvent) {
  pointers.delete(event.pointerId)
  const g = gesture
  if (g?.kind === 'pinch') {
    // Tirou um dos dedos: termina o zoom sem virar arraste
    if (pointers.size === 0) gesture = null
    return
  }
  gesture = null
  panning.value = false
  if (!g) return

  if (g.kind === 'token') {
    const d = drag.value
    drag.value = null
    if (props.aimTargets) emit('aim', g.id)
    else if (d?.moved) {
      const cell = cellAt({ x: d.pos.x + 0.5, y: d.pos.y + 0.5 })
      if (d.group) tryMoveGroup(d.group, { x: cell.x - d.origin.x, y: cell.y - d.origin.y })
      else tryMove(d.id, cell)
    } else if (g.additive) {
      pick(toggleInSelection(picked.value, g.id))
    } else {
      tapToken(g.id)
    }
  } else if (g.kind === 'marquee') {
    const area = marquee.value
    marquee.value = null
    // Seleciona as suas peças (as que pode mover) que aparecem dentro do retângulo
    if (g.moved && area) pick(tokensInRect(shownTokens.value.filter(props.canControl), area.from, area.to))
  } else if (g.kind === 'ruler') {
    setRuler(null)
  } else if (g.kind === 'resize') {
    finishResize(g.id)
  } else if (g.kind === 'pan' && !g.moved && g.tap) {
    tapEmptyCell(event)
  } else if (g.kind === 'draw') {
    finishDrawing()
  } else if (g.kind === 'fog') {
    const shape = fogDraft.value
    fogDraft.value = null
    if (shape) emit('fog', shape)
  } else if (g.kind === 'wall') {
    const wall = wallDraft.value
    wallDraft.value = null
    if (g.moved) {
      if (wall) emit('add-wall', wall)
    } else {
      // Toque numa parede: tira
      const hit = wallAt(props.walls ?? [], g.start, WALL_TOUCH / camera.value.scale)
      if (hit) emit('remove-wall', hit.id)
    }
  } else if (g.kind === 'map') {
    const pos = mapDraft.value
    // Quem escuta já aplica a posição nova (otimista), então o rascunho pode sair sem "pulo"
    if (g.moved && pos) emit('move-map', pos)
    mapDraft.value = null
  }
}

function onLeave() {
  hoverDrawingId.value = null
  brushHover.value = null
  hoverWallId.value = null
}

function onCancel(event: PointerEvent) {
  pointers.delete(event.pointerId)
  gesture = null
  panning.value = false
  drag.value = null
  draft.value = null
  mapDraft.value = null
  fogDraft.value = null
  wallDraft.value = null
  resizeDraft.value = null
  marquee.value = null
  setRuler(null)
}

/** Atualiza a sua régua e avisa só quando ela muda de casa (poucas mensagens pelo WebSocket). */
function setRuler(next: { from: Point; to: Point } | null) {
  if (sameRuler(rulerDraft.value, next)) return
  rulerDraft.value = next
  emit('ruler', next)
}

/** Linhas da régua na tela: a sua (destacada) e as dos outros. */
const rulerLines = computed(() => {
  const cam = camera.value
  const toScreen = (p: Point) => worldToScreen(cam, p.x, p.y)
  const lines = (props.rulers ?? []).map((r) => ({ key: r.id, mine: false, name: r.name, from: r.from, to: r.to }))
  if (rulerDraft.value) lines.push({ key: 'mine', mine: true, name: '', ...rulerDraft.value })
  return lines.map((r) => ({ ...r, a: toScreen(r.from), b: toScreen(r.to) }))
})

/** Rótulos: distância de cada régua e, ao arrastar uma peça, quantas casas ela anda. */
const rulerLabels = computed(() => {
  const labels = rulerLines.value.map((r) => ({
    key: r.key,
    mine: r.mine,
    x: r.b.x,
    y: r.b.y,
    text: `${r.mine ? '' : `${r.name}: `}${formatDistance(rulerCells(r.from, r.to))}`,
  }))
  const d = drag.value
  const cell = dropCell.value
  const token = d && props.tokens.find((t) => t.id === d.id)
  if (d?.moved && cell && token) {
    const top = worldToScreen(camera.value, cell.x + dragSize.value / 2, cell.y)
    labels.push({ key: 'drag', mine: true, x: top.x, y: top.y, text: formatDistance(rulerCells(token, cell)) })
  }
  return labels
})

/** Soltou a alça: avisa o tamanho novo, se mudou e se a área estiver livre. */
function finishResize(id: number) {
  const draft = resizeDraft.value
  const blocked = resizeBlocked.value
  resizeDraft.value = null
  const token = props.tokens.find((t) => t.id === id)
  if (!draft || !token || draft.size === token.size) return
  if (blocked) {
    emit('blocked')
    return
  }
  emit('resize', id, draft.size)
}

/** Toque numa casa vazia: com uma peça sua selecionada, ela vai até lá; senão, tira a seleção. */
function tapEmptyCell(event: PointerEvent) {
  // Várias selecionadas: tocar no vazio solta a seleção (não manda todas para a mesma casa)
  if (selection.value.length > 1) {
    pick([])
    return
  }
  const token = props.tokens.find((t) => t.id === selected.value)
  if (!token || !props.canControl(token)) {
    selected.value = null
    return
  }
  tryMove(token.id, cellAt(worldPoint(event)))
}

/** Só as peças que você controla (o Mestre, todas). */
function controllableIds(ids: readonly number[]): number[] {
  return props.tokens.filter((t) => ids.includes(t.id) && props.canControl(t)).map((t) => t.id)
}

/** Solta o grupo: todas andam `delta`, ou nenhuma (se alguma bater). */
function tryMoveGroup(ids: number[], delta: Cell) {
  if (!delta.x && !delta.y) return
  const moves = groupMoves(props.tokens, ids, delta)
  if (groupMoveBlocked(moves, props.tokens)) {
    emit('blocked')
    return
  }
  emit('move-group', moves)
}

function tryMove(id: number, cell: Cell) {
  const token = props.tokens.find((t) => t.id === id)
  if (!token || (token.x === cell.x && token.y === cell.y)) return
  if (isOccupied({ ...cell, size: token.size }, props.tokens, id)) {
    emit('blocked')
    return
  }
  emit('move', id, cell)
}

function finishDrawing() {
  const d = draft.value
  draft.value = null
  if (!d) return
  const minStep = 2 / camera.value.scale
  if (d.shape === 'free') {
    const points = simplifyPath(d.points, minStep)
    if (points.length < 2) return
    emit('draw', { shape: 'free', color: props.drawColor, width: props.drawWidth, points: flatten(points) })
    return
  }
  const [a, b] = d.points
  if (!a || !b || Math.hypot(b.x - a.x, b.y - a.y) < 0.15) return // clique sem arrastar
  emit('draw', { shape: d.shape, color: props.drawColor, width: props.drawWidth, points: flatten([a, b]) })
}

function eraseAt(event: PointerEvent) {
  if (gesture?.kind !== 'erase') return
  const hit = drawingAt(
    props.drawings.filter((d) => props.canErase(d) && !(gesture as { erased: Set<number> }).erased.has(d.id)),
    worldPoint(event),
    8 / camera.value.scale,
  )
  if (!hit) return
  gesture.erased.add(hit.id)
  emit('erase', hit.id)
}

function onWheel(event: WheelEvent) {
  const p = localPoint(event)
  // Pinça no touchpad chega como roda + Ctrl, com passos menores
  const intensity = event.ctrlKey ? 0.01 : 0.0015
  camera.value = zoomAt(camera.value, Math.exp(-event.deltaY * intensity), p.x, p.y)
}

/** Último toque numa peça (para o toque duplo). */
let lastTap: TokenTap | null = null

/**
 * Um toque escolhe a peça (outro toque, depois, solta); dois toques seguidos na mesma peça
 * abrem a Ficha dela (pedido do autor em 2026-12-14, no lugar do cartão solto da peça).
 */
function tapToken(id: number) {
  const now = { id, at: performance.now() }
  if (isDoubleTap(lastTap, now)) {
    lastTap = null
    pick([id])
    emit('open', id)
    return
  }
  lastTap = now
  pick(selected.value === id && picked.value.length === 1 ? [] : [id])
}

function onTokenKey(event: KeyboardEvent, token: BoardToken) {
  // Modo de mirar: Enter escolhe ou tira a peça dos alvos (o Esc fica com quem mira)
  if (props.aimTargets) {
    if (event.key === 'Enter') emit('aim', token.id)
    return
  }
  if (event.key === 'Escape') {
    pick([])
    return
  }
  // Enter escolhe a peça; na peça já escolhida, abre a Ficha
  if (event.key === 'Enter') {
    if (isPicked(token.id) && picked.value.length === 1) emit('open', token.id)
    else pick([token.id])
    return
  }
  const step = arrowStep(event.key)
  if (!step || !props.canControl(token)) return
  event.preventDefault()
  // Peça de uma seleção de várias: as setas levam o grupo todo
  const group = isPicked(token.id) && picked.value.length > 1 ? controllableIds(picked.value) : []
  if (group.length > 1) {
    tryMoveGroup(group, step)
    return
  }
  pick([token.id])
  tryMove(token.id, { x: token.x + step.x, y: token.y + step.y })
}

// ── Espaço = mãozinha para andar pela mesa ──────────────────

function onKeyDown(event: KeyboardEvent) {
  if (event.code !== 'Space' || isTypingTarget(event.target)) return
  // Botões fora do tabuleiro (painéis, barra) continuam funcionando com Espaço
  const active = document.activeElement
  if (active && active !== document.body && !root.value?.contains(active)) return
  event.preventDefault() // não rola a página nem "clica" na peça focada
  spaceHeld.value = true
}

function onKeyUp(event: KeyboardEvent) {
  if (event.code === 'Space') spaceHeld.value = false
}

function onBlur() {
  spaceHeld.value = false
}

// ── Canvas: grade + desenhos ────────────────────────────────

let frame = 0
function scheduleRender() {
  if (frame) return
  frame = requestAnimationFrame(() => {
    frame = 0
    render()
  })
}

function cssVar(name: string) {
  return getComputedStyle(root.value!).getPropertyValue(name).trim()
}

function render() {
  const el = canvas.value
  if (!el || !root.value) return
  const { width, height } = size.value
  const dpr = window.devicePixelRatio || 1
  if (el.width !== Math.round(width * dpr) || el.height !== Math.round(height * dpr)) {
    el.width = Math.round(width * dpr)
    el.height = Math.round(height * dpr)
  }
  const ctx = el.getContext('2d')
  if (!ctx) return
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, width, height)

  const cam = camera.value
  if (props.showGrid) paintGrid(ctx, cam, width, height)

  for (const d of props.drawings) {
    paintShape(ctx, d.shape, toPoints(d.points), d.color, d.width, d.id === hoverDrawingId.value)
  }
  const current = draft.value
  if (current) paintShape(ctx, current.shape, current.points, props.drawColor, props.drawWidth, false)

  renderFog(width, height, dpr)
}

/** Cor da névoa: igual em todos os temas (é "escuridão", não fundo de tela). */
const FOG_COLOR = '#16181d'
/** Penumbra: quanto da névoa sai do que o jogador já viu (o mapa aparece, mais escuro). */
const PENUMBRA_CLEAR = 0.45

/**
 * Névoa: pinta a tela inteira e, em ordem, recorta (revelar) ou pinta de novo (cobrir).
 * Para os jogadores, as peças deles ficam sempre visíveis: um círculo do raio de visão
 * (sem visão própria, só a peça).
 */
function renderFog(width: number, height: number, dpr: number) {
  const el = fogCanvas.value
  if (!el) return
  if (el.width !== Math.round(width * dpr) || el.height !== Math.round(height * dpr)) {
    el.width = Math.round(width * dpr)
    el.height = Math.round(height * dpr)
  }
  const ctx = el.getContext('2d')
  if (!ctx) return
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, width, height)
  if (!fogVisible.value) return

  const cam = camera.value
  ctx.fillStyle = FOG_COLOR
  ctx.strokeStyle = FOG_COLOR
  ctx.fillRect(0, 0, width, height)

  // Penumbra (jogador): o que já viu fica com o mapa à vista, mais escuro
  const explored = seeThrough.value ? [] : (props.explored ?? [])
  if (explored.length) {
    ctx.globalCompositeOperation = 'destination-out'
    ctx.globalAlpha = PENUMBRA_CLEAR
    for (let i = 0; i + 2 < explored.length; i += 3) {
      const [y, x0, x1] = [explored[i]!, explored[i + 1]!, explored[i + 2]!]
      // Meio pixel a mais de cada lado: sem frestas entre as faixas
      ctx.fillRect((x0 - cam.x) * cam.scale - 0.5, (y - cam.y) * cam.scale - 0.5, (x1 - x0 + 1) * cam.scale + 1, cam.scale + 1)
    }
    ctx.globalAlpha = 1
  }

  for (const s of props.fog.rects) {
    ctx.globalCompositeOperation = s.reveal ? 'destination-out' : 'source-over'
    paintFogShape(ctx, cam, s)
  }
  ctx.globalCompositeOperation = 'destination-out'
  if (!seeThrough.value) {
    if (props.visionAreas) {
      // O que as suas peças enxergam agora (cortado pelas paredes)
      for (const area of props.visionAreas) {
        if (area.length < 3) continue
        ctx.beginPath()
        ctx.moveTo((area[0]!.x - cam.x) * cam.scale, (area[0]!.y - cam.y) * cam.scale)
        for (const p of area.slice(1)) ctx.lineTo((p.x - cam.x) * cam.scale, (p.y - cam.y) * cam.scale)
        ctx.closePath()
        ctx.fill()
      }
    } else {
      for (const t of props.tokens) {
        if (!props.canControl(t)) continue
        ctx.beginPath()
        const half = t.size / 2
        ctx.arc((t.x + half - cam.x) * cam.scale, (t.y + half - cam.y) * cam.scale, cam.scale * visionRadius(t), 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }
  ctx.globalCompositeOperation = 'source-over'

  // Paredes (Mestre, ao editar paredes ou névoa)
  if (props.isMaster && (props.tool === 'walls' || props.tool === 'fog')) paintWalls(ctx, cam)

  const pending = fogDraft.value
  if (pending) {
    ctx.save()
    ctx.globalCompositeOperation = pending.reveal ? 'destination-out' : 'source-over'
    paintFogShape(ctx, cam, pending)
    ctx.globalCompositeOperation = 'source-over'
    if (!isBrush(pending)) {
      const [x, y, w, h] = [(pending.x - cam.x) * cam.scale, (pending.y - cam.y) * cam.scale, pending.w * cam.scale, pending.h * cam.scale]
      ctx.setLineDash([8, 6])
      ctx.lineWidth = 3
      ctx.strokeStyle = cssVar('--c-accent')
      ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3)
    }
    ctx.restore()
  }

  // Pincel: contorno do tamanho onde o mouse está
  const hover = brushHover.value
  if (hover && props.tool === 'fog' && props.fogBrush) {
    ctx.save()
    ctx.setLineDash([6, 5])
    ctx.lineWidth = 2
    ctx.strokeStyle = cssVar('--c-accent')
    ctx.beginPath()
    ctx.arc((hover.x - cam.x) * cam.scale, (hover.y - cam.y) * cam.scale, props.fogBrush * cam.scale, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }
}

/** Paredes do Mestre: traço grosso com as pontas marcadas; a que está sob o mouse fica vermelha. */
function paintWalls(ctx: CanvasRenderingContext2D, cam: Camera) {
  const accent = cssVar('--c-accent')
  const danger = cssVar('--c-danger')
  const line = (w: Segment, color: string, dashed: boolean) => {
    const [ax, ay, bx, by] = [(w.x1 - cam.x) * cam.scale, (w.y1 - cam.y) * cam.scale, (w.x2 - cam.x) * cam.scale, (w.y2 - cam.y) * cam.scale]
    ctx.strokeStyle = color
    ctx.fillStyle = color
    ctx.setLineDash(dashed ? [10, 6] : [])
    ctx.beginPath()
    ctx.moveTo(ax, ay)
    ctx.lineTo(bx, by)
    ctx.stroke()
    for (const [x, y] of [
      [ax, ay],
      [bx, by],
    ] as const) {
      ctx.beginPath()
      ctx.arc(x, y, 4, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.save()
  ctx.lineWidth = 5
  ctx.lineCap = 'round'
  for (const w of props.walls ?? []) line(w, w.id === hoverWallId.value ? danger : accent, false)
  if (wallDraft.value) line(wallDraft.value, accent, true)
  ctx.restore()
}

/** Uma forma da névoa na tela: retângulo cheio ou traço grosso de pontas redondas (o pincel). */
function paintFogShape(ctx: CanvasRenderingContext2D, cam: Camera, shape: FogShape) {
  const sx = (x: number) => (x - cam.x) * cam.scale
  const sy = (y: number) => (y - cam.y) * cam.scale
  if (!isBrush(shape)) {
    ctx.fillRect(sx(shape.x), sy(shape.y), shape.w * cam.scale, shape.h * cam.scale)
    return
  }
  const pts = shape.points
  if (pts.length < 2) return
  ctx.beginPath()
  if (pts.length === 2) {
    ctx.arc(sx(pts[0]!), sy(pts[1]!), shape.r * cam.scale, 0, Math.PI * 2)
    ctx.fill()
    return
  }
  ctx.lineWidth = shape.r * 2 * cam.scale
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.setLineDash([])
  ctx.moveTo(sx(pts[0]!), sy(pts[1]!))
  for (let i = 2; i + 1 < pts.length; i += 2) ctx.lineTo(sx(pts[i]!), sy(pts[i + 1]!))
  ctx.stroke()
}

function paintGrid(ctx: CanvasRenderingContext2D, cam: Camera, width: number, height: number) {
  const { x0, y0, x1, y1 } = visibleCells(cam, width, height)
  const minor = cssVar('--grid-line')
  const major = cssVar('--grid-line-strong')
  ctx.lineWidth = 1
  for (let x = x0; x <= x1; x++) {
    const sx = Math.round((x - cam.x) * cam.scale) + 0.5
    ctx.strokeStyle = x % 5 === 0 ? major : minor
    ctx.beginPath()
    ctx.moveTo(sx, 0)
    ctx.lineTo(sx, height)
    ctx.stroke()
  }
  for (let y = y0; y <= y1; y++) {
    const sy = Math.round((y - cam.y) * cam.scale) + 0.5
    ctx.strokeStyle = y % 5 === 0 ? major : minor
    ctx.beginPath()
    ctx.moveTo(0, sy)
    ctx.lineTo(width, sy)
    ctx.stroke()
  }
}

function paintShape(ctx: CanvasRenderingContext2D, shape: DrawingShape, points: Point[], color: string, width: number, highlight: boolean) {
  const cam = camera.value
  const s = (p: Point) => ({ x: (p.x - cam.x) * cam.scale, y: (p.y - cam.y) * cam.scale })
  const screen = points.map(s)
  const [a, b] = screen
  if (!a) return

  ctx.save()
  ctx.strokeStyle = color
  ctx.fillStyle = color
  ctx.lineWidth = Math.max(1.5, width * cam.scale)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  if (highlight) {
    ctx.shadowColor = color
    ctx.shadowBlur = 12
  }
  ctx.beginPath()
  if (shape === 'rect' && b) {
    ctx.rect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y))
  } else if (shape === 'circle' && b) {
    ctx.arc(a.x, a.y, circleRadius([a.x, a.y, b.x, b.y]), 0, Math.PI * 2)
  } else {
    ctx.moveTo(a.x, a.y)
    for (const p of screen.slice(1)) ctx.lineTo(p.x, p.y)
  }
  if (shape === 'rect' || shape === 'circle') {
    // Áreas (fogo, escuridão, terreno difícil…): preenchimento transparente
    ctx.globalAlpha = highlight ? 0.3 : 0.16
    ctx.fill()
    ctx.globalAlpha = 1
  }
  ctx.stroke()
  ctx.restore()
}

watch(
  [
    camera,
    () => props.drawings,
    draft,
    hoverDrawingId,
    () => themeStore.theme,
    size,
    () => props.drawColor,
    () => props.drawWidth,
    () => props.showGrid,
    () => props.fog,
    fogDraft,
    fogVisible,
    brushHover,
    () => props.fogBrush,
    () => props.walls,
    wallDraft,
    hoverWallId,
    () => props.visionAreas,
    () => props.explored,
    () => props.tokens,
  ],
  scheduleRender,
  { deep: false },
)
watch(
  () => props.tool,
  () => {
    hoverDrawingId.value = null
    draft.value = null
    fogDraft.value = null
    brushHover.value = null
    wallDraft.value = null
    hoverWallId.value = null
  },
)

let observer: ResizeObserver | null = null
/** Canto do mapa na tela: quando um painel encaixado abre à esquerda, ele anda e a câmera acompanha. */
let corner: { left: number; top: number } | null = null
onMounted(() => {
  observer = new ResizeObserver(([entry]) => {
    if (!entry) return
    size.value = { width: entry.contentRect.width, height: entry.contentRect.height }
    const rect = root.value!.getBoundingClientRect()
    if (corner && (rect.left !== corner.left || rect.top !== corner.top)) {
      camera.value = keepOnScreen(camera.value, rect.left - corner.left, rect.top - corner.top)
    }
    corner = { left: rect.left, top: rect.top }
  })
  observer.observe(root.value!)
  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  window.addEventListener('blur', onBlur)
})

onBeforeUnmount(() => {
  floatTimers.forEach(clearTimeout)
  observer?.disconnect()
  cancelAnimationFrame(frame)
  window.removeEventListener('keydown', onKeyDown)
  window.removeEventListener('keyup', onKeyUp)
  window.removeEventListener('blur', onBlur)
})
</script>
