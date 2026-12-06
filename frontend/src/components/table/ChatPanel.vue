<template>
  <!--
    Chat e dados da mesa. Fundo de madeira com as mensagens em "cartas" por cima
    (as rolagens se destacam); cada pessoa tem a sua cor (faixa e nome).
    Em cima: em nome de quem rolar. Embaixo: os dados (dá para minimizar) e a mensagem.
  -->
  <FloatingPanel
    title="Chat e dados"
    icon="message"
    body-class="flex flex-col overflow-hidden"
    dock="bottom-left"
    wood
    class="h-[62dvh] sm:h-[min(36rem,calc(100dvh-5.5rem))]"
    @close="$emit('close')"
  >
    <template #actions>
      <label class="sr-only" :for="asId">Rolar em nome de</label>
      <select
        :id="asId"
        v-model="rollAs"
        class="h-8 max-w-[9.5rem] cursor-pointer rounded-md border border-black/30 bg-surface px-1.5 text-sm text-fg focus:border-accent focus:outline-none"
        title="Em nome de quem rolar os dados"
        data-testid="roll-as"
      >
        <option :value="0">Você</option>
        <option v-for="t in rollers" :key="t.id" :value="t.id">{{ t.name }}</option>
      </select>
    </template>

    <div class="flex min-h-0 flex-1 flex-col">
      <!-- Mensagens -->
      <ol ref="list" class="-mx-1 min-h-0 flex-1 space-y-2 overflow-y-auto px-1 pb-2" aria-live="polite" aria-label="Mensagens da mesa">
        <li v-if="hasOlder" class="text-center">
          <button type="button" class="text-sm font-semibold text-wood-fg underline hover:text-wood-fg-muted" :disabled="loadingOlder" @click="$emit('load-older')">
            {{ loadingOlder ? 'Carregando…' : 'Ver mensagens anteriores' }}
          </button>
        </li>
        <li v-if="!messages.length" class="py-6 text-center text-sm text-wood-fg-muted">
          Nada por aqui ainda. Mande um oi ou role um dado!
        </li>
        <li
          v-for="m in messages"
          :key="m.id"
          class="rounded-lg border border-l-4 px-3 py-2 shadow-md"
          :class="[
            colorOf(m.authorId).border,
            m.roll ? 'border-line-strong bg-raised' : m.authorId === myId ? 'border-accent-bg/60 bg-accent-soft' : 'border-line bg-surface',
          ]"
          data-testid="chat-message"
        >
          <p class="mb-0.5 flex items-baseline gap-1.5 text-xs text-fg-muted">
            <span class="truncate font-semibold" :class="colorOf(m.authorId).text" data-testid="chat-author">{{ m.characterName ?? m.authorName }}</span>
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

      <div class="border-t border-black/30 pt-2">
        <!-- Dados (só eles aqui; dá para minimizar) -->
        <button
          type="button"
          class="mb-1.5 flex w-full items-center gap-1.5 rounded-md px-1 py-0.5 text-left text-xs font-semibold tracking-wide text-wood-fg-muted uppercase hover:text-wood-fg focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
          :aria-expanded="diceOpen"
          :aria-controls="diceId"
          data-testid="dice-toggle"
          @click="diceOpen = !diceOpen"
        >
          <AppIcon name="dice" :size="14" /> Dados
          <AppIcon :name="diceOpen ? 'chevron-down' : 'chevron-up'" :size="14" class="ml-auto" />
          <span class="sr-only">{{ diceOpen ? '(minimizar)' : '(mostrar)' }}</span>
        </button>
        <div v-show="diceOpen" :id="diceId" data-testid="dice-buttons">
          <div class="mb-2 flex flex-wrap items-center gap-1.5" role="group" aria-label="Dados">
            <button
              v-for="d in ROLL_DICE"
              :key="d"
              type="button"
              class="h-8 min-w-10 rounded-md border border-black/30 bg-black/15 px-2 text-sm font-bold text-wood-fg hover:bg-wood-active focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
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
              class="h-8 max-w-full truncate rounded-md border border-accent-bg/70 bg-black/20 px-2 text-sm font-semibold text-wood-fg hover:bg-wood-active focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
              :title="`${q.name}: ${q.formula}`"
              @click="emitRoll({ formula: q.formula, label: q.name })"
            >
              {{ q.name }}
            </button>
          </div>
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
            class="min-w-0 flex-1 rounded-md border border-black/30 bg-surface px-3 py-2 text-base text-fg placeholder:text-fg-muted focus:border-accent focus:outline-none"
          />
          <BaseButton type="submit" size="icon" aria-label="Enviar" :disabled="!draft.trim() || sending">
            <AppIcon name="log-in" :size="18" />
          </BaseButton>
        </form>
        <p class="mt-1 text-xs text-wood-fg-muted">Dica: <code>/r 1d20+3 Ataque</code> rola com nome. <code>2d20kh1</code> = vantagem. <code>3#1d20+3</code> = rola 3 vezes.</p>
      </div>
    </div>
  </FloatingPanel>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, useId, useTemplateRef, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import FloatingPanel from './FloatingPanel.vue'
import RollResultView from './RollResultView.vue'
import { chatColorOf, chatColors } from '@/domain/chat-colors'
import { messageTime, parseChatInput, ROLL_DICE } from '@/domain/dice'
import type { ChatMessage } from '@/types/play.types'
import type { BoardToken, TableMember } from '@/types/table.types'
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
  /** Membros da mesa: dão a cor de cada pessoa no chat. */
  members?: TableMember[]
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
const diceId = useId()

/** Cor de cada pessoa (Mestre em latão; jogadores na ordem da mesa). */
const colors = computed(() => chatColors(props.members ?? []))
const colorOf = (userId: number) => chatColorOf(colors.value, userId)

/** Dados abertos ou minimizados (fica salvo no aparelho). */
const DICE_KEY = 'rpgmaker.chat.dice'
const diceOpen = ref(localStorage.getItem(DICE_KEY) !== 'closed')
watch(diceOpen, (open) => localStorage.setItem(DICE_KEY, open ? 'open' : 'closed'))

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
