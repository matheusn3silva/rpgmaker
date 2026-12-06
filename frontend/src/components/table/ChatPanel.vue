<template>
  <FloatingPanel
    title="Chat e dados"
    icon="message"
    body-class="flex flex-col overflow-hidden"
    dock="bottom-left"
    class="h-[62dvh] sm:h-[min(36rem,calc(100dvh-5.5rem))]"
    @close="$emit('close')"
  >
    <template #actions>
      <span class="text-xs text-fg-muted">{{ messages.length }} mensagens</span>
    </template>

    <div class="flex min-h-0 flex-1 flex-col">
      <!-- Mensagens -->
      <ol ref="list" class="-mx-1 min-h-0 flex-1 space-y-2 overflow-y-auto px-1 pb-2" aria-live="polite" aria-label="Mensagens da mesa">
        <li v-if="hasOlder" class="text-center">
          <button type="button" class="text-sm font-semibold text-accent hover:underline" :disabled="loadingOlder" @click="$emit('load-older')">
            {{ loadingOlder ? 'Carregando…' : 'Ver mensagens anteriores' }}
          </button>
        </li>
        <li v-if="!messages.length" class="py-6 text-center text-sm text-fg-muted">
          Nada por aqui ainda. Mande um oi ou role um dado!
        </li>
        <li
          v-for="m in messages"
          :key="m.id"
          class="rounded-lg border px-3 py-2"
          :class="m.roll ? 'border-line-strong bg-raised' : m.authorId === myId ? 'border-accent-bg/60 bg-accent-soft' : 'border-line bg-surface'"
        >
          <p class="mb-0.5 flex items-baseline gap-1.5 text-xs text-fg-muted">
            <span class="truncate font-semibold text-fg">{{ m.characterName ?? m.authorName }}</span>
            <span v-if="m.characterName" class="truncate">({{ m.authorName }})</span>
            <span class="ml-auto shrink-0 tabular-nums">{{ messageTime(m) }}</span>
          </p>
          <template v-if="m.roll">
            <p class="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-fg">
              <AppIcon name="dice" :size="15" class="text-accent" /> {{ m.text }}
            </p>
            <RollResultView :roll="m.roll" />
          </template>
          <p v-else class="text-[0.95rem] break-words whitespace-pre-line text-fg">{{ m.text }}</p>
        </li>
      </ol>

      <!-- Dados rápidos -->
      <div class="border-t border-line pt-2">
        <div class="mb-2 flex flex-wrap items-center gap-1.5">
          <label class="sr-only" :for="asId">Rolar em nome de</label>
          <select
            :id="asId"
            v-model="rollAs"
            class="h-8 max-w-[9.5rem] cursor-pointer rounded-md border border-line bg-surface px-1.5 text-sm text-fg focus:border-accent focus:outline-none"
            title="Em nome de quem rolar"
          >
            <option :value="0">Você</option>
            <option v-for="t in rollers" :key="t.id" :value="t.id">{{ t.name }}</option>
          </select>
          <button
            v-for="d in ROLL_DICE"
            :key="d"
            type="button"
            class="h-8 rounded-md border border-line px-2 text-sm font-bold text-fg hover:border-accent hover:bg-accent-soft focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
            :title="`Rolar 1d${d}`"
            @click="emitRoll({ formula: `1d${d}` })"
          >
            d{{ d }}
          </button>
        </div>

        <!-- Rolagens rápidas do sistema da mesa (ex.: "Sanidade 1d100") -->
        <div v-if="quickRolls.length" class="mb-2 flex flex-wrap gap-1.5" aria-label="Rolagens do sistema" role="group">
          <button
            v-for="(q, i) in quickRolls"
            :key="i"
            type="button"
            class="h-8 max-w-full truncate rounded-md border border-accent/40 bg-accent-soft px-2 text-sm font-semibold text-fg hover:border-accent focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
            :title="`${q.name}: ${q.formula}`"
            @click="emitRoll({ formula: q.formula, label: q.name })"
          >
            {{ q.name }}
          </button>
        </div>

        <form class="flex gap-2" @submit.prevent="submit">
          <label class="sr-only" :for="inputId">Mensagem ou rolagem</label>
          <input
            :id="inputId"
            v-model="draft"
            type="text"
            maxlength="500"
            autocomplete="off"
            placeholder="Mensagem, ou 2d6+3 para rolar"
            class="min-w-0 flex-1 rounded-md border border-line bg-surface px-3 py-2 text-base text-fg placeholder:text-fg-muted focus:border-accent focus:outline-none"
          />
          <BaseButton type="submit" size="icon" aria-label="Enviar" :disabled="!draft.trim() || sending">
            <AppIcon name="log-in" :size="18" />
          </BaseButton>
        </form>
        <p class="mt-1 text-xs text-fg-muted">Dica: <code>/r 1d20+3 Ataque</code> rola com nome. <code>2d20kh1</code> = vantagem. <code>3#1d20+3</code> = rola 3 vezes.</p>
      </div>
    </div>
  </FloatingPanel>
</template>

<script setup lang="ts">
import { nextTick, ref, useId, useTemplateRef, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import FloatingPanel from './FloatingPanel.vue'
import RollResultView from './RollResultView.vue'
import { messageTime, parseChatInput, ROLL_DICE } from '@/domain/dice'
import type { ChatMessage } from '@/types/play.types'
import type { BoardToken } from '@/types/table.types'
import type { QuickRoll } from '@/types/system.types'

const props = defineProps<{
  messages: ChatMessage[]
  myId: number | undefined
  /** Peças em nome das quais o usuário pode rolar. */
  rollers: BoardToken[]
  hasOlder: boolean
  loadingOlder: boolean
  sending: boolean
  /** Rolagens rápidas do sistema de RPG da mesa. */
  quickRolls: QuickRoll[]
}>()
const emit = defineEmits<{
  close: []
  'load-older': []
  send: [text: string]
  roll: [input: { formula: string; label?: string; tokenId?: number }]
}>()

const list = useTemplateRef<HTMLOListElement>('list')
const draft = ref('')
const rollAs = ref(0)
const asId = useId()
const inputId = useId()

function emitRoll(input: { formula: string; label?: string }) {
  emit('roll', rollAs.value ? { ...input, tokenId: rollAs.value } : input)
}

function submit() {
  const parsed = parseChatInput(draft.value)
  if (parsed.kind === 'text' && !parsed.text) return
  if (parsed.kind === 'roll') emitRoll({ formula: parsed.formula, label: parsed.label })
  else emit('send', parsed.text)
  draft.value = ''
}

/** Mensagem nova: rola até o fim (se o usuário já estava perto do fim). */
function scrollToEnd(force = false) {
  const el = list.value
  if (!el) return
  const nearEnd = el.scrollHeight - el.scrollTop - el.clientHeight < 120
  if (force || nearEnd) nextTick(() => el.scrollTo({ top: el.scrollHeight }))
}

const lastMessage = () => props.messages[props.messages.length - 1]
watch(
  () => lastMessage()?.id,
  (_last, previous) => scrollToEnd(previous === undefined || lastMessage()?.authorId === props.myId),
  { flush: 'post' },
)
watch(list, (el) => el && scrollToEnd(true))
// Quem rola some (saiu da mesa): volta para "Você"
watch(
  () => props.rollers,
  (rollers) => {
    if (rollAs.value && !rollers.some((t) => t.id === rollAs.value)) rollAs.value = 0
  },
)
</script>
