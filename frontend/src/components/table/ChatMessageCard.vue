<template>
  <!--
    Uma mensagem do chat (ou rolagem), no visual de referência da Mesa (2026-12-13):
    avatar à esquerda (coroa dourada no Mestre; a inicial na cor da pessoa nos outros),
    o nome na cor da pessoa com a hora à direita e o texto num balão. Na rolagem, o texto
    (ex.: "Teste de Destreza") e, embaixo, o cartão com o dado e o resultado.
    A cor vem de `--who` (domain/chat-colors.ts). Usada nas abas Chat e Dados.
  -->
  <li class="flex gap-2.5" :style="{ '--who': color }" data-testid="chat-message">
    <span
      class="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold"
      :class="master ? 'bg-master/15 text-master ring-1 ring-master/45' : 'chat-avatar'"
      aria-hidden="true"
      data-testid="chat-avatar"
    >
      <AppIcon v-if="master" name="crown" :size="16" />
      <template v-else>{{ initialOf(name) }}</template>
    </span>

    <div class="min-w-0 flex-1">
      <p class="flex items-baseline gap-1.5 text-xs text-fg-muted">
        <span class="chat-name truncate text-sm font-bold" data-testid="chat-author">{{ name }}</span>
        <span v-if="message.characterName" class="truncate">({{ message.authorName }})</span>
        <span class="ml-auto shrink-0 tabular-nums">{{ messageTime(message) }}</span>
      </p>

      <template v-if="message.roll">
        <p class="mt-0.5 text-sm break-words text-fg">{{ message.text }}</p>
        <div class="mt-1.5 rounded-lg border border-line bg-raised p-2.5" data-testid="roll-card">
          <RollResultView :roll="message.roll" />
        </div>
      </template>
      <p
        v-else
        class="mt-1 rounded-lg rounded-tl-sm bg-raised px-3 py-2 text-[0.95rem] break-words whitespace-pre-line text-fg"
        data-testid="chat-bubble"
      >
        {{ message.text }}
      </p>
    </div>
  </li>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import RollResultView from './RollResultView.vue'
import { MASTER_COLOR, type ChatColor } from '@/domain/chat-colors'
import { messageTime } from '@/domain/dice'
import { initialOf } from '@/domain/table'
import type { ChatMessage } from '@/types/play.types'

const props = defineProps<{ message: ChatMessage; color: ChatColor }>()

/** Rolagem em nome de um personagem: o nome dele, com o de quem rolou ao lado. */
const name = computed(() => props.message.characterName ?? props.message.authorName)
/** O Mestre é quem tem a cor dourada (domain/chat-colors.ts). */
const master = computed(() => props.color === MASTER_COLOR)
</script>
