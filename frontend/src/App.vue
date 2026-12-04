<template>
  <!-- key: /characters/new e /characters/:id/edit usam a mesma tela; sem a key o Vue reaproveitaria o estado -->
  <RouterView :key="$route.path" />
  <AppToast />
</template>

<script setup lang="ts">
import AppToast from '@/components/ui/AppToast.vue'
</script>