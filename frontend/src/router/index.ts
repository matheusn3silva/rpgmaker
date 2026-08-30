import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'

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
      path: '/settings',
      name: 'settings',
      component: () => import('@/views/settings/AccountSettingsView.vue'),
      meta: { requiresAuth: true }
    },
    {
      path: '/socket-test',
      name: 'socket-test',
      component: () => import('@/views/SocketTestView.vue'),
      meta: { requiresAuth: true }
    },
    {
      path: '/sessions/:id/room',
      name: 'session-room',
      component: () => import('@/views/session/SessionRoomView.vue'),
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

  if (!to.meta.requiresAuth && isAuth) {
    const allowedWhenAuth = ['/verify-email', 'reset-password']
    
    if (!allowedWhenAuth.includes(to.path)) {
      return { name: 'characters' }
    }
  }

  if (to.meta.requiresAuth && !isAuth) {
    return {
      name: 'login',
      query: { redirect: to.fullPath }
    }
  }

  return true
})

export default router