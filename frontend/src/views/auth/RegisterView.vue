<template>
  <AuthLayout title="Criar conta" subtitle="Monte suas fichas e leve-as para a mesa.">
    <BaseAlert v-if="success" tone="success">
      Conta criada! Enviamos um link de confirmação para <strong>{{ form.email }}</strong>.
    </BaseAlert>

    <form v-else class="space-y-4" @submit.prevent="handleSubmit">
      <BaseInput v-model="form.name" label="Nome" placeholder="Como quer ser chamado" autocomplete="name" required />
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
        hint="Mínimo de 6 caracteres."
        autocomplete="new-password"
        :minlength="6"
        required
      />

      <BaseButton type="submit" block :loading="authStore.loading">
        {{ authStore.loading ? 'Criando conta...' : 'Criar conta' }}
      </BaseButton>
    </form>

    <template #footer>
      Já tem conta?
      <RouterLink to="/login" class="font-medium text-accent hover:underline">Entrar</RouterLink>
    </template>
  </AuthLayout>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import AuthLayout from '@/layouts/AuthLayout.vue'
import BaseAlert from '@/components/ui/BaseAlert.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import { useAuthStore } from '@/stores/auth.store'
import { useToast } from '@/composables/useToast'

const toast = useToast()
const authStore = useAuthStore()

const form = ref({ name: '', email: '', password: '' })
const success = ref(false)

async function handleSubmit() {
  try {
    await authStore.register(form.value)
    success.value = true
    toast.success('Conta criada! Verifique seu e-mail para confirmar o cadastro.')
  } catch (err) {
    toast.error((err as Error).message)
  }
}
</script>
