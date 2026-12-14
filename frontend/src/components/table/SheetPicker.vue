<template>
  <!--
    Qual peça a Ficha mostra. Em cima, as peças que você controla (os seus personagens; o
    Mestre, todas, com a ficha da criatura e do NPC); embaixo, as outras peças que você vê
    (criaturas, NPCs e os personagens dos outros), que abrem só a aba Combate (2026-12-13).
  -->
  <div class="mb-4">
    <div v-if="options.length + others.length > 1 || (model === null && others.length)">
      <label :for="id" class="vtt-label mb-1.5 block">Peça</label>
      <select :id="id" v-model="model" :class="[fieldClasses, 'cursor-pointer border-line']" data-testid="sheet-picker">
        <option v-if="model === null" :value="null" disabled>Escolha uma peça</option>
        <optgroup v-if="options.length" label="Fichas">
          <option v-for="t in options" :key="t.id" :value="t.id">{{ t.name }}</option>
        </optgroup>
        <optgroup v-if="others.length" label="Outras peças (só o Combate)">
          <option v-for="t in others" :key="t.id" :value="t.id">{{ t.name }}</option>
        </optgroup>
      </select>
    </div>
    <p v-if="!options.length" class="text-sm text-fg-muted" :class="others.length > 0 && 'mt-1.5'">
      Nenhuma peça sua no tabuleiro. Coloque um personagem pelo painel <strong class="text-fg">Peças</strong>.
    </p>
  </div>
</template>

<script setup lang="ts">
import { useId } from 'vue'
import { fieldClasses } from '@/components/ui/field-classes'
import type { BoardToken } from '@/types/table.types'

withDefaults(defineProps<{ options: BoardToken[]; others?: BoardToken[] }>(), { others: () => [] })
const model = defineModel<number | null>({ required: true })
const id = useId()
</script>
