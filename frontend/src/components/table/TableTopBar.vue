<template>
  <!--
    Barra de cima da Mesa (visual Moderno).
    Esquerda: menu do app, nome da mesa, papel e "Ao vivo".
    Meio: os menus da mesa (só ícones; o nome aparece na dica).
    Direita (computador): quem está na mesa agora (abre Jogadores), o chat e as
    configurações da mesa. No celular, só o chat fica no canto; Jogadores e Mesa ficam
    junto dos outros menus.
  -->
  <header
    class="tips-down relative z-40 flex h-12 shrink-0 items-center gap-1.5 border-b border-line bg-surface px-2 sm:grid sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:gap-3 sm:px-3"
    data-testid="table-topbar"
  >
    <div class="flex min-w-0 items-center gap-2 max-sm:max-w-[40%] max-sm:shrink-0">
      <button type="button" :class="ICON_BUTTON" aria-label="Abrir menu" data-tip="Menu do app" @click="$emit('open-menu')">
        <AppIcon name="menu" :size="20" />
      </button>
      <div class="min-w-0">
        <h1 class="truncate text-sm leading-tight font-semibold text-fg sm:text-base" :title="name">{{ name }}</h1>
        <p class="flex items-center gap-1.5 text-xs text-fg-muted">
          <span :class="role === 'MESTRE' && 'font-semibold text-master'" data-testid="topbar-role">{{ TABLE_ROLES[role].label }}</span>
          <span aria-hidden="true">·</span>
          <span class="flex items-center gap-1 truncate" role="status">
            <span class="size-1.5 shrink-0 rounded-full" :class="connected ? 'bg-success' : 'animate-pulse bg-fg-muted'" aria-hidden="true" />
            {{ connected ? 'Ao vivo' : 'Conectando…' }}
          </span>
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
        class="hud-btn relative flex h-9 shrink-0 max-sm:hidden items-center gap-1.5 rounded-lg px-1.5 transition-colors focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
        :class="open === 'players' && 'hud-btn-on'"
        :aria-pressed="open === 'players'"
        :aria-label="`${PANEL_LABELS.players}: ${presenceLabel}`"
        :data-tip="`${tip('players')} · ${presenceLabel}`"
        data-tip-end
        data-testid="topbar-players"
        @click="$emit('toggle', 'players')"
      >
        <span v-if="presence.total" class="flex -space-x-1.5" aria-hidden="true">
          <span
            v-for="m in presence.shown"
            :key="m.userId"
            class="flex size-6 items-center justify-center rounded-full text-[11px] font-bold ring-2 ring-surface"
            :style="{ backgroundColor: colorOf(m.userId), color: 'var(--chat-ink)' }"
          >
            {{ initialOf(m.name) }}
          </span>
          <span v-if="presence.extra" class="flex size-6 items-center justify-center rounded-full bg-raised text-[10px] font-bold text-fg-muted ring-2 ring-surface">
            +{{ presence.extra }}
          </span>
        </span>
        <AppIcon v-else name="users" :size="18" />
      </button>

      <span class="hud-sep mx-1 h-6 w-px max-sm:hidden" aria-hidden="true" />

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
import { computed } from 'vue'
import AppIcon, { type IconName } from '@/components/ui/AppIcon.vue'
import TablePanelBar, { type PanelBadge } from './TablePanelBar.vue'
import { chatColorOf, chatColors } from '@/domain/chat-colors'
import { initialOf, onlinePresence, TABLE_ROLES } from '@/domain/table'
import { PANEL_LABELS, panelTip, TOPBAR_ASIDE, TOPBAR_CORNER, type TablePanelId } from '@/domain/table-panels'
import type { TableMember, TableRole } from '@/types/table.types'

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
  members: TableMember[]
  /** Quem está com a mesa aberta agora (ids). */
  online: number[]
}>()
defineEmits<{ 'open-menu': []; toggle: [panel: TablePanelId] }>()
/** Menus fixados na barra (o resto fica em "Mais"). */
const pinned = defineModel<TablePanelId[]>('pinned', { required: true })

const ICON_BUTTON =
  'hud-btn relative flex size-9 shrink-0 items-center justify-center rounded-lg transition-colors focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none'
const BADGE = 'absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger-bg px-1 text-[10px] font-bold text-on-danger'

const presence = computed(() => onlinePresence(props.members, props.online))
const presenceLabel = computed(() => (presence.value.total === 1 ? '1 pessoa na mesa agora' : `${presence.value.total} pessoas na mesa agora`))
const colors = computed(() => chatColors(props.members))
const colorOf = (userId: number) => chatColorOf(colors.value, userId)

const iconOf = (id: TablePanelId): IconName => props.panels.find((p) => p.value === id)?.icon ?? 'more'
const tip = (id: TablePanelId) => panelTip(PANEL_LABELS[id], props.shortcuts?.[id])
</script>
