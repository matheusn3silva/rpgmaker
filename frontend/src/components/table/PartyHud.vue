<template>
  <!--
    HUD de Vida da mesa (pedido do autor em 2026-12-24; regras em domain/party-hud.ts): sobre o
    mapa e sem fundo, como num RPG. Cada peça da cena com retrato, nome, Vida (e escudo) e Centelha,
    em grupos. Tocar escolhe a peça (dois toques abrem a Ficha); mirando, tocar põe ou tira dos alvos.
    A alça de baixo muda a altura da lista (a largura é fixa) e, na sua vez, o botão de finalizar a
    ação fica à direita do seu retrato (pedidos do autor em 2026-12-24).
  -->
  <nav ref="nav" class="party-hud pointer-events-auto relative flex w-fit max-w-56 flex-col gap-1 sm:max-w-60" aria-label="Vida na mesa" data-testid="party-hud">
    <div class="flex items-center gap-1">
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
        <AppIcon name="swords" :size="13" />
        <span>Dano e cura</span>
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
          v-if="group.id === 'creature'"
          type="button"
          class="party-hud-label mb-0.5 flex items-center gap-1 text-[0.65rem] font-semibold tracking-wider uppercase"
          :aria-expanded="creaturesShown"
          data-testid="party-hud-creatures-toggle"
          @click="creaturesOpen = !creaturesOpen"
        >
          {{ group.label }} ({{ group.tokens.length }})
          <AppIcon :name="creaturesShown ? 'chevron-up' : 'chevron-down'" :size="11" />
        </button>
        <p v-else-if="groups.length > 1" class="party-hud-label mb-0.5 text-[0.65rem] font-semibold tracking-wider uppercase">{{ group.label }}</p>
        <ul v-if="group.id !== 'creature' || creaturesShown" class="flex flex-col gap-1">
          <li v-for="t in group.tokens" :key="t.id">
            <button
              type="button"
              class="party-frame flex w-full items-center gap-2.5 rounded-lg p-1.5 pr-2.5 text-left focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
              :data-frame-id="t.id"
              :class="[
                targets?.includes(t.id) && 'party-frame-target',
                !targets && selectedIds.includes(t.id) && 'party-frame-selected',
                currentTokenId === t.id && 'party-frame-turn',
                t.dead && 'opacity-60 grayscale',
              ]"
              :aria-pressed="targets ? targets.includes(t.id) : selectedIds.includes(t.id)"
              :aria-label="frameLabel(t)"
              :data-testid="`party-frame-${t.id}`"
              @click="(e) => $emit('pick', t.id, e.ctrlKey || e.metaKey || e.shiftKey)"
            >
              <span class="relative shrink-0 rounded-full ring-2" :style="{ '--tw-ring-color': colorOf(t) }">
                <TokenPortrait :token="t" size="xs" />
                <AppIcon v-if="t.dead" name="skull" :size="14" class="absolute -right-1 -bottom-1 rounded-full bg-page text-danger" />
                <AppIcon v-else-if="targets?.includes(t.id)" name="target" :size="14" class="absolute -right-1 -bottom-1 rounded-full bg-page text-danger" />
              </span>
              <span class="min-w-0 flex-1">
                <span class="party-hud-name flex items-center gap-1 text-xs font-semibold">
                  <span class="truncate">{{ t.name }}</span>
                  <EffectBadge v-for="e in t.effects.slice(0, 3)" :key="e.id" :effect="e" size="xs" class="shrink-0" />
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
      :disabled="endBusy"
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
import { combatantColor, END_TURN } from '@/domain/battle'
import { chatColors } from '@/domain/chat-colors'
import { clampHudHeight, HUD_HEIGHT_STEP, hudBars, hudGroups, readHudHeight, writeHudHeight, writeHudOpen } from '@/domain/party-hud'
import type { BoardToken, TableMember } from '@/types/table.types'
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
    endBusy?: boolean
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
    endBusy: false,
  },
)
const emit = defineEmits<{
  /** Tocou num retrato (`add` = Ctrl/Shift: põe ou tira da seleção). */
  pick: [tokenId: number, add: boolean]
  'hit-mode': []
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

/** Criaturas começam recolhidas (podem ser muitas); mirando ou na vez de uma criatura, aparecem sozinhas. */
const creaturesOpen = ref(false)
const creatureTurn = computed(() => props.tokens.some((t) => t.id === props.currentTokenId && !t.character && !t.npc))
const creaturesShown = computed(() => creaturesOpen.value || props.targets !== null || creatureTurn.value)

const groups = computed(() => hudGroups(props.tokens, { hiddenIds: props.hiddenIds, myId: props.myId }))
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

let drag: { pointerId: number; startY: number; startHeight: number } | null = null

function startResize(event: PointerEvent) {
  const list = listEl.value
  if (!list || event.button > 0) return
  event.preventDefault()
  drag = { pointerId: event.pointerId, startY: event.clientY, startHeight: list.getBoundingClientRect().height }
  ;(event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId)
}

function moveResize(event: PointerEvent) {
  if (!drag || event.pointerId !== drag.pointerId) return
  height.value = clampHudHeight(drag.startHeight + event.clientY - drag.startY, maxHeight())
}

function endResize() {
  if (!drag) return
  drag = null
  writeHudHeight(storage, height.value)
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

watch([() => props.endTurnId, open, groups, height, creaturesShown], () => nextTick(placeEnd))
watch(
  () => endTop.value !== null,
  (visible) => emit('end-visible', visible),
)
onMounted(() => {
  void nextTick(placeEnd)
  window.addEventListener('resize', placeEnd)
})
onBeforeUnmount(() => window.removeEventListener('resize', placeEnd))

function frameLabel(t: BoardToken): string {
  const hpBar = bars.value.get(t.id)?.hp
  const hp = hpBar ? `, Vida ${hpBar.value} de ${hpBar.max}` : ''
  const state = t.dead ? ', fora de combate' : ''
  return `${t.name}${hp}${state}`
}
</script>
