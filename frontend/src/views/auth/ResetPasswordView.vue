<template>
  <AuthLayout title="Nova senha" subtitle="Escolha uma nova senha para a sua conta.">
    <BaseAlert v-if="!token" tone="danger">
      Link inválido. <RouterLink to="/forgot-password" class="font-semibold underline">Peça um novo link</RouterLink>.
    </BaseAlert>

    <BaseAlert v-else-if="success" tone="success">
      Senha alterada! <RouterLink to="/login" class="font-semibold underline">Fazer login</RouterLink>
    </BaseAlert>

    <form v-else class="space-y-4" @submit.prevent="handleSubmit">
      <BaseInput
        v-model="password"
        label="Nova senha"
        type="password"
        placeholder="••••••••"
        hint="Mínimo de 6 caracteres."
        autocomplete="new-password"
        :minlength="6"
        required
      />
      <BaseButton type="submit" block :loading="loading">
        {{ loading ? 'Salvando...' : 'Redefinir senha' }}
      </BaseButton>
    </form>
  </AuthLayout>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import AuthLayout from '@/layouts/AuthLayout.vue'
import BaseAlert from '@/components/ui/BaseAlert.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import { authApi } from '@/api/auth.api'
import { useToast } from '@/composables/useToast'

const toast = useToast()
const route = useRoute()

const token = route.query.token as string | undefined
const password = ref('')
const loading = ref(false)
const success = ref(false)

async function handleSubmit() {
  if (!token) return
  loading.value = true

  try {
    await authApi.resetPassword(token, password.value)
    success.value = true
    toast.success('Senha alterada com sucesso! Faça login com a nova senha.')
  } catch (err) {
    toast.error((err as Error).message)
  } finally {
    loading.value = false
  }
}
</script>
