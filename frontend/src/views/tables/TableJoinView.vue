<template>
  <AppLayout>
    <StateMessage v-if="!error" tone="loading">Entrando na mesa...</StateMessage>
    <StateMessage v-else tone="error" icon="board">
      {{ error }}
      <template #action>
        <BaseButton variant="secondary" size="sm" to="/tables">Ver minhas mesas</BaseButton>
      </template>
    </StateMessage>
  </AppLayout>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppLayout from '@/layouts/AppLayout.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import { tablesApi } from '@/api/tables.api'
import { parseInviteInput } from '@/domain/table'
import { useToast } from '@/composables/useToast'

/**
 * Destino do link de convite (/join/K7PX2QMA). Quem não está logado passa
 * pelo login antes (o guard guarda o link em ?redirect=) e volta para cá.
 */
const route = useRoute()
const router = useRouter()
const toast = useToast()
const error = ref('')

onMounted(async () => {
  const code = parseInviteInput(String(route.params.code ?? ''))
  if (!code) {
    error.value = 'Convite inválido ou expirado'
    return
  }
  try {
    const { data } = await tablesApi.join(code)
    toast.success('Você entrou na mesa! Escolha o personagem que vai levar.')
    router.replace(`/tables/${data.id}`)
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Não foi possível entrar na mesa.'
  }
})
</script>
