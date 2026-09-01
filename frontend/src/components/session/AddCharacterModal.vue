<template>
  <div class="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" @click.self="$emit('close')">
    <div class="bg-slate-800 border border-slate-700 rounded-xl w-full max-w-sm max-h-[70vh] flex flex-col">
      <div class="flex items-center justify-between px-4 py-3 border-b border-slate-700">
        <h3 class="text-sm font-semibold text-slate-100">Adicionar personagem</h3>
        <button @click="$emit('close')" class="text-slate-400 hover:text-slate-100 w-6 h-6">✕</button>
      </div>

      <div class="overflow-y-auto p-3 flex-1">
        <p v-if="characters.length === 0" class="text-sm text-slate-500 text-center py-6">
          Todos os seus personagens já estão na sessão.
        </p>
        <button
          v-for="c in characters"
          :key="c.id"
          @click="$emit('select', c.id)"
          class="block w-full text-left px-3 py-2.5 rounded-lg text-sm mb-1 bg-slate-700/50 hover:bg-slate-700 text-slate-100"
        >
          {{ c.name }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { CharacterSummary } from '@/types/character.types'
defineProps<{ characters: CharacterSummary[] }>()
defineEmits<{ close: []; select: [characterId: number] }>()
</script>