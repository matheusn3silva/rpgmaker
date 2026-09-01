<template>
  <div class="flex flex-col h-80 w-80 max-w-full">
    <div ref="scrollRef" class="flex-1 overflow-y-auto overflow-x-hidden space-y-2 pr-1 custom-scrollbar">
      <div v-if="messages.length === 0" class="text-xs text-slate-500 text-center py-4">
        Nenhuma mensagem ainda.
      </div>

      <div v-for="(msg, i) in messages" :key="`${msg.timestamp}-${i}`" class="text-sm break-words whitespace-pre-wrap">
        <template v-if="msg.type === 'message'">
          <span class="font-medium" :style="{ color: playerColor(msg.userId) }">
            {{ msg.userName }}:
          </span>
          <span class="text-slate-200 ml-1">{{ msg.text }}</span>
        </template>

        <template v-else-if="msg.type === 'roll' && !msg.repeated">
          <div class="my-1.5 p-2 rounded-lg bg-slate-800/80 border border-amber-500/40 shadow-sm">
            <div class="flex items-center justify-between text-xs mb-1.5">
              <span class="font-medium" :style="{ color: playerColor(msg.userId) }">
                {{ msg.userName }}
              </span>
              <span
                class="text-slate-400 text-[11px] font-mono bg-slate-900/60 px-1.5 py-0.5 rounded border border-slate-700/50">
                🎲 {{ msg.notation }}
              </span>
            </div>

            <div class="flex items-center justify-between">
              <span class="text-slate-400 text-xs font-mono">
                [{{ msg.rolls?.join(', ') }}]
              </span>
              <span
                class="px-2 py-0.5 bg-amber-500/20 text-amber-300 font-bold text-sm rounded border border-amber-500/50 shadow-sm">
                {{ msg.total }}
              </span>
            </div>
          </div>
        </template>

        <template v-else-if="msg.type === 'roll' && msg.repeated">
          <div class="my-1.5 p-2 rounded-lg bg-slate-800/80 border border-amber-500/40 shadow-sm">
            <div class="flex items-center justify-between text-xs mb-1.5">
              <span :style="{ color: playerColor(msg.userId) }" class="font-medium">{{ msg.userName }}:</span>
              <span
                class="text-slate-400 text-[11px] font-mono bg-slate-900/60 px-1.5 py-0.5 rounded border border-slate-700/50">
                🎲 {{ msg.notation }}
              </span>
            </div>

            <div class="flex flex-wrap gap-1.5 items-center">
              <span class="text-slate-400 text-xs mr-1">Resultados:</span>
              <span v-for="(r, idx) in msg.results" :key="idx"
                class="px-2 py-0.5 bg-amber-500/20 text-amber-300 font-bold text-sm rounded border border-amber-500/50 shadow-sm">
                {{ r.total }}
              </span>
            </div>
          </div>
        </template>
      </div>
    </div>

    <form @submit.prevent="handleSubmit" class="flex gap-2 pt-2 border-t border-slate-700/80 mt-2 shrink-0">
      <input v-model="input" type="text" placeholder="Mensagem ou 1d20+5..." class="flex-1 bg-slate-700 border border-slate-600 rounded-lg px-3 py-1.5 text-sm text-slate-100
               focus:outline-none focus:border-amber-500 min-w-0" />
      <button type="submit" :disabled="!input.trim()" class="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 disabled:opacity-40 disabled:cursor-not-allowed
               text-white text-sm rounded-lg shrink-0 font-medium">
        Enviar
      </button>
    </form>
  </div>
</template>

<script setup lang="ts">
import { ref, nextTick, watch } from 'vue'
import { useSessionSocket } from '@/composables/useSessionSocket'
import { playerColor } from '@/utils/playerColors'

const props = defineProps<{ sessionId: number }>()

const { messages, sendChatMessage, rollDice } = useSessionSocket()
const input = ref('')
const scrollRef = ref<HTMLDivElement>()

const DICE_PATTERN = /^\d+#?d\d+([+-]\d+)?$/i

function handleSubmit() {
  const text = input.value.trim()
  if (!text) return

  if (DICE_PATTERN.test(text)) {
    rollDice(props.sessionId, text)
  } else {
    sendChatMessage(props.sessionId, text)
  }

  input.value = ''
}

watch(
  messages,
  async () => {
    await nextTick()
    if (scrollRef.value) {
      scrollRef.value.scrollTop = scrollRef.value.scrollHeight
    }
  },
  { deep: true }
)
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 5px;
}

.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}

.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(148, 163, 184, 0.3);
  border-radius: 4px;
}

.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: rgba(148, 163, 184, 0.5);
}
</style>