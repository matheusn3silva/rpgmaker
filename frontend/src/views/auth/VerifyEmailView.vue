<template>
  <AuthLayout>
    <StateMessage v-if="loading" tone="loading">Confirmando seu e-mail...</StateMessage>

    <div v-else class="py-4 text-center">
      <span
        class="mx-auto mb-4 flex size-12 items-center justify-center rounded-full"
        :class="success ? 'bg-success-soft text-success' : 'bg-danger-soft text-danger'"
      >
        <AppIcon :name="success ? 'check' : 'alert'" :size="22" />
      </span>
      <h1 class="text-lg font-semibold text-fg">
        {{ success ? 'E-mail confirmado!' : 'Link inválido ou expirado' }}
      </h1>
      <p class="mt-1 mb-6 text-sm text-fg-muted">
        {{ success ? 'Sua conta está pronta. Já pode entrar.' : 'Faça login para receber um novo link de confirmação.' }}
      </p>
      <BaseButton to="/login" block>{{ success ? 'Fazer login' : 'Voltar para o login' }}</BaseButton>
    </div>
  </AuthLayout>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import AuthLayout from '@/layouts/AuthLayout.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import { authApi } from '@/api/auth.api'

const route = useRoute()
const loading = ref(true)
const success = ref(false)

onMounted(async () => {
  const token = route.query.token as string | undefined
  if (token) {
    try {
      await authApi.verifyEmail(token)
      success.value = true
    } catch {
      success.value = false
    }
  }
  loading.value = false
})
</script>
