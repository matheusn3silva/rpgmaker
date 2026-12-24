<template>
  <!--
    HUD de Vida da mesa (pedido do autor em 2026-12-24; regras em domain/party-hud.ts): sobre o
    mapa e sem fundo, como num RPG. Cada peça da cena com retrato, nome, Vida (e escudo) e Centelha,
    em grupos. Tocar escolhe a peça (dois toques abrem a Ficha); mirando, tocar põe ou tira dos alvos.
    A alça de baixo muda a altura da lista (a largura é fixa) e, na sua vez, o botão de finalizar a
    ação fica à direita do seu retrato (pedidos do autor em 2026-12-24).
    Na batalha, a lista segue a ordem da fila (o painel Batalha saiu, 2026-12-24): o Mestre começa
    pelo botão Batalha e muda a fila arrastando os retratos (ou pela alça, com as setas do teclado).
  -->
  <nav ref="nav" class="party-hud pointer-events-auto relative flex w-fit max-w-56 flex-col gap-1 sm:max-w-64" aria-label="Vida na mesa" data-testid="party-hud">
    <div class="flex flex-wrap items-center gap-1">
      <button
        type="button"
        class="party-hud-chip flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-semibold focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
        :aria-expanded="open"
        data-tip="Mostrar ou esconder a Vida de todos"
        data-testid="party-hud-toggle"
        @click="toggleOpen"
      >
        <AppIcon name="heart" :size="13" class="text-vitality" />
        <span>Vida</span>
        <AppIcon :name="open ? 'chevron-up' : 'chevron-down'" :size="13" />
      </button>
      <button
        v-if="open && canHit"
        type="button"
        class="party-hud-chip flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-semibold focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
        :class="hitting && 'party-hud-chip-on'"
        :aria-pressed="hitting"
        data-tip="Dano e cura em várias peças: toque nos alvos"
        data-testid="party-hud-hit"
        @click="$emit('hit-mode')"
      >
        <AppIcon name="target" :size="13" />
        <span>Dano e cura</span>
      </button>
      <!-- Mestre, sem batalha nesta cena: escolher quem entra e rolar a iniciativa -->
      <button
        v-if="open && isMaster && !combat"
        type="button"
        class="party-hud-chip flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-semibold focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
        :class="starting && 'party-hud-chip-on'"
        :aria-pressed="starting"
        data-tip="Começar uma batalha: escolha quem entra"
        data-testid="party-hud-battle"
        @click="$emit('battle-mode')"
      >
        <AppIcon name="swords" :size="13" />
        <span>Batalha</span>
      </button>
    </div>

    <div
      v-if="open"
      ref="list"
      class="flex min-h-0 flex-col gap-1.5 overflow-y-auto p-1 scrollbar-none"
      :class="height === null && 'max-h-[30vh] sm:max-h-[50vh]'"
      :style="height !== null ? { maxHeight: `${height}px` } : undefined"
      data-testid="party-hud-list"
      @scroll.passive="placeEnd"
    >
      <section v-for="group in groups" :key="group.id" :aria-label="group.label">
        <button
          v-if="isCollapsible(group.id)"
          type="button"
          class="party-hud-label mb-0.5 flex items-center gap-1 text-[0.65rem] font-semibold tracking-wider uppercase"
          :aria-expanded="groupShown(group)"
          :data-testid="`party-hud-${group.id}-toggle`"
          @click="expanded = { ...expanded, [group.id]: !expanded[group.id] }"
        >
          {{ group.label }} ({{ group.tokens.length }})
          <AppIcon :name="groupShown(group) ? 'chevron-up' : 'chevron-down'" :size="11" />
        </button>
        <p v-else-if="groups.length > 1" class="party-hud-label mb-0.5 text-[0.65rem] font-semibold tracking-wider uppercase">{{ group.label }}</p>
        <ul v-if="groupShown(group)" class="flex flex-col gap-1" :data-testid="`party-hud-group-${group.id}`">
          <li
            v-for="(t, i) in group.tokens"
            :key="t.id"
            class="relative"
            :class="[
              reorderable(group.id) && reorder?.started && reorder.id !== t.id && 'transition-transform duration-150',
              reorder?.id === t.id && reorder.started && 'z-10',
            ]"
            :style="reorderable(group.id) ? shiftOf(t.id, i) : undefined"
            :data-testid="`party-item-${t.id}`"
          >
            <button
              type="button"
              class="party-frame flex w-full items-center gap-2.5 rounded-lg p-1.5 text-left focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
              :data-frame-id="t.id"
              :class="[
                reorderable(group.id) ? 'pr-7' : 'pr-2.5',
                targets?.includes(t.id) && (mark === 'join' ? 'party-frame-join' : 'party-frame-target'),
                !targets && selectedIds.includes(t.id) && 'party-frame-selected',
                currentTokenId === t.id && 'party-frame-turn',
                reorder?.id === t.id && reorder.started && 'party-frame-lifted',
                t.dead && 'opacity-60 grayscale',
              ]"
              :aria-pressed="targets ? targets.includes(t.id) : selectedIds.includes(t.id)"
              :aria-label="frameLabel(t)"
              :data-testid="`party-frame-${t.id}`"
              @pointerdown="(e) => reorderable(group.id) && e.pointerType === 'mouse' && beginReorder(e, t.id, false)"
              @click="(e) => onFrameClick(e, t.id)"
            >
              <span class="relative shrink-0 rounded-full ring-2" :style="{ '--tw-ring-color': colorOf(t) }">
                <TokenPortrait :token="t" size="xs" />
                <AppIcon v-if="t.dead" name="skull" :size="14" class="absolute -right-1 -bottom-1 rounded-full bg-page text-danger" />
                <AppIcon
                  v-else-if="targets?.includes(t.id)"
                  :name="mark === 'join' ? 'check' : 'target'"
                  :size="14"
                  class="absolute -right-1 -bottom-1 rounded-full bg-page"
                  :class="mark === 'join' ? 'text-accent' : 'text-danger'"
                />
              </span>
              <span class="min-w-0 flex-1">
                <span class="party-hud-name flex items-center gap-1 text-xs font-semibold">
                  <span class="truncate">{{ t.name }}</span>
                  <EffectBadge v-for="e in t.effects.slice(0, 3)" :key="e.id" :effect="e" size="xs" class="shrink-0" />
                  <!-- Rolando a iniciativa: o resultado de quem já rolou; o dado apagado em quem falta -->
                  <template v-if="group.id === 'battle' && combat?.rolling">
                    <span v-if="initiative.get(t.id)" class="ml-auto shrink-0 text-[0.65rem] tabular-nums" data-testid="party-initiative">{{ initiative.get(t.id) }}</span>
                    <span v-else class="hud-muted ml-auto flex shrink-0" data-testid="party-initiative-pending">
                      <AppIcon name="dice" :size="12" />
                      <span class="sr-only">ainda não rolou a iniciativa</span>
                    </span>
                  </template>
                </span>
                <span v-if="bars.get(t.id)?.hp" class="mt-0.5 flex items-center gap-1" data-testid="party-frame-hp">
                  <span class="party-bar relative h-1.5 flex-1 overflow-hidden rounded-full">
                    <span class="absolute inset-y-0 left-0 rounded-full bg-bar-vitality" :style="{ width: `${bars.get(t.id)!.hp!.percent}%` }" />
                    <span
                      v-if="bars.get(t.id)!.hp!.shieldPercent"
                      class="absolute inset-y-0 rounded-full bg-shield"
                      :style="{ left: `${bars.get(t.id)!.hp!.percent}%`, width: `${bars.get(t.id)!.hp!.shieldPercent}%` }"
                    />
                  </span>
                  <span class="party-hud-name text-[0.65rem] font-semibold tabular-nums">{{ bars.get(t.id)!.hp!.value }}/{{ bars.get(t.id)!.hp!.max }}</span>
                </span>
                <span v-if="bars.get(t.id)?.spark" class="mt-0.5 flex items-center gap-1" data-testid="party-frame-spark">
                  <span class="party-bar relative h-1 flex-1 overflow-hidden rounded-full">
                    <span class="absolute inset-y-0 left-0 rounded-full bg-bar-spark" :style="{ width: `${bars.get(t.id)!.spark!.percent}%` }" />
                  </span>
                  <span class="party-hud-name text-[0.6rem] tabular-nums">{{ bars.get(t.id)!.spark!.value }}</span>
                </span>
              </span>
            </button>
            <!-- Mestre: a alça de arrastar (no celular, o arrasto começa por ela; setas do teclado também mudam a fila) -->
            <span
              v-if="reorderable(group.id)"
              role="button"
              tabindex="0"
              class="party-reorder absolute inset-y-0 right-0 flex w-6 cursor-grab touch-none items-center justify-center rounded-r-lg focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
              :aria-label="`Mudar ${t.name} de lugar na fila (arraste, ou use as setas)`"
              :data-testid="`party-reorder-${t.id}`"
              @pointerdown="(e) => beginReorder(e, t.id, true)"
              @keydown="(e) => onReorderKey(e, t.id, i)"
            >
              <AppIcon name="grip" :size="14" />
            </span>
          </li>
        </ul>
      </section>
      <p v-if="!groups.length" class="party-hud-label text-xs">Nenhuma peça na cena.</p>
    </div>

    <!-- Alça: arrastar muda a altura da lista; dois toques voltam ao automático; setas do teclado também -->
    <div
      v-if="open && groups.length"
      role="separator"
      aria-orientation="horizontal"
      aria-label="Altura da lista de Vida"
      tabindex="0"
      class="party-hud-grip flex h-4 w-16 cursor-ns-resize touch-none items-center justify-center self-center rounded-full focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
      data-tip="Arraste para mudar a altura (dois toques voltam ao automático)"
      data-testid="party-hud-grip"
      @pointerdown="startResize"
      @pointermove="moveResize"
      @pointerup="endResize"
      @pointercancel="endResize"
      @dblclick="setHeight(null)"
      @keydown="onGripKey"
    >
      <span class="block h-1 w-10 rounded-full" aria-hidden="true" />
    </div>

    <!--
      Sua vez (no computador): finalizar a ação, só o ícone, à direita do seu retrato (fora da lista,
      para a dica não ser cortada). No celular, o botão com o nome fica embaixo do mapa (TableView).
    -->
    <button
      v-if="endTurnId !== null && endTop !== null"
      type="button"
      class="absolute left-full ml-1.5 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-accent-bg text-on-accent shadow-md hover:bg-accent-bg-hover focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none disabled:opacity-60 max-sm:hidden"
      :style="{ top: `${endTop}px` }"
      :aria-label="END_TURN.label"
      :data-tip="END_TURN.label"
      data-tip-start
      :disabled="battleBusy"
      data-testid="party-end-turn"
      @click="$emit('end-turn')"
    >
      <AppIcon :name="END_TURN.icon" :size="20" />
    </button>
  </nav>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { combatantColor, combatants, END_TURN, rollLabel } from '@/domain/battle'
import { chatColors } from '@/domain/chat-colors'
import {
  battleDropPosition,
  clampHudHeight,
  dragIndex,
  HUD_COLLAPSED,
  HUD_HEIGHT_STEP,
  hudBars,
  hudGroups,
  readHudHeight,
  writeHudHeight,
  writeHudOpen,
  type HudGroup,
  type HudGroupId,
} from '@/domain/party-hud'
import { DEFAULT_TEST_RULE, type TestRule } from '@/domain/test-rules'
import type { BoardCombat, BoardToken, TableMember } from '@/types/table.types'
import EffectBadge from './EffectBadge.vue'
import TokenPortrait from './TokenPortrait.vue'

const props = withDefaults(
  defineProps<{
    tokens: BoardToken[]
    /** Peças escondidas pela névoa para quem olha (não aparecem). */
    hiddenIds?: number[]
    members?: TableMember[]
    myId?: number
    /** Quem olha controla a peça (vê a Vida de criaturas e NPCs: o Mestre ou o dono). */
    canControl: (token: BoardToken) => boolean
    /** Peças escolhidas no mapa. */
    selectedIds?: number[]
    /** Mirando (habilidade ou dano e cura): os alvos; `null` = fora do modo. */
    targets?: number[] | null
    /** A vez na batalha. */
    currentTokenId?: number | null
    /** Pode dar dano e cura (qualquer pessoa da mesa). */
    canHit?: boolean
    /** O modo de dano e cura está ligado. */
    hitting?: boolean
    /** A peça da vez, quando quem olha pode finalizar a ação dela (`null` = nenhuma). */
    endTurnId?: number | null
    /** A batalha da cena (`null` = sem batalha: os grupos de sempre). */
    combat?: BoardCombat | null
    /** Regra de teste da mesa (o resultado da iniciativa enquanto todos rolam). */
    testRule?: TestRule
    /** O Mestre: começa a batalha e muda a fila arrastando os retratos. */
    isMaster?: boolean
    /** O modo de escolher quem entra na batalha está ligado. */
    starting?: boolean
    /** Como os alvos aparecem: mira (habilidade, dano e cura) ou ✓ (quem entra na batalha). */
    mark?: 'target' | 'join'
    /** Uma ação da batalha está a caminho (finalizar a ação, mudar a fila). */
    battleBusy?: boolean
  }>(),
  {
    hiddenIds: () => [],
    members: () => [],
    myId: undefined,
    selectedIds: () => [],
    targets: null,
    currentTokenId: null,
    canHit: true,
    hitting: false,
    endTurnId: null,
    combat: null,
    testRule: DEFAULT_TEST_RULE,
    isMaster: false,
    starting: false,
    mark: 'target',
    battleBusy: false,
  },
)
const emit = defineEmits<{
  /** Tocou num retrato (`add` = Ctrl/Shift: põe ou tira da seleção). */
  pick: [tokenId: number, add: boolean]
  'hit-mode': []
  /** (Mestre) Liga ou desliga a escolha de quem entra na batalha. */
  'battle-mode': []
  /** (Mestre) Pôr a peça nesta posição da fila (a do servidor). */
  move: [tokenId: number, position: number]
  'end-turn': []
  /** O botão de finalizar a ação está à vista no HUD (senão, a barra da batalha mostra o dela). */
  'end-visible': [visible: boolean]
}>()

const storage = typeof window === 'undefined' ? undefined : window.localStorage
/** Aberto ou recolhido: quem usa o HUD guarda (o `TableView` lê a preferência ao abrir a mesa). */
const open = defineModel<boolean>('open', { default: true })
function toggleOpen() {
  open.value = !open.value
  writeHudOpen(storage, open.value)
}

/**
 * Criaturas (e, na batalha, as peças de fora) começam recolhidas: podem ser muitas. Mirando, ou
 * quando a peça da vez está no grupo, ele aparece sozinho.
 */
const expanded = ref<Partial<Record<HudGroupId, boolean>>>({})
const isCollapsible = (id: HudGroupId) => HUD_COLLAPSED.includes(id)
function groupShown(group: HudGroup): boolean {
  if (!isCollapsible(group.id)) return true
  return !!expanded.value[group.id] || props.targets !== null || group.tokens.some((t) => t.id === props.currentTokenId)
}

const groups = computed(() => hudGroups(props.tokens, { hiddenIds: props.hiddenIds, myId: props.myId, combat: props.combat }))
/** Resultado da iniciativa de quem já rolou ("Bom · 17"), enquanto todos rolam. */
const initiative = computed(() => {
  const map = new Map<number, string>()
  if (!props.combat?.rolling) return map
  for (const c of combatants(props.combat, props.tokens)) {
    const label = rollLabel(c, props.testRule)
    if (label) map.set(c.token.id, label)
  }
  return map
})
const colors = computed(() => chatColors(props.members))
const colorOf = (t: BoardToken) => combatantColor(t, colors.value)
/** As barras de cada retrato (`hudBars`), calculadas uma vez por mudança das peças. */
const bars = computed(() => new Map(props.tokens.map((t) => [t.id, hudBars(t, props.canControl(t))])))

// ── Altura da lista (a alça de baixo) ──

const navEl = useTemplateRef<HTMLElement>('nav')
const listEl = useTemplateRef<HTMLElement>('list')
/** Altura escolhida (px); `null` = automática. */
const height = ref<number | null>(readHudHeight(storage))
/** Espaço deixado embaixo da lista para a barra de ferramentas do mapa (px). */
const BOTTOM_ROOM = 112

function maxHeight(): number {
  const top = listEl.value?.getBoundingClientRect().top ?? 0
  return window.innerHeight - top - BOTTOM_ROOM
}

function setHeight(value: number | null) {
  height.value = value === null ? null : clampHudHeight(value, maxHeight())
  writeHudHeight(storage, height.value)
}

let resizing: { pointerId: number; startY: number; startHeight: number } | null = null

function startResize(event: PointerEvent) {
  const list = listEl.value
  if (!list || event.button > 0) return
  event.preventDefault()
  resizing = { pointerId: event.pointerId, startY: event.clientY, startHeight: list.getBoundingClientRect().height }
  ;(event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId)
}

function moveResize(event: PointerEvent) {
  if (!resizing || event.pointerId !== resizing.pointerId) return
  height.value = clampHudHeight(resizing.startHeight + event.clientY - resizing.startY, maxHeight())
}

function endResize() {
  if (!resizing) return
  resizing = null
  writeHudHeight(storage, height.value)
}

// ── Mudar a fila arrastando os retratos (Mestre, com a ordem já definida) ──

/** Arrastar só na lista da batalha, pelo Mestre, depois de rolada a iniciativa. */
const reorderable = (id: HudGroupId) => id === 'battle' && props.isMaster && !!props.combat && !props.combat.rolling && props.targets === null

/**
 * O arrasto: a peça, de onde saiu e onde vai cair (índices da lista), quanto o ponteiro andou e o
 * tamanho de cada retrato. `started` = passou do primeiro movimento (o mouse precisa andar uns
 * pixels: um toque continua escolhendo a peça); `dropped` = soltou e espera o servidor.
 */
const reorder = ref<{
  id: number
  pointerId: number
  from: number
  to: number
  startY: number
  dy: number
  centers: number[]
  heights: number[]
  started: boolean
  dropped: boolean
} | null>(null)
/** Espaço entre os retratos (gap-1). */
const GAP = 4
/** Quanto o mouse anda antes de virar arrasto (px). */
const DRAG_THRESHOLD = 4
/** Depois de arrastar, o clique que vem junto não escolhe a peça. */
let swallowClick = false

const battleIds = computed(() => groups.value.find((g) => g.id === 'battle')?.tokens.map((t) => t.id) ?? [])

/** Posição do ponteiro dentro da lista (conta a rolagem dela). */
function listY(clientY: number): number {
  const list = listEl.value
  return list ? clientY - list.getBoundingClientRect().top + list.scrollTop : clientY
}

function beginReorder(event: PointerEvent, id: number, immediate: boolean) {
  const list = listEl.value
  if (!list || event.button > 0 || reorder.value?.dropped || props.battleBusy) return
  const items = battleIds.value.map((tokenId) => list.querySelector<HTMLElement>(`[data-testid="party-item-${tokenId}"]`))
  if (items.some((el) => !el)) return
  const top = list.getBoundingClientRect().top - list.scrollTop
  const rects = items.map((el) => el!.getBoundingClientRect())
  const from = battleIds.value.indexOf(id)
  if (from < 0) return
  if (immediate) event.preventDefault()
  swallowClick = false
  reorder.value = {
    id,
    pointerId: event.pointerId,
    from,
    to: from,
    startY: listY(event.clientY),
    dy: 0,
    centers: rects.map((r) => r.top - top + r.height / 2),
    heights: rects.map((r) => r.height),
    started: immediate,
    dropped: false,
  }
  window.addEventListener('pointermove', moveReorder)
  window.addEventListener('pointerup', endReorder)
  window.addEventListener('pointercancel', cancelReorder)
}

function moveReorder(event: PointerEvent) {
  const r = reorder.value
  const list = listEl.value
  if (!r || r.dropped || event.pointerId !== r.pointerId || !list) return
  // Perto da beirada, a lista rola sozinha
  const box = list.getBoundingClientRect()
  if (event.clientY < box.top + 20) list.scrollTop -= 8
  else if (event.clientY > box.bottom - 20) list.scrollTop += 8
  const y = listY(event.clientY)
  const dy = y - r.startY
  if (!r.started && Math.abs(dy) < DRAG_THRESHOLD) return
  event.preventDefault()
  reorder.value = { ...r, started: true, dy, to: dragIndex(r.centers, r.from, r.centers[r.from]! + dy) }
}

function stopListening() {
  window.removeEventListener('pointermove', moveReorder)
  window.removeEventListener('pointerup', endReorder)
  window.removeEventListener('pointercancel', cancelReorder)
}

function cancelReorder() {
  stopListening()
  if (!reorder.value?.dropped) reorder.value = null
}

/** Quanto a peça arrastada anda até o lugar novo (a soma dos retratos que ela passou). */
function offsetTo(r: NonNullable<typeof reorder.value>): number {
  const passed = r.to > r.from ? r.heights.slice(r.from + 1, r.to + 1) : r.heights.slice(r.to, r.from)
  const distance = passed.reduce((sum, h) => sum + h + GAP, 0)
  return r.to > r.from ? distance : -distance
}

let dropTimer: ReturnType<typeof setTimeout> | undefined

function endReorder(event: PointerEvent) {
  const r = reorder.value
  if (!r || event.pointerId !== r.pointerId) return
  stopListening()
  if (!r.started) {
    reorder.value = null
    return
  }
  swallowClick = true
  const position = props.combat ? battleDropPosition(props.combat, battleIds.value, r.id, r.to) : null
  if (position === null) {
    reorder.value = null
    return
  }
  // Fica no lugar novo até a fila voltar do servidor (ou dar erro)
  reorder.value = { ...r, dy: offsetTo(r), dropped: true }
  emit('move', r.id, position)
  clearTimeout(dropTimer)
  dropTimer = setTimeout(() => (reorder.value = null), 4000)
}

// A fila nova chegou (ou o pedido acabou): os retratos voltam ao lugar, já na ordem nova
watch(
  () => [props.combat?.entries.map((e) => e.tokenId).join(), props.battleBusy],
  () => {
    if (reorder.value?.dropped && !props.battleBusy) reorder.value = null
  },
)

/** Deslocamento de cada retrato enquanto um deles é arrastado. */
function shiftOf(id: number, index: number): Record<string, string> | undefined {
  const r = reorder.value
  if (!r?.started) return undefined
  if (id === r.id) return { transform: `translateY(${r.dy}px)` }
  const step = r.heights[r.from]! + GAP
  if (r.to > r.from && index > r.from && index <= r.to) return { transform: `translateY(-${step}px)` }
  if (r.to < r.from && index >= r.to && index < r.from) return { transform: `translateY(${step}px)` }
  return undefined
}

function onFrameClick(event: MouseEvent, id: number) {
  if (swallowClick) {
    swallowClick = false
    return
  }
  emit('pick', id, event.ctrlKey || event.metaKey || event.shiftKey)
}

/** Alça com o teclado: ↑ sobe e ↓ desce uma posição na fila. */
function onReorderKey(event: KeyboardEvent, id: number, index: number) {
  const delta = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0
  if (!delta || !props.combat || props.battleBusy) return
  event.preventDefault()
  const position = battleDropPosition(props.combat, battleIds.value, id, index + delta)
  if (position !== null) emit('move', id, position)
}

function onGripKey(event: KeyboardEvent) {
  const delta = event.key === 'ArrowDown' ? HUD_HEIGHT_STEP : event.key === 'ArrowUp' ? -HUD_HEIGHT_STEP : 0
  if (!delta) return
  event.preventDefault()
  setHeight((height.value ?? listEl.value?.getBoundingClientRect().height ?? 0) + delta)
}

// ── Finalizar a ação: o botão acompanha o retrato da peça da vez (some se ele sair da vista) ──

/** Onde fica o meio do retrato da vez, a partir do topo do HUD (px); `null` = fora da vista. */
const endTop = ref<number | null>(null)

function placeEnd() {
  const nav = navEl.value
  const list = listEl.value
  const frame = props.endTurnId === null ? null : list?.querySelector<HTMLElement>(`[data-frame-id="${props.endTurnId}"]`)
  if (!nav || !list || !frame) {
    endTop.value = null
    return
  }
  const f = frame.getBoundingClientRect()
  const l = list.getBoundingClientRect()
  const middle = f.top + f.height / 2
  endTop.value = middle < l.top || middle > l.bottom ? null : middle - nav.getBoundingClientRect().top
}

watch([() => props.endTurnId, open, groups, height, expanded, () => props.targets !== null, reorder], () => nextTick(placeEnd))
watch(
  () => endTop.value !== null,
  (visible) => emit('end-visible', visible),
)
onMounted(() => {
  void nextTick(placeEnd)
  window.addEventListener('resize', placeEnd)
})
onBeforeUnmount(() => {
  window.removeEventListener('resize', placeEnd)
  stopListening()
  clearTimeout(dropTimer)
})

function frameLabel(t: BoardToken): string {
  const hpBar = bars.value.get(t.id)?.hp
  const hp = hpBar ? `, Vida ${hpBar.value} de ${hpBar.max}` : ''
  const state = t.dead ? ', fora de combate' : ''
  return `${t.name}${hp}${state}`
}
</script>
