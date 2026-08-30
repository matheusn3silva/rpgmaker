<template>
  <AppLayout>
    <div class="p-4">
      <h1 class="text-xl font-bold text-slate-100 mb-4">Mesa de RPG</h1>
      <GameBoard :rows="8" :cols="12" />
    </div>
  </AppLayout>
</template>

<script setup lang="ts">
import AppLayout from '@/layouts/AppLayout.vue'
import GameBoard from '@/components/session/GameBoard.vue'
</script>