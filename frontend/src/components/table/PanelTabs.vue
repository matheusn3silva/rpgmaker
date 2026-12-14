<template>
  <!--
    Abas dentro de um painel da Mesa (Ficha: Atributos | Habilidades | Inventário; Mesa:
    Jogadores | Mesa). A aberta fica com o fundo azul suave e a borda azul, como na imagem
    de referência do autor (2026-12-13). Cada aba é um botão `role="tab"` com o id
    `{baseId}-{aba}`; o conteúdo fica num `role="tabpanel"` com o id `panelId`.
    `stacked`: o ícone em cima do nome, em letra menor (quatro abas cabem no painel estreito).
  -->
  <div class="flex gap-1" role="tablist" :aria-label="label">
    <button
      v-for="t in tabs"
      :id="`${baseId}-${t.id}`"
      :key="t.id"
      type="button"
      role="tab"
      class="flex min-w-0 flex-auto items-center justify-center rounded-lg border font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
      :class="[
        stacked ? 'flex-col gap-0.5 px-1 py-1.5 text-xs' : 'gap-1.5 px-2 py-2 text-sm',
        model === t.id ? 'border-accent/60 bg-accent-soft text-accent' : 'border-transparent text-fg-muted hover:bg-raised hover:text-fg',
      ]"
      :aria-selected="model === t.id"
      :aria-controls="panelId"
      :data-testid="`${testid}-${t.id}`"
      @click="model = t.id"
    >
      <AppIcon :name="t.icon" :size="stacked ? 17 : 15" class="shrink-0" />
      <span class="max-w-full truncate">{{ t.label }}</span>
    </button>
  </div>
</template>

<script setup lang="ts" generic="T extends string">
import AppIcon, { type IconName } from '@/components/ui/AppIcon.vue'

defineProps<{
  tabs: { id: T; label: string; icon: IconName }[]
  /** Nome do grupo de abas, para o leitor de tela. */
  label: string
  /** Prefixo dos ids das abas (`{baseId}-{aba}`). */
  baseId: string
  /** Id do `role="tabpanel"` com o conteúdo. */
  panelId: string
  /** Prefixo do `data-testid` de cada aba. */
  testid: string
  /** Ícone em cima do nome (muitas abas num painel estreito). */
  stacked?: boolean
}>()
const model = defineModel<T>({ required: true })
</script>
