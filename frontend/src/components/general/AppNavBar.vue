<template>
  <nav
    class="px-4 py-3 flex items-center justify-between"
    style="border-bottom: 1px solid var(--border);"
  >
    <RouterLink
      to="/characters"
      style="color: #f59e0b;"
      class="flex gap-2 items-center font-bold tracking-widest uppercase text-sm"
    >
      <img class="w-5" src="../../assets/images/logo.svg" alt="">
      <span>RPG Maker</span>
    </RouterLink>

    <div class="flex items-center gap-4">
      <span class="text-sm hidden sm:block" style="color: var(--text-faint);">
        {{ authStore.user?.name }}
      </span>

      <RouterLink to="/settings" class="text-sm transition-colors" style="color: var(--text-muted);">
        Configurações
      </RouterLink>

      <button
        @click="handleLogout"
        class="text-sm transition-colors hover:text-red-400"
        style="color: var(--text-muted);"
      >
        Desconectar
      </button>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'

const router = useRouter()
const authStore = useAuthStore()

async function handleLogout() {
  await authStore.logout()
  router.push('/login')
}
</script>