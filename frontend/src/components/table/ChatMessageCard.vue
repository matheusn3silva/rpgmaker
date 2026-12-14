<template>
  <!--
    Uma mensagem do chat (ou rolagem) na cor de quem escreveu: faixa, fundo tingido e
    etiqueta do nome (`.chat-card`, `.chat-name`). Usada nas abas Chat e Dados.
  -->
  <li class="chat-card rounded-lg px-3 py-2" :style="{ '--who': color }" data-testid="chat-message">
    <p class="mb-1 flex items-center gap-1.5 text-xs text-fg-muted">
      <span class="chat-name truncate rounded px-1.5 py-px font-bold" data-testid="chat-author">{{ message.characterName ?? message.authorName }}</span>
      <span v-if="message.characterName" class="truncate">({{ message.authorName }})</span>
      <span class="ml-auto shrink-0 tabular-nums">{{ messageTime(message) }}</span>
    </p>
    <template v-if="message.roll">
      <p class="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-fg">
        <AppIcon name="dice" :size="15" class="shrink-0 text-accent" /> <span class="min-w-0 break-words">{{ message.text }}</span>
      </p>
      <RollResultView :roll="message.roll" />
    </template>
    <p v-else class="text-[0.95rem] break-words whitespace-pre-line text-fg">{{ message.text }}</p>
  </li>
</template>

<script setup lang="ts">
import AppIcon from '@/components/ui/AppIcon.vue'
import RollResultView from './RollResultView.vue'
import { messageTime } from '@/domain/dice'
import type { ChatColor } from '@/domain/chat-colors'
import type { ChatMessage } from '@/types/play.types'

defineProps<{ message: ChatMessage; color: ChatColor }>()
</script>
