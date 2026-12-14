<template>
  <!-- Qual personagem o painel mostra (só os que você controla; o Mestre vê todos) -->
  <div class="mb-4">
    <div v-if="options.length > 1">
      <label :for="id" class="vtt-label mb-1.5 block">Personagem</label>
      <select :id="id" v-model="model" :class="[fieldClasses, 'cursor-pointer border-line']">
        <option v-for="t in options" :key="t.id" :value="t.id">{{ t.name }}</option>
      </select>
    </div>
    <p v-else-if="!options.length" class="text-sm text-fg-muted">
      Nenhum personagem seu no tabuleiro. Coloque um pelo painel <strong class="text-fg">Peças</strong>.
    </p>
  </div>
</template>

<script setup lang="ts">
import { useId } from 'vue'
import { fieldClasses } from '@/components/ui/field-classes'
import type { BoardToken } from '@/types/table.types'

defineProps<{ options: BoardToken[] }>()
const model = defineModel<number | null>({ required: true })
const id = useId()
</script>
