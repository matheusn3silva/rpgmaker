import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'
import { savePendingRedirect, takePendingRedirect } from '@/domain/pending-redirect'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),

  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/auth/LoginView.vue'),
      meta: { requiresAuth: false }
    },
    {
      path: '/register',
      name: 'register',
      component: () => import('@/views/auth/RegisterView.vue'),
      meta: { requiresAuth: false }
    },
    {
      path: '/forgot-password',
      name: 'forgot-password',
      component: () => import('@/views/auth/ForgotPasswordView.vue'),
      meta: { requiresAuth: false }
    },
    {
      path: '/verify-email',
      name: 'verify-email',
      component: () => import('@/views/auth/VerifyEmailView.vue'),
      meta: { requiresAuth: false }
    },
    {
      path: '/reset-password',
      name: 'reset-password',
      component: () => import('@/views/auth/ResetPasswordView.vue'),
      meta: { requiresAuth: false }
    },

    // ── Protected routes (logged-in user only) ─────────────
    {
      path: '/characters',
      name: 'characters',
      component: () => import('@/views/characters/CharacterListView.vue'),
      meta: { requiresAuth: true }
    },
    {
      path: '/characters/:id',
      name: 'character-details',
      component: () => import('@/views/characters/CharacterDetailsView.vue'),
      meta: { requiresAuth: true }
    },
    {
      path: '/characters/:id/edit',
      name: 'character-edit',
      component: () => import('@/views/characters/CharacterEditView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/characters/new',
      name: 'character-new',
      component: () => import('@/views/characters/CharacterEditView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/tables',
      name: 'tables',
      component: () => import('@/views/tables/TableListView.vue'),
      meta: { requiresAuth: true }
    },
    {
      path: '/tables/:id',
      name: 'table',
      component: () => import('@/views/tables/TableView.vue'),
      meta: { requiresAuth: true }
    },
    {
      // Link de convite: entra na mesa e redireciona (sem login, passa pelo login antes)
      path: '/join/:code',
      name: 'table-join',
      component: () => import('@/views/tables/TableJoinView.vue'),
      meta: { requiresAuth: true }
    },
    {
      path: '/worlds',
      name: 'worlds',
      component: () => import('@/views/worlds/WorldListView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/worlds/new',
      name: 'world-new',
      component: () => import('@/views/worlds/WorldEditView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/worlds/:id',
      name: 'world-details',
      component: () => import('@/views/worlds/WorldDetailView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/worlds/:id/edit',
      name: 'world-edit',
      component: () => import('@/views/worlds/WorldEditView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/systems',
      name: 'systems',
      component: () => import('@/views/systems/SystemListView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/systems/new',
      name: 'system-new',
      component: () => import('@/views/systems/SystemEditView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/systems/:id',
      name: 'system-details',
      component: () => import('@/views/systems/SystemDetailView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/systems/:id/edit',
      name: 'system-edit',
      component: () => import('@/views/systems/SystemEditView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/bestiary',
      name: 'bestiary',
      component: () => import('@/views/bestiary/BestiaryView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/bestiary/new',
      name: 'creature-new',
      component: () => import('@/views/bestiary/CreatureEditView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/bestiary/:id',
      name: 'creature-edit',
      component: () => import('@/views/bestiary/CreatureEditView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/npcs',
      name: 'npcs',
      component: () => import('@/views/npcs/NpcListView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/npcs/new',
      name: 'npc-new',
      component: () => import('@/views/npcs/NpcEditView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/npcs/:id',
      name: 'npc-edit',
      component: () => import('@/views/npcs/NpcEditView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/classes',
      name: 'classes',
      component: () => import('@/views/classes/ClassListView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/classes/new',
      name: 'class-new',
      component: () => import('@/views/classes/ClassEditView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/classes/:id',
      name: 'class-edit',
      component: () => import('@/views/classes/ClassEditView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/tutorial',
      name: 'tutorial',
      component: () => import('@/views/TutorialView.vue'),
      meta: { requiresAuth: true }
    },
    {
      path: '/settings',
      name: 'settings',
      component: () => import('@/views/settings/AccountSettingsView.vue'),
      meta: { requiresAuth: true }
    },

    // ── Redirects ─────────────────────────────────
    {
      path: '/',
      redirect: '/characters'
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/login'
    }
  ],
})

// ── Navigation Guard global ───────────────────────────────
router.beforeEach(async (to) => {

  const authStore = useAuthStore()

  // Only call fetchMe if we don't already have the user.
  if (!authStore.user) {
    await authStore.fetchMe()
  }

  const isAuth = authStore.isAuthenticated
  const allowedWhenAuth = ['/verify-email', '/reset-password']

  // Logado: se havia uma página esperando (ex.: convite aberto antes do cadastro/Google), vai para ela
  if (isAuth && !allowedWhenAuth.includes(to.path)) {
    const pending = takePendingRedirect(localStorage, Date.now())
    if (pending && pending !== to.fullPath) return pending
  }

  if (!to.meta.requiresAuth && isAuth) {
    
    if (!allowedWhenAuth.includes(to.path)) {
      return { name: 'characters' }
    }
  }

  if (to.meta.requiresAuth && !isAuth) {
    savePendingRedirect(localStorage, to.fullPath, Date.now())
    return {
      name: 'login',
      query: { redirect: to.fullPath }
    }
  }

  return true
})

export default router