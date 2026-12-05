<template>
  <AuthLayout title="Recuperar senha" subtitle="Informe seu e-mail e enviaremos um link para criar uma nova senha.">
    <BaseAlert v-if="submitted" tone="info">
      Se o e-mail estiver cadastrado, você receberá o link em instantes. Ele vale por 30 minutos.
    </BaseAlert>

    <form v-else class="space-y-4" @submit.prevent="handleSubmit">
      <BaseInput
        v-model="email"
        label="E-mail"
        type="email"
        placeholder="seu@email.com"
        autocomplete="email"
        required
      />
      <BaseButton type="submit" block :loading="loading">
        {{ loading ? 'Enviando...' : 'Enviar link' }}
      </BaseButton>
    </form>

    <template #footer>
      <RouterLink to="/login" class="inline-flex items-center gap-1.5 hover:text-fg">
        <AppIcon name="arrow-left" :size="14" /> Voltar para o login
      </RouterLink>
    </template>
  </AuthLayout>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import AuthLayout from '@/layouts/AuthLayout.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseAlert from '@/components/ui/BaseAlert.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import { authApi } from '@/api/auth.api'
import { useToast } from '@/composables/useToast'

const toast = useToast()
const email = ref('')
const loading = ref(false)
const submitted = ref(false)

async function handleSubmit() {
  loading.value = true
  try {
    await authApi.forgotPassword(email.value)
    submitted.value = true
  } catch (err) {
    toast.error((err as Error).message)
  } finally {
    loading.value = false
  }
}
</script>
