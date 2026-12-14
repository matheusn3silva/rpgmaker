<template>
  <TableDrawer title="Jogadores" icon="users" @close="$emit('close')">
    <!-- Convite (só o Mestre vê) -->
    <div v-if="inviteCode" class="vtt-card mb-5 p-3">
      <p class="vtt-label mb-1">Convite</p>
      <p class="text-sm text-fg-muted">Mande o link (ou o código) para os jogadores entrarem.</p>
      <p class="my-3 rounded-md bg-page py-2 text-center font-mono text-2xl font-bold tracking-[0.2em] text-accent">{{ formatInviteCode(inviteCode) }}</p>
      <div class="grid grid-cols-2 gap-2">
        <BaseButton size="sm" class="whitespace-nowrap" @click="$emit('copy-invite')"><AppIcon name="copy" :size="14" /> Copiar link</BaseButton>
        <BaseButton variant="secondary" size="sm" class="whitespace-nowrap" title="Gerar um código novo (o link antigo para de funcionar)" @click="$emit('regenerate')">
          <AppIcon name="refresh" :size="14" /> Novo código
        </BaseButton>
      </div>
    </div>

    <h3 class="vtt-label mb-2">Na mesa ({{ members.length }})</h3>
    <ul class="space-y-1.5">
      <li v-for="m in members" :key="m.userId" class="vtt-card flex items-center gap-3 px-3 py-2.5" :data-testid="`member-${m.userId}`">
        <!-- A inicial na cor da pessoa no chat (a do Mestre é dourada), como na barra de cima -->
        <span
          class="relative flex size-10 shrink-0 items-center justify-center rounded-full text-base font-bold"
          :style="{ backgroundColor: colorOf(m.userId), color: 'var(--chat-ink)' }"
        >
          <span aria-hidden="true">{{ initialOf(m.name) }}</span>
          <span v-if="online.includes(m.userId)" class="absolute -right-0.5 -bottom-0.5 size-3.5 rounded-full border-2 border-raised bg-success" title="Na mesa agora" />
          <span v-if="online.includes(m.userId)" class="sr-only">(na mesa agora)</span>
        </span>
        <div class="min-w-0 flex-1">
          <p class="truncate font-semibold text-fg">
            {{ m.name }}<span v-if="m.isMe" class="font-normal text-fg-muted"> (você)</span>
          </p>
          <p class="truncate text-sm text-fg-muted">{{ piecesOf(m.userId) || (m.role === 'MESTRE' ? 'Mestre da mesa' : 'Sem peças no tabuleiro') }}</p>
        </div>
        <BaseBadge v-if="m.role === 'MESTRE'" tone="master"><AppIcon name="crown" :size="12" /> Mestre</BaseBadge>
        <BaseButton
          v-else-if="isMaster"
          variant="danger-ghost"
          size="icon"
          :aria-label="`Remover ${m.name} da mesa`"
          :title="`Remover ${m.name}`"
          @click="$emit('remove', m)"
        >
          <AppIcon name="x" :size="16" />
        </BaseButton>
      </li>
    </ul>
    <p v-if="isMaster && members.length === 1" class="mt-3 text-sm text-fg-muted">Ninguém entrou ainda. Copie o link do convite e mande para o grupo.</p>
  </TableDrawer>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import TableDrawer from './TableDrawer.vue'
import { chatColorOf, chatColors } from '@/domain/chat-colors'
import { formatInviteCode, initialOf } from '@/domain/table'
import type { BoardToken, TableMember } from '@/types/table.types'

const props = defineProps<{
  members: TableMember[]
  tokens: BoardToken[]
  online: number[]
  isMaster: boolean
  inviteCode: string | null
}>()
defineEmits<{ close: []; 'copy-invite': []; regenerate: []; remove: [member: TableMember] }>()

const colors = computed(() => chatColors(props.members))
const colorOf = (userId: number) => chatColorOf(colors.value, userId)

/** Nomes dos personagens da pessoa no tabuleiro. */
function piecesOf(userId: number) {
  return props.tokens
    .filter((t) => t.ownerId === userId && t.character)
    .map((t) => (t.dead ? `${t.name} (morto)` : t.name))
    .join(', ')
}
</script>
