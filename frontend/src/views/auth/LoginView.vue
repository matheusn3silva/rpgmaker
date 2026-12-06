<template>
  <AuthLayout title="Entrar" subtitle="Bem-vindo de volta, aventureiro.">
    <form class="space-y-4" @submit.prevent="handleSubmit">
      <BaseInput
        v-model="form.email"
        label="E-mail"
        type="email"
        placeholder="seu@email.com"
        autocomplete="email"
        required
      />
      <BaseInput
        v-model="form.password"
        label="Senha"
        type="password"
        placeholder="••••••••"
        autocomplete="current-password"
        required
      >
        <template #aside>
          <RouterLink to="/forgot-password" class="text-xs text-accent hover:underline">
            Esqueceu a senha?
          </RouterLink>
        </template>
      </BaseInput>

      <BaseAlert v-if="showVerificationWarning" tone="warning">
        Seu e-mail ainda não foi confirmado.
        <button type="button" class="font-semibold underline hover:no-underline" @click="resendVerification">
          Reenviar confirmação
        </button>
      </BaseAlert>

      <BaseButton type="submit" block :loading="authStore.loading">
        {{ authStore.loading ? 'Entrando...' : 'Entrar' }}
      </BaseButton>
    </form>

    <div class="my-5 flex items-center gap-3 text-xs text-fg-faint">
      <span class="h-px flex-1 bg-line" /> ou <span class="h-px flex-1 bg-line" />
    </div>

    <BaseButton variant="secondary" block @click="loginWithGoogle">
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
        <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z"/>
        <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332C2.438 15.983 5.482 18 9 18z"/>
        <path fill="#FBBC05" d="M3.964 10.71c-.18-.54-.282-1.117-.282-1.71s.102-1.17.282-1.71V4.958H.957C.347 6.173 0 7.548 0 9s.348 2.827.957 4.042l3.007-2.332z"/>
        <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0 5.482 0 2.438 2.017.957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"/>
      </svg>
      Continuar com Google
    </BaseButton>

    <template #footer>
      Não tem conta?
      <RouterLink to="/register" class="font-medium text-accent hover:underline">Cadastre-se</RouterLink>
    </template>
  </AuthLayout>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import AuthLayout from '@/layouts/AuthLayout.vue'
import BaseAlert from '@/components/ui/BaseAlert.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import { useAuthStore } from '@/stores/auth.store'
import { authApi } from '@/api/auth.api'
import { useToast } from '@/composables/useToast'

const toast = useToast()
const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const form = ref({ email: '', password: '' })
const showVerificationWarning = ref(false)

async function handleSubmit() {
  showVerificationWarning.value = false

  try {
    await authStore.login(form.value)
    const redirect = route.query.redirect as string | undefined
    router.push(redirect || '/characters')
  } catch (err) {
    const message = (err as Error).message

    if (message === 'Email não verificado.') {
      showVerificationWarning.value = true
      toast.info('Seu e-mail ainda não foi verificado. Confira sua caixa de entrada.')
    } else {
      toast.error(message)
    }
  }
}

async function resendVerification() {
  try {
    await authApi.resendVerificationEmail(form.value.email)
    toast.success('E-mail de confirmação reenviado! Confira sua caixa de entrada.')
  } catch {
    toast.error('Erro ao reenviar o e-mail de confirmação.')
  }
}

async function loginWithGoogle() {
  const url = `${import.meta.env.VITE_API_URL}/auth/google`
  try {
    const res = await fetch(url, { method: 'GET', redirect: 'manual' })
    if (res.status === 503) {
      toast.error('Login com Google não está configurado.')
      return
    }
  } catch {
    // Sem resposta legível (CORS/redirect): segue para o Google normalmente
  }
  window.location.href = url
}
</script>
