<template>
  <!--
    Menus da Mesa, no meio da barra de cima: só ícones (o nome aparece na dica, ao passar
    o mouse). Só os fixados ficam na barra; o resto fica em "Mais", onde cada um tem um
    alfinete para fixar ou tirar da barra. O aberto fica azul, com um risco embaixo.
    `aside`: menus que, no computador, ficam no canto direito da barra de cima (chat,
    jogadores, mesa); no celular eles continuam aqui. `corner`: os que ficam no canto em
    todas as telas (o chat) e nunca aparecem aqui. No celular a fileira ocupa a largura toda,
    com os ícones espalhados, e rola para o lado (sem a barra de rolagem) se não couber.
  -->
  <nav ref="root" class="tips-down relative flex min-w-0 items-center gap-1" aria-label="Painéis da mesa">
    <div class="flex min-w-0 items-center gap-1 max-sm:flex-1 max-sm:justify-between max-sm:overflow-x-auto max-sm:py-1.5 max-sm:scrollbar-none" data-testid="panel-bar">
      <button
        v-for="p in split.bar"
        :key="p.value"
        type="button"
        :class="[BUTTON, isOpen(p.value) && 'hud-btn-on', corner?.includes(p.value) ? 'hidden' : aside?.includes(p.value) && 'sm:hidden']"
        :aria-pressed="isOpen(p.value)"
        :aria-keyshortcuts="ariaKey(p.value)"
        :aria-label="p.label"
        :data-tip="withKey(p)"
        @click="$emit('toggle', p.value)"
      >
        <AppIcon :name="p.icon" :size="18" />
        <span v-if="isOpen(p.value)" :class="ACTIVE_MARK" aria-hidden="true" />
        <span v-if="badges[p.value]" :class="[BADGE, TONES[badges[p.value]!.tone]]" :aria-label="badges[p.value]!.label">{{ badges[p.value]!.text }}</span>
      </button>
    </div>

    <button
      type="button"
      :class="[BUTTON, (menuOpen || moreActive) && 'hud-btn-on']"
      :aria-expanded="menuOpen"
      aria-haspopup="true"
      data-tip="Mais menus (e escolher quais ficam na barra)"
      aria-label="Mais menus"
      data-testid="panels-more"
      @click="menuOpen = !menuOpen"
    >
      <AppIcon name="more" :size="18" />
      <span v-if="moreBadge" class="absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-danger-bg ring-2 ring-surface" :aria-label="moreBadge" />
    </button>

    <!-- Lista de todos os menus: abrir e fixar/tirar da barra -->
    <div
      v-if="menuOpen"
      class="hud absolute top-full right-0 z-50 mt-2 w-64 rounded-xl p-1.5 shadow-2xl"
      role="menu"
      aria-label="Todos os menus"
      data-testid="panels-menu"
      @keydown.esc="menuOpen = false"
    >
      <p class="hud-muted px-2 pt-1 pb-2 text-xs">Toque no alfinete para deixar o menu na barra ou guardá-lo aqui.</p>
      <div v-for="p in panels" :key="p.value" class="flex items-center gap-1">
        <button
          type="button"
          role="menuitem"
          class="hud-btn flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-2 text-left text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
          :class="isOpen(p.value) ? 'hud-btn-on' : 'hud-text'"
          @click="openFromMenu(p.value)"
        >
          <AppIcon :name="p.icon" :size="18" class="shrink-0" />
          <span class="truncate">{{ p.label }}</span>
          <kbd
            v-if="shortcuts?.[p.value]"
            class="ml-auto shrink-0 rounded border border-current/40 px-1 font-mono text-[11px] leading-4 font-semibold"
            :data-testid="`kbd-${p.value}`"
            >{{ shortcuts[p.value] }}</kbd
          >
          <span v-if="badges[p.value]" class="rounded-full px-1.5 text-[10px] font-bold" :class="[TONES[badges[p.value]!.tone], !shortcuts?.[p.value] && 'ml-auto']">{{ badges[p.value]!.text }}</span>
        </button>
        <button
          type="button"
          class="hud-btn flex size-9 shrink-0 items-center justify-center rounded-lg transition-colors focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
          :class="isPinned(p.value) && 'hud-accent'"
          :aria-pressed="isPinned(p.value)"
          :aria-label="isPinned(p.value) ? `Tirar ${p.label} da barra` : `Fixar ${p.label} na barra`"
          :data-tip="isPinned(p.value) ? 'Na barra (toque para guardar em Mais)' : 'Guardado (toque para fixar na barra)'"
          data-tip-end
          @click="pinned = togglePinned(pinned, p.value)"
        >
          <AppIcon :name="isPinned(p.value) ? 'pin' : 'pin-off'" :size="16" />
        </button>
      </div>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useTemplateRef, watch } from 'vue'
import AppIcon, { type IconName } from '@/components/ui/AppIcon.vue'
import { panelTip, splitPanels, togglePinned, type TablePanelId } from '@/domain/table-panels'

export interface PanelBadge {
  text: string
  /** Para o leitor de tela ("3 mensagens novas"). */
  label: string
  tone: 'danger' | 'accent' | 'success'
}

const props = defineProps<{
  panels: { value: TablePanelId; label: string; icon: IconName }[]
  /** Painel aberto (o chat pode ficar aberto junto, em `chatOpen`). */
  open: string | null
  chatOpen: boolean
  badges: Partial<Record<TablePanelId, PanelBadge>>
  /** Atalho de teclado de cada aba (Configurações → Atalhos). */
  shortcuts?: Partial<Record<TablePanelId, string | null>>
  /** Menus que, no computador, ficam no canto direito da barra de cima (somem desta fileira). */
  aside?: readonly TablePanelId[]
  /** Menus que ficam no canto direito em todas as telas (nunca aparecem nesta fileira). */
  corner?: readonly TablePanelId[]
}>()
const emit = defineEmits<{ toggle: [panel: TablePanelId] }>()
/** Menus fixados na barra (o resto fica em "Mais"). */
const pinned = defineModel<TablePanelId[]>('pinned', { required: true })

const menuOpen = ref(false)
const split = computed(() => splitPanels(props.panels, pinned.value))
const isPinned = (id: TablePanelId) => pinned.value.includes(id)
const isOpen = (id: TablePanelId) => (id === 'chat' ? props.chatOpen : props.open === id)
/** Um menu guardado em "Mais" está aberto: o botão "Mais" fica aceso. */
const moreActive = computed(() => split.value.more.some((p) => isOpen(p.value)))
/** Novidade num menu guardado: bolinha no "Mais". */
const moreBadge = computed(() => {
  const labels = split.value.more.map((p) => props.badges[p.value]?.label).filter(Boolean)
  return labels.length ? labels.join(', ') : null
})

/** "Ficha (atalho: F)": o nome com o atalho, para a dica do botão. */
const withKey = (p: { value: TablePanelId; label: string }) => panelTip(p.label, props.shortcuts?.[p.value])
const ariaKey = (id: TablePanelId) => props.shortcuts?.[id] ?? undefined

function openFromMenu(id: TablePanelId) {
  menuOpen.value = false
  if (!isOpen(id)) emit('toggle', id)
}

// Toque fora fecha a lista
const root = useTemplateRef<HTMLElement>('root')
function onOutside(event: PointerEvent) {
  if (root.value && !root.value.contains(event.target as Node)) menuOpen.value = false
}
watch(menuOpen, (isMenuOpen) => {
  if (isMenuOpen) document.addEventListener('pointerdown', onOutside)
  else document.removeEventListener('pointerdown', onOutside)
})
onBeforeUnmount(() => document.removeEventListener('pointerdown', onOutside))

const BUTTON =
  'hud-btn relative flex size-9 shrink-0 items-center justify-center rounded-lg transition-colors focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none'
/** Risco azul embaixo do menu aberto, na borda da barra (além do fundo azul suave). */
const ACTIVE_MARK = 'absolute -bottom-1.5 left-1/2 h-0.5 w-6 -translate-x-1/2 rounded-full bg-accent'
const BADGE = 'absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold'
const TONES: Record<PanelBadge['tone'], string> = {
  danger: 'bg-danger-bg text-on-danger',
  accent: 'bg-accent-bg text-on-accent',
  success: 'bg-success-soft text-success ring-1 ring-success/60',
}
</script>
