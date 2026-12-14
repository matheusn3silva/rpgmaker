<template>
  <!--
    Grade das galerias (Personagens, NPCs e Bestiário): as colunas seguem a largura da lista
    (@container), não a da tela, porque o menu lateral aparece no meio do caminho. 2 por linha
    no celular, 3 no tablet e 4 no computador; com a página em `AppLayout gallery`, o cartão
    fica entre ~11 e 18rem (pedido do autor em 2026-12-14).
  -->
  <div class="@container">
    <ul class="grid grid-cols-2 gap-3 sm:gap-4 @xl:grid-cols-3 @4xl:grid-cols-4 lg:gap-5" :data-testid="testid">
      <slot />
    </ul>
  </div>
</template>

<script setup lang="ts">
defineProps<{ testid?: string }>()
</script>
