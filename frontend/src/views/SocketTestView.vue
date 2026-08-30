<!-- views/SocketTestView.vue -->
<template>
  <AppLayout>
    <div class="max-w-md space-y-4">
      <h1 class="text-xl font-bold text-slate-100">Teste de WebSocket</h1>

      <p class="text-sm text-slate-400">
        Status: <span :class="connected ? 'text-green-400' : 'text-red-400'">
          {{ connected ? 'Conectado' : 'Desconectado' }}
        </span>
      </p>

      <p v-if="currentRole" class="text-sm text-slate-400">
        Papel na sessão: <span class="text-amber-400">{{ currentRole }}</span>
      </p>

      <p v-if="error" class="text-sm text-red-400">{{ error }}</p>

      <div class="flex gap-2">
        <button @click="connect" class="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white text-sm rounded-lg">
          Conectar
        </button>

        <input
          v-model.number="sessionIdInput"
          type="number"
          placeholder="ID da sessão"
          class="bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-100 w-32"
        />

        <button @click="enterSession(sessionIdInput)" class="px-4 py-2 border border-slate-600 text-slate-300 text-sm rounded-lg">
          Entrar na sessão
        </button>
      </div>

      <button @click="sendChatMessage(3, 'Oi pessoal')" class="px-4 py-2 border border-slate-600 text-slate-300 text-sm rounded-lg">
          Enviar mensagem
      </button>

      <button @click="rollDice(3, '1d20+5')" class="px-4 py-2 border border-slate-600 text-slate-300 text-sm rounded-lg">
          Rolar dado
      </button>
    </div>
  </AppLayout>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import AppLayout from '@/layouts/AppLayout.vue'
import { useSessionSocket } from '@/composables/useSessionSocket'

const { connect, enterSession, sendChatMessage, rollDice, connected, currentRole, error } = useSessionSocket()
const sessionIdInput = ref<number>()
</script>