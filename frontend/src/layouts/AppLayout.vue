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
        <!-- Cada menu com o ícone na cor dele (domain/sections.ts); o aberto, com o fundo e o risco nessa cor -->
        <RouterLink
          v-for="key in NAV_SECTIONS"
          :key="key"
          :to="SECTIONS[key].path"
          :data-section="key"
          :class="[navItem, key === section ? navActive : navIdle]"
          :aria-current="key === section ? 'page' : undefined"
        >
          <AppIcon :name="SECTIONS[key].icon" :size="18" class="text-section" />
          {{ SECTIONS[key].label }}
        </RouterLink>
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

    <!-- Conteúdo de cada tela, sobre o "tabuleiro" (com o fundo animado atrás, se ligado: runas, dados e mapas; a Mesa não tem) -->
    <main v-else class="board min-h-screen min-w-0 flex-1" :data-section="section ?? undefined">
      <RpgBackdrop v-if="backdropStore.enabled" class="fixed inset-y-0 right-0 left-0 md:left-64" />
      <div class="relative mx-auto px-3 py-5 sm:px-6 sm:py-8 lg:px-10" :class="gallery ? 'max-w-[80.75rem]' : wide ? 'max-w-none' : 'max-w-4xl'">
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
import AppIcon from '@/components/ui/AppIcon.vue'
import AppWordmark from '@/components/ui/AppWordmark.vue'
import RpgBackdrop from '@/components/ui/RpgBackdrop.vue'
import { useBackdropStore } from '@/stores/backdrop.store'
import { NAV_SECTIONS, SECTIONS, sectionForPath } from '@/domain/sections'

/**
 * `wide`: telas de grade ocupam toda a largura do tabuleiro.
 * `gallery`: galerias de cartões (Personagens, NPCs, Bestiário): no máximo 4 cartões de 18rem
 *   por linha (75.75rem) + as margens (5rem), centralizadas; em telas grandes o cartão para de crescer.
 * `immersive`: tela cheia (Mesa); o menu vira uma gaveta aberta pelo `openMenu` do slot.
 */
defineProps<{ wide?: boolean; gallery?: boolean; immersive?: boolean }>()

defineSlots<{ default(props: { openMenu: () => void }): unknown }>()


const navItem =
  'flex items-center gap-3 rounded-md px-3 py-2.5 font-display text-sm font-semibold tracking-wide transition-colors ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-bg'
const navIdle = 'text-wood-fg-muted hover:bg-wood-active hover:text-wood-fg'
// Aberto: o fundo e o risco da esquerda na cor do menu (o texto continua na cor do menu lateral)
const navActive = 'bg-section/15 text-wood-fg shadow-[inset_3px_0_0_var(--c-section)]'
const woodIconButton =
  'rounded-md p-2 text-wood-fg hover:bg-wood-active focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-bg'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const themeStore = useThemeStore()
const backdropStore = useBackdropStore()

const menuOpen = ref(false)
function openMenu() {
  menuOpen.value = true
}
const isDark = computed(() => themeStore.isDark)
const themeLabel = computed(() => (isDark.value ? 'Mudar para o tema claro' : 'Mudar para o tema escuro'))

/** O menu da página aberta (pinta o item do menu e os detalhes da página na cor dele) */
const section = computed(() => sectionForPath(route.path))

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
