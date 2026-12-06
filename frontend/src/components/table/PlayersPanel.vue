<template>
  <FloatingPanel title="Jogadores" icon="users" @close="$emit('close')">
    <!-- Convite (só o Mestre vê) -->
    <div v-if="inviteCode" class="mb-4 rounded-lg border border-line bg-raised p-3">
      <p class="text-sm text-fg-muted">Mande o link (ou o código) para os jogadores entrarem.</p>
      <p class="my-2 text-center font-display text-2xl font-bold tracking-[0.2em] text-accent">{{ formatInviteCode(inviteCode) }}</p>
      <div class="grid grid-cols-2 gap-2">
        <BaseButton size="sm" class="whitespace-nowrap" @click="$emit('copy-invite')"><AppIcon name="copy" :size="14" /> Copiar link</BaseButton>
        <BaseButton variant="secondary" size="sm" class="whitespace-nowrap" title="Gerar um código novo (o link antigo para de funcionar)" @click="$emit('regenerate')">
          <AppIcon name="refresh" :size="14" /> Novo código
        </BaseButton>
      </div>
    </div>

    <ul class="divide-y divide-line">
      <li v-for="m in members" :key="m.userId" class="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
        <span class="relative flex size-10 shrink-0 items-center justify-center rounded-full border border-line bg-raised text-fg-muted">
          <AppIcon :name="m.role === 'MESTRE' ? 'crown' : 'user'" :size="18" />
          <span v-if="online.includes(m.userId)" class="absolute right-0 bottom-0 size-3 rounded-full border-2 border-surface bg-success" title="Na mesa agora" />
          <span v-if="online.includes(m.userId)" class="sr-only">(na mesa agora)</span>
        </span>
        <div class="min-w-0 flex-1">
          <p class="truncate font-semibold text-fg">
            {{ m.name }}<span v-if="m.isMe" class="font-normal text-fg-muted"> (você)</span>
          </p>
          <p class="truncate text-sm text-fg-muted">{{ piecesOf(m.userId) || (m.role === 'MESTRE' ? 'Mestre da mesa' : 'Sem peças no tabuleiro') }}</p>
        </div>
        <BaseBadge v-if="m.role === 'MESTRE'" tone="accent">Mestre</BaseBadge>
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
  </FloatingPanel>
</template>

<script setup lang="ts">
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import FloatingPanel from './FloatingPanel.vue'
import { formatInviteCode } from '@/domain/table'
import type { BoardToken, TableMember } from '@/types/table.types'

const props = defineProps<{
  members: TableMember[]
  tokens: BoardToken[]
  online: number[]
  isMaster: boolean
  inviteCode: string | null
}>()
defineEmits<{ close: []; 'copy-invite': []; regenerate: []; remove: [member: TableMember] }>()

/** Nomes dos personagens da pessoa no tabuleiro. */
function piecesOf(userId: number) {
  return props.tokens
    .filter((t) => t.ownerId === userId && t.character)
    .map((t) => (t.dead ? `${t.name} (morto)` : t.name))
    .join(', ')
}
</script>
