<template>
  <!--
    Barra de cima da Mesa (visual Moderno).
    Esquerda: menu do app, nome da mesa e papel; "Conectando…" só quando a conexão cai (o "Ao
    vivo" fixo saiu em 2026-12-24, para limpar a tela). No celular, só o menu: o nome saiu para os
    menus caberem (pedido do autor em 2026-12-14); desconectado, um ponto no menu.
    Meio: os menus da mesa (só ícones; o nome aparece na dica).
    Direita (computador): o chat e a Mesa (quem está online fica na Mesa, aba Jogadores).
    No celular, só o chat fica no canto; a Mesa fica junto dos outros menus.
  -->
  <header
    class="tips-down relative z-40 flex h-12 shrink-0 items-center gap-1.5 border-b border-line bg-hud px-2 sm:grid sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:gap-3 sm:px-3"
    data-testid="table-topbar"
  >
    <div class="flex min-w-0 items-center gap-2 max-sm:shrink-0">
      <button type="button" :class="ICON_BUTTON" aria-label="Abrir menu" data-tip="Menu do app" @click="$emit('open-menu')">
        <AppIcon name="menu" :size="20" />
        <span v-if="!connected" class="absolute top-1 right-1 size-2 animate-pulse rounded-full bg-fg-muted sm:hidden" data-testid="topbar-connecting" aria-hidden="true" />
      </button>
      <div class="min-w-0 max-sm:hidden" data-testid="topbar-title">
        <h1 class="truncate text-sm leading-tight font-semibold text-fg sm:text-base" :title="name">{{ name }}</h1>
        <p class="flex items-center gap-1.5 text-xs text-fg-muted">
          <span :class="role === 'MESTRE' && 'font-semibold text-master'" data-testid="topbar-role">{{ TABLE_ROLES[role].label }}</span>
          <template v-if="!connected">
            <span aria-hidden="true">·</span>
            <span class="flex items-center gap-1 truncate" role="status">
              <span class="size-1.5 shrink-0 animate-pulse rounded-full bg-fg-muted" aria-hidden="true" />
              Conectando…
            </span>
          </template>
        </p>
      </div>
    </div>

    <TablePanelBar
      v-model:pinned="pinned"
      class="min-w-0 flex-1 sm:flex-none"
      :panels="panels"
      :shortcuts="shortcuts"
      :open="open"
      :chat-open="chatOpen"
      :badges="badges"
      :aside="TOPBAR_ASIDE"
      :corner="TOPBAR_CORNER"
      @toggle="(id) => $emit('toggle', id)"
    />

    <div class="flex shrink-0 items-center justify-end gap-1 sm:min-w-0">
      <button
        type="button"
        :class="[ICON_BUTTON, chatOpen && 'hud-btn-on']"
        :aria-pressed="chatOpen"
        :aria-label="PANEL_LABELS.chat"
        :aria-keyshortcuts="shortcuts?.chat ?? undefined"
        :data-tip="tip('chat')"
        data-tip-end
        data-testid="topbar-chat"
        @click="$emit('toggle', 'chat')"
      >
        <AppIcon :name="iconOf('chat')" :size="18" />
        <span v-if="badges.chat" :class="BADGE" :aria-label="badges.chat.label">{{ badges.chat.text }}</span>
      </button>
      <button
        type="button"
        :class="[ICON_BUTTON, open === 'table' && 'hud-btn-on', 'max-sm:hidden']"
        :aria-pressed="open === 'table'"
        :aria-label="PANEL_LABELS.table"
        :aria-keyshortcuts="shortcuts?.table ?? undefined"
        :data-tip="tip('table')"
        data-tip-end
        data-testid="topbar-table"
        @click="$emit('toggle', 'table')"
      >
        <AppIcon :name="iconOf('table')" :size="18" />
      </button>
    </div>
  </header>
</template>

<script setup lang="ts">
import AppIcon, { type IconName } from '@/components/ui/AppIcon.vue'
import TablePanelBar, { type PanelBadge } from './TablePanelBar.vue'
import { TABLE_ROLES } from '@/domain/table'
import { PANEL_LABELS, panelTip, TOPBAR_ASIDE, TOPBAR_CORNER, type TablePanelId } from '@/domain/table-panels'
import type { TableRole } from '@/types/table.types'

const props = defineProps<{
  name: string
  role: TableRole
  connected: boolean
  panels: { value: TablePanelId; label: string; icon: IconName }[]
  /** Painel aberto na gaveta da esquerda (o chat fica à direita, em `chatOpen`). */
  open: string | null
  chatOpen: boolean
  badges: Partial<Record<TablePanelId, PanelBadge>>
  shortcuts?: Partial<Record<TablePanelId, string | null>>
}>()
defineEmits<{ 'open-menu': []; toggle: [panel: TablePanelId] }>()
/** Menus fixados na barra (o resto fica em "Mais"). */
const pinned = defineModel<TablePanelId[]>('pinned', { required: true })

const ICON_BUTTON =
  'hud-btn relative flex size-9 shrink-0 items-center justify-center rounded-lg transition-colors focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none'
const BADGE = 'absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger-bg px-1 text-[10px] font-bold text-on-danger'

const iconOf = (id: TablePanelId): IconName => props.panels.find((p) => p.value === id)?.icon ?? 'more'
const tip = (id: TablePanelId) => panelTip(PANEL_LABELS[id], props.shortcuts?.[id])
</script>
