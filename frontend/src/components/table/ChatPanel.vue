<template>
  <!--
    Chat e dados da mesa, à direita (no celular, gaveta de baixo), no visual de referência
    (2026-12-13). Duas abas: Chat (todas as mensagens) e Dados (só as rolagens), com o
    risco azul embaixo da aberta. As duas listas ficam montadas, uma por cima da outra:
    trocar de aba não perde a rolagem de nenhuma. Cada pessoa tem a sua cor (avatar e
    nome). Embaixo, fixos: o campo da mensagem com o botão de enviar, os dados (dá para
    minimizar), as rolagens rápidas e em nome de quem rolar. As dicas de rolagem ficam no
    (i) do canto de cima.
  -->
  <TableDrawer
    title="Chat e dados"
    icon="message"
    side="right"
    layout-key="Chat e dados"
    hide-title
    body-class="flex flex-col overflow-hidden px-3 pt-2 pb-3"
    class="h-[62dvh] sm:h-full"
    @close="$emit('close')"
  >
    <template #actions>
      <div class="mr-auto -my-2 flex self-stretch" role="tablist" aria-label="Chat ou dados">
        <button
          v-for="t in TABS"
          :id="`${tabsId}-${t.id}`"
          :key="t.id"
          type="button"
          role="tab"
          class="relative flex items-center gap-1.5 px-3 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none focus-visible:ring-inset"
          :class="tab === t.id ? 'text-accent' : 'text-fg-muted hover:text-fg'"
          :aria-selected="tab === t.id"
          :aria-controls="`${tabsId}-${t.id}-list`"
          :data-testid="`chat-tab-${t.id}`"
          @click="tab = t.id"
        >
          <AppIcon :name="t.icon" :size="16" />
          {{ t.label }}
          <span v-if="tab === t.id" class="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-accent" aria-hidden="true" />
        </button>
      </div>
      <button
        type="button"
        class="flex size-8 shrink-0 items-center justify-center rounded-md transition-colors focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
        :class="tipsOpen ? 'bg-accent-soft text-accent' : 'text-fg-muted hover:bg-raised hover:text-fg'"
        :aria-expanded="tipsOpen"
        :aria-controls="tipsId"
        aria-label="Dicas de rolagem"
        data-tip="Dicas de rolagem"
        data-tip-end
        data-testid="chat-tips-toggle"
        @click="tipsOpen = !tipsOpen"
      >
        <AppIcon name="info" :size="17" />
      </button>
    </template>

    <!-- Dicas de rolagem (abre pelo (i) do canto de cima) -->
    <div v-if="tipsOpen" :id="tipsId" class="vtt-card mb-2 shrink-0 p-3 text-sm text-fg" data-testid="chat-tips">
      <p class="vtt-label mb-1.5">Dicas de rolagem</p>
      <ul class="space-y-1 text-fg-muted">
        <li><code class="text-fg">2d6+3</code> rola os dados.</li>
        <li><code class="text-fg">/r 1d20+3 Ataque</code> rola com nome.</li>
        <li><code class="text-fg">2d20kh1</code> = vantagem; <code class="text-fg">2d20kl1</code> = desvantagem.</li>
        <li><code class="text-fg">3#1d20+3</code> rola 3 vezes.</li>
      </ul>
    </div>

    <div class="flex min-h-0 flex-1 flex-col">
      <!-- As duas listas ficam montadas (a escondida fica invisível, sem perder a rolagem) -->
      <div class="relative min-h-0 flex-1">
        <ol
          :id="`${tabsId}-chat-list`"
          ref="list"
          class="absolute inset-0 space-y-3.5 overflow-y-auto pt-1 pr-1 pb-2"
          :class="tab !== 'chat' && 'invisible'"
          role="tabpanel"
          :aria-labelledby="`${tabsId}-chat`"
          :aria-hidden="tab !== 'chat' || undefined"
          aria-live="polite"
          aria-label="Mensagens da mesa"
          data-testid="chat-list"
        >
          <li v-if="hasOlder" class="text-center">
            <button type="button" class="text-sm font-semibold text-accent underline hover:text-fg" :disabled="loadingOlder" @click="$emit('load-older')">
              {{ loadingOlder ? 'Carregando…' : 'Ver mensagens anteriores' }}
            </button>
          </li>
          <li v-if="!messages.length" class="py-6 text-center text-sm text-fg-muted">
            Nada por aqui ainda. Mande um oi ou role um dado!
          </li>
          <ChatMessageCard v-for="m in messages" :key="m.id" :message="m" :color="colorOf(m.authorId)" />
        </ol>

        <ol
          :id="`${tabsId}-dice-list`"
          ref="rollList"
          class="absolute inset-0 space-y-3.5 overflow-y-auto pt-1 pr-1 pb-2"
          :class="tab !== 'dice' && 'invisible'"
          role="tabpanel"
          :aria-labelledby="`${tabsId}-dice`"
          :aria-hidden="tab !== 'dice' || undefined"
          aria-label="Rolagens da mesa"
          data-testid="roll-list"
        >
          <li v-if="hasOlder" class="text-center">
            <button type="button" class="text-sm font-semibold text-accent underline hover:text-fg" :disabled="loadingOlder" @click="$emit('load-older')">
              {{ loadingOlder ? 'Carregando…' : 'Ver rolagens anteriores' }}
            </button>
          </li>
          <li v-if="!rolls.length" class="py-6 text-center text-sm text-fg-muted">
            Nenhuma rolagem ainda. Toque num dado aqui embaixo para rolar.
          </li>
          <ChatMessageCard v-for="m in rolls" :key="m.id" :message="m" :color="colorOf(m.authorId)" />
        </ol>
      </div>

      <div class="border-t border-line pt-3" data-testid="chat-footer">
        <form class="flex gap-2" @submit.prevent="submit">
          <label class="sr-only" :for="inputId">Mensagem ou rolagem</label>
          <input
            :id="inputId"
            v-model="draft"
            type="text"
            maxlength="500"
            autocomplete="off"
            placeholder="Mensagem…"
            class="min-w-0 flex-1 rounded-lg border border-line bg-raised px-3 py-2 text-base text-fg placeholder:text-fg-muted focus:border-accent focus:outline-none sm:text-sm"
          />
          <button
            type="submit"
            class="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent-bg text-on-accent transition-colors hover:bg-accent-bg-hover focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none disabled:opacity-50"
            aria-label="Enviar"
            :disabled="!draft.trim() || sending"
          >
            <AppIcon name="send" :size="18" />
          </button>
        </form>

        <!-- Dados (dá para minimizar) -->
        <div v-show="diceOpen" :id="diceId" class="mt-2" data-testid="dice-buttons">
          <!-- Uma linha só (sem o d6, pedido do autor: ele continua na bandeja Dados e pela fórmula) -->
          <div class="grid grid-cols-6 gap-1.5" role="group" aria-label="Dados">
            <button
              v-for="d in CHAT_DICE"
              :key="d"
              type="button"
              class="h-9 min-w-0 rounded-lg border border-line bg-raised text-sm font-bold text-fg transition-colors hover:border-accent hover:text-accent focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
              :aria-label="`Rolar 1d${d}`"
              :data-tip="`Rolar 1d${d}`"
              @click="emitRoll({ formula: `1d${d}` })"
            >
              d{{ d }}
            </button>
          </div>

          <!-- Rolagens rápidas do sistema da mesa (ex.: "Sanidade 1d100") -->
          <div v-if="quickRolls.length" class="mt-2 flex flex-wrap gap-1.5" aria-label="Rolagens do sistema" role="group">
            <button
              v-for="(q, i) in quickRolls"
              :key="i"
              type="button"
              class="h-8 max-w-full truncate rounded-lg border border-accent/50 bg-accent-soft px-2.5 text-sm font-semibold text-accent hover:border-accent focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
              :data-tip="`${q.name}: ${q.formula}`"
              @click="emitRoll({ formula: q.formula, label: q.name })"
            >
              {{ q.name }}
            </button>
          </div>
        </div>

        <!-- Em nome de quem rolar e o botão de minimizar os dados -->
        <div class="mt-2 flex items-center gap-2 text-xs text-fg-muted">
          <label class="shrink-0 font-semibold" :for="asId">Rolar como</label>
          <select
            :id="asId"
            v-model="rollAs"
            class="h-7 max-w-[9rem] min-w-0 cursor-pointer rounded-md border border-line bg-raised px-1.5 text-sm text-fg focus:border-accent focus:outline-none"
            title="Em nome de quem rolar os dados"
            data-testid="roll-as"
          >
            <option :value="0">Você</option>
            <option v-for="t in rollers" :key="t.id" :value="t.id">{{ t.name }}</option>
          </select>
          <button
            type="button"
            class="ml-auto flex shrink-0 items-center gap-1 rounded-md px-1 py-0.5 font-semibold hover:text-fg focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
            :aria-expanded="diceOpen"
            :aria-controls="diceId"
            data-testid="dice-toggle"
            @click="diceOpen = !diceOpen"
          >
            <AppIcon name="dice" :size="14" />
            {{ diceOpen ? 'Esconder dados' : 'Mostrar dados' }}
            <AppIcon :name="diceOpen ? 'chevron-down' : 'chevron-up'" :size="14" />
          </button>
        </div>
      </div>
    </div>
  </TableDrawer>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, useId, useTemplateRef, watch } from 'vue'
import AppIcon, { type IconName } from '@/components/ui/AppIcon.vue'
import TableDrawer from './TableDrawer.vue'
import ChatMessageCard from './ChatMessageCard.vue'
import { chatColorOf, chatColors } from '@/domain/chat-colors'
import { CHAT_DICE, parseChatInput } from '@/domain/dice'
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

type ChatTab = 'chat' | 'dice'
const TABS: { id: ChatTab; label: string; icon: IconName }[] = [
  { id: 'chat', label: 'Chat', icon: 'message' },
  { id: 'dice', label: 'Dados', icon: 'dice' },
]
const tab = ref<ChatTab>('chat')
const tabsId = useId()
/** Aba Dados: só as rolagens, na ordem do chat. */
const rolls = computed(() => props.messages.filter((m) => m.roll))

const list = useTemplateRef<HTMLOListElement>('list')
const rollList = useTemplateRef<HTMLOListElement>('rollList')
const draft = ref('')
const rollAs = ref(0)
const asId = useId()
const inputId = useId()
const diceId = useId()
const tipsId = useId()
/** Dicas de rolagem abertas (o (i) do canto de cima). */
const tipsOpen = ref(false)

/** Cor de cada pessoa (Mestre em dourado; jogadores na ordem da mesa). */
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

/** Mensagem nova: rola as duas listas até o fim (cada uma, se já estava perto do fim). */
function scrollToEnd(force = false) {
  for (const el of [list.value, rollList.value]) {
    if (!el) continue
    const nearEnd = el.scrollHeight - el.scrollTop - el.clientHeight < 120
    if (force || nearEnd) nextTick(() => el.scrollTo({ top: el.scrollHeight }))
  }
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
