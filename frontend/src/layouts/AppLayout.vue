<template>
  <div class="min-h-screen bg-page text-fg transition-colors duration-200">
    <nav class="sticky top-0 z-40 border-b border-line bg-page/85 backdrop-blur">
      <div class="mx-auto flex max-w-4xl items-center gap-2 px-4 py-2.5">
        <RouterLink to="/characters" class="mr-auto rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60">
          <AppWordmark />
        </RouterLink>

        <RouterLink
          v-for="link in LINKS"
          :key="link.to"
          :to="link.to"
          class="hidden sm:inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm transition-colors"
          :class="isActive(link.to) ? 'text-fg bg-raised' : 'text-fg-muted hover:text-fg'"
        >
          <AppIcon :name="link.icon" :size="16" />
          {{ link.label }}
        </RouterLink>

        <span class="hidden md:block mx-2 h-5 w-px bg-line" aria-hidden="true" />
        <span class="hidden md:block text-sm text-fg-faint max-w-40 truncate">{{ authStore.user?.name }}</span>

        <ThemeToggle />
        <BaseButton
          variant="ghost"
          size="icon"
          to="/settings"
          class="sm:hidden"
          aria-label="Configurações"
        >
          <AppIcon name="settings" />
        </BaseButton>
        <BaseButton variant="danger-ghost" size="icon" aria-label="Desconectar" title="Desconectar" @click="handleLogout">
          <AppIcon name="logout" />
        </BaseButton>
      </div>
    </nav>

    <main class="mx-auto max-w-4xl px-4 py-6 sm:py-8">
      <slot />
    </main>
  </div>
</template>

<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'
import AppIcon, { type IconName } from '@/components/ui/AppIcon.vue'
import AppWordmark from '@/components/ui/AppWordmark.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import ThemeToggle from '@/components/ui/ThemeToggle.vue'

const LINKS: { to: string; label: string; icon: IconName }[] = [
  { to: '/characters', label: 'Personagens', icon: 'users' },
  { to: '/settings', label: 'Configurações', icon: 'settings' },
]

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

function isActive(path: string) {
  return route.path.startsWith(path)
}

async function handleLogout() {
  await authStore.logout()
  router.push('/login')
}
</script>
