<template>
  <!--
    Menus de cima da Mesa. Só os fixados ficam na barra; o resto fica em "Mais",
    onde cada um tem um alfinete para fixar ou tirar da barra.
    Celular: 2 colunas, para não ficar embaixo do painel aberto.
    Quem usa põe a posição (`absolute top-3 right-3`); a raiz não pode ter `relative`,
    senão ela vence o `absolute` e a barra cai para a esquerda, ocupando a largura toda.
  -->
  <nav ref="root" class="hud pointer-events-auto grid grid-cols-2 gap-1 rounded-xl p-1 shadow-lg sm:flex" aria-label="Painéis da mesa">
    <button
      v-for="p in split.bar"
      :key="p.value"
      type="button"
      class="hud-btn relative flex h-9 min-w-9 items-center justify-center gap-1.5 rounded-lg px-2 transition-colors focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
      :class="isOpen(p.value) && 'hud-btn-on'"
      :aria-pressed="isOpen(p.value)"
      :aria-keyshortcuts="ariaKey(p.value)"
      :title="withKey(p)"
      @click="$emit('toggle', p.value)"
    >
      <AppIcon :name="p.icon" :size="18" />
      <span class="hidden text-sm font-semibold lg:inline">{{ p.label }}</span>
      <span v-if="badges[p.value]" :class="[BADGE, TONES[badges[p.value]!.tone]]" :aria-label="badges[p.value]!.label">{{ badges[p.value]!.text }}</span>
    </button>

    <button
      type="button"
      class="hud-btn relative flex h-9 min-w-9 items-center justify-center gap-1.5 rounded-lg px-2 transition-colors focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
      :class="(menuOpen || moreActive) && 'hud-btn-on'"
      :aria-expanded="menuOpen"
      aria-haspopup="true"
      title="Mais menus (e escolher quais ficam na barra)"
      aria-label="Mais menus"
      data-testid="panels-more"
      @click="menuOpen = !menuOpen"
    >
      <AppIcon name="more" :size="18" />
      <span class="hidden text-sm font-semibold lg:inline">Mais</span>
      <span v-if="moreBadge" class="absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-danger-bg ring-2 ring-black/30" :aria-label="moreBadge" />
    </button>

    <!-- Lista de todos os menus: abrir e fixar/tirar da barra -->
    <div
      v-if="menuOpen"
      class="hud absolute top-full right-0 z-10 mt-1.5 w-64 rounded-xl p-1.5 shadow-2xl"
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
          :title="isPinned(p.value) ? 'Na barra (toque para guardar em Mais)' : 'Guardado (toque para fixar na barra)'"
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
import { splitPanels, togglePinned, type TablePanelId } from '@/domain/table-panels'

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

/** "Ficha (F)": o nome com o atalho, para a dica do botão. */
function withKey(p: { value: TablePanelId; label: string }) {
  const key = props.shortcuts?.[p.value]
  return key ? `${p.label} (atalho: ${key})` : p.label
}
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

const BADGE = 'absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold'
const TONES: Record<PanelBadge['tone'], string> = {
  danger: 'bg-danger-bg text-on-danger',
  accent: 'bg-accent-bg text-on-accent',
  success: 'bg-success-soft text-success ring-1 ring-success/60',
}
</script>
