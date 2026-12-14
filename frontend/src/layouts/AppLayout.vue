<template>
  <div :class="immersive ? 'h-dvh overflow-hidden' : 'min-h-screen md:flex'">
    <!-- Celular: barra superior (lisa no Claro e no Escuro; de madeira no Roxo e nas madeiras) com o botão do menu (a Mesa em tela cheia tem o próprio botão) -->
    <header v-if="!immersive" class="wood sticky top-0 z-40 flex items-center gap-2 px-2 py-2 shadow-md md:hidden">
      <button
        type="button"
        class="rounded-md p-2 text-wood-fg hover:bg-wood-active focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-bg"
        aria-label="Abrir menu"
        aria-controls="app-sidebar"
        :aria-expanded="menuOpen"
        @click="menuOpen = true"
      >
        <AppIcon name="menu" :size="22" />
      </button>
      <RouterLink to="/characters" class="mr-auto rounded-md">
        <AppWordmark tone="wood" />
      </RouterLink>
      <button type="button" :class="woodIconButton" :aria-label="themeLabel" :title="themeLabel" @click="toggleTheme">
        <AppIcon :name="isDark ? 'sun' : 'moon'" />
      </button>
    </header>

    <!-- Celular: fundo escuro atrás do menu aberto -->
    <Transition name="fade">
      <div v-if="menuOpen" class="fixed inset-0 z-40 bg-black/55" :class="!immersive && 'md:hidden'" aria-hidden="true" @click="menuOpen = false" />
    </Transition>

    <!-- Menu lateral (`.wood`: liso no Claro e no Escuro, de madeira no Roxo e nas madeiras). No celular vira uma gaveta. -->
    <aside
      id="app-sidebar"
      class="wood fixed inset-y-0 left-0 z-50 flex w-64 flex-col shadow-2xl transition-transform duration-200"
      :class="[
        menuOpen ? 'translate-x-0' : '-translate-x-full',
        !immersive && 'md:sticky md:top-0 md:z-auto md:h-dvh md:shrink-0 md:translate-x-0 md:shadow-[inset_-1px_0_0_var(--wood-edge)]',
      ]"
      aria-label="Menu principal"
    >
      <div class="flex items-center gap-2 px-4 pt-5 pb-4">
        <RouterLink to="/characters" class="mr-auto rounded-md">
          <AppWordmark tone="wood" />
        </RouterLink>
        <button type="button" :class="[woodIconButton, !immersive && 'md:hidden']" aria-label="Fechar menu" @click="menuOpen = false">
          <AppIcon name="x" />
        </button>
      </div>

      <nav class="flex-1 space-y-1 overflow-y-auto px-3 py-2">
        <template v-for="item in NAV" :key="item.label">
          <RouterLink
            v-if="item.to"
            :to="item.to"
            :class="[navItem, isActive(item.to) ? navActive : navIdle]"
            :aria-current="isActive(item.to) ? 'page' : undefined"
          >
            <AppIcon :name="item.icon" :size="18" />
            {{ item.label }}
          </RouterLink>
          <!-- Item ainda não disponível: visível, mas sem link (texto continua legível) -->
          <span v-else :class="[navItem, navIdle, 'cursor-default hover:bg-transparent']" aria-disabled="true">
            <AppIcon :name="item.icon" :size="18" />
            {{ item.label }}
            <span class="ml-auto rounded bg-wood-active px-1.5 py-0.5 font-sans text-[0.7rem] font-semibold tracking-normal text-wood-fg">
              Em breve
            </span>
          </span>
        </template>
      </nav>

      <div class="border-t border-wood-line px-3 py-3">
        <p class="truncate px-3 pb-2 text-sm text-wood-fg-muted">{{ authStore.user?.name }}</p>
        <button type="button" :class="[navItem, navIdle, 'w-full']" @click="toggleTheme">
          <AppIcon :name="isDark ? 'sun' : 'moon'" :size="18" />
          {{ isDark ? 'Tema claro' : 'Tema escuro' }}
        </button>
        <button type="button" :class="[navItem, navIdle, 'w-full']" @click="handleLogout">
          <AppIcon name="logout" :size="18" />
          Sair
        </button>
      </div>
    </aside>

    <!-- Mesa em tela cheia: a tela inteira é do tabuleiro; o menu abre pelo botão dela -->
    <main v-if="immersive" class="fixed inset-0">
      <slot :open-menu="openMenu" />
    </main>

    <!-- Conteúdo de cada tela, sobre o "tabuleiro" -->
    <main v-else class="board min-h-screen min-w-0 flex-1">
      <div class="mx-auto px-3 py-5 sm:px-6 sm:py-8 lg:px-10" :class="gallery ? 'max-w-[80.75rem]' : wide ? 'max-w-none' : 'max-w-4xl'">
        <slot :open-menu="openMenu" />
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'
import { useThemeStore } from '@/stores/theme.store'
import AppIcon, { type IconName } from '@/components/ui/AppIcon.vue'
import AppWordmark from '@/components/ui/AppWordmark.vue'

/**
 * `wide`: telas de grade ocupam toda a largura do tabuleiro.
 * `gallery`: galerias de cartões (Personagens, NPCs, Bestiário): no máximo 4 cartões de 18rem
 *   por linha (75.75rem) + as margens (5rem), centralizadas; em telas grandes o cartão para de crescer.
 * `immersive`: tela cheia (Mesa); o menu vira uma gaveta aberta pelo `openMenu` do slot.
 */
defineProps<{ wide?: boolean; gallery?: boolean; immersive?: boolean }>()

defineSlots<{ default(props: { openMenu: () => void }): unknown }>()

/** Itens do menu. Sem `to` = ainda não disponível (aparece com "Em breve"). */
const NAV: { label: string; icon: IconName; to?: string }[] = [
  { label: 'Personagens', icon: 'users', to: '/characters' },
  { label: 'Mesas', icon: 'board', to: '/tables' },
  { label: 'Mundos', icon: 'globe', to: '/worlds' },
  { label: 'Sistemas', icon: 'library', to: '/systems' },
  { label: 'Classes', icon: 'swords', to: '/classes' },
  { label: 'NPCs', icon: 'mask', to: '/npcs' },
  { label: 'Bestiário', icon: 'skull', to: '/bestiary' },
  { label: 'Tutorial', icon: 'book', to: '/tutorial' },
  { label: 'Configurações', icon: 'settings', to: '/settings' },
]

const navItem =
  'flex items-center gap-3 rounded-md px-3 py-2.5 font-display text-sm font-semibold tracking-wide transition-colors ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-bg'
const navIdle = 'text-wood-fg-muted hover:bg-wood-active hover:text-wood-fg'
// Ativo: no Claro e no Escuro, o texto e o ícone em azul (como os menus da Mesa)
const navActive = 'bg-wood-active text-[var(--wood-on-active)] shadow-[inset_3px_0_0_var(--c-accent-bg)]'
const woodIconButton =
  'rounded-md p-2 text-wood-fg hover:bg-wood-active focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-bg'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const themeStore = useThemeStore()

const menuOpen = ref(false)
function openMenu() {
  menuOpen.value = true
}
const isDark = computed(() => themeStore.isDark)
const themeLabel = computed(() => (isDark.value ? 'Mudar para o tema claro' : 'Mudar para o tema escuro'))

function isActive(path: string) {
  return route.path.startsWith(path)
}

function toggleTheme() {
  themeStore.toggle()
}

async function handleLogout() {
  await authStore.logout()
  router.push('/login')
}

// A gaveta fecha ao navegar e com Esc
watch(() => route.fullPath, () => (menuOpen.value = false))
function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') menuOpen.value = false
}
onMounted(() => document.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown))
</script>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
