<template>
  <AppLayout>
    <div class="p-4 flex gap-4">
      <div>
        <h1 class="text-xl font-bold text-slate-100 mb-4">Mesa de RPG</h1>
        <GameBoard :rows="8" :cols="12" :tokens="sessionCharacters" @cell-click="handleCellClick" />
      </div>

      <div class="w-64">
        <h2 class="text-sm font-semibold text-slate-400 mb-2">Personagens na sessão</h2>
        <button v-for="token in sessionCharacters" :key="token.id"
          @click="canMoveToken(token) && (selectedTokenId = token.id)" :disabled="!canMoveToken(token)"
          class="block w-full text-left px-3 py-2 rounded-lg text-sm mb-1 transition-colors" :class="[
            selectedTokenId === token.id ? 'bg-amber-600 text-white' : 'bg-slate-800 text-slate-300',
            canMoveToken(token) ? 'hover:bg-slate-700' : 'opacity-40 cursor-not-allowed'
          ]">
          {{ token.characterName }}
        </button>
        <p v-if="selectedTokenId" class="text-xs text-slate-500 mt-2">
          Clique numa célula do tabuleiro pra posicionar
        </p>
        <p v-if="error" class="text-red-400 text-sm mt-2">{{ error }}</p>
      </div>
    </div>
  </AppLayout>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import AppLayout from '@/layouts/AppLayout.vue'
import GameBoard from '@/components/session/GameBoard.vue'
import { sessionsApi } from '@/api/sessions.api'
import { useSessionSocket } from '@/composables/useSessionSocket'
import { useAuthStore } from '@/stores/auth.store'
import type { SessionCharacterToken } from '@/types/session.types'

const route = useRoute()
const sessionId = Number(route.params.id)

const authStore = useAuthStore()
const { currentRole } = useSessionSocket()

const { connect, enterSession, disconnect, sessionCharacters, error } = useSessionSocket()
const selectedTokenId = ref<number | null>(null)

function canMoveToken(token: SessionCharacterToken) {
  return currentRole.value === 'MESTRE' || token.ownerId === authStore.user?.id
}

async function handleCellClick(x: number, y: number) {
  if (!selectedTokenId.value) return

  try {
    await sessionsApi.moveCharacter(sessionId, selectedTokenId.value, x, y)
  } catch {
    error.value = 'Você não tem permissão para mover este personagem.'
  } finally {
    selectedTokenId.value = null
  }
}

onMounted(async () => {
  const { data } = await sessionsApi.getCharacters(sessionId)
  sessionCharacters.value = data

  connect()
  enterSession(sessionId)
})

onUnmounted(() => {
  disconnect()
})
</script>