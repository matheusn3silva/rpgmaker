<template>
  <AppLayout>
    <RouterLink
      :to="isNew ? { name: 'worlds' } : { name: 'world-details', params: { id: worldId } }"
      class="mb-4 inline-flex items-center gap-1 rounded-md text-sm font-semibold text-fg-muted hover:text-fg focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
    >
      <AppIcon name="chevron-left" :size="16" /> {{ isNew ? 'Mundos' : 'Voltar ao mundo' }}
    </RouterLink>

    <PageTitle section="worlds" :title="isNew ? 'Criar mundo' : 'Editar mundo'" class="mb-5" />

    <StateMessage v-if="loading" tone="loading">Abrindo o mundo...</StateMessage>
    <StateMessage v-else-if="loadError" tone="error">{{ loadError }}</StateMessage>

    <form v-else class="space-y-5" novalidate @submit.prevent="save">
      <BaseCard class="space-y-4">
        <SectionTitle>Sobre o mundo</SectionTitle>
        <BaseInput v-model="name" label="Nome" required :maxlength="WORLD_LIMITS.name" placeholder="Ex.: Terra em Queda" :error="errors.name" />
        <BaseTextarea
          v-model="form.description"
          label="Descrição curta"
          :rows="3"
          :maxlength="WORLD_LIMITS.description"
          placeholder="Uma ou duas frases: a época, o clima, o que está em jogo."
          :hint="`${form.description.length}/${WORLD_LIMITS.description}`"
          :error="errors.description"
        />
      </BaseCard>

      <BaseCard class="space-y-3">
        <SectionTitle>Livro do mundo</SectionTitle>
        <p class="text-sm text-fg-muted">Lugares, povos, facções, história, segredos que os jogadores já descobriram. Quem joga nas mesas deste mundo pode ler.</p>
        <FormHistory v-model="form.lore" :placeholder="LORE_PLACEHOLDER" />
        <p v-if="errors.lore" class="text-sm text-danger">{{ errors.lore }}</p>
      </BaseCard>

      <div class="flex justify-end gap-2">
        <BaseButton variant="secondary" @click="cancel">Cancelar</BaseButton>
        <BaseButton type="submit" :loading="saving">{{ isNew ? 'Criar mundo' : 'Salvar' }}</BaseButton>
      </div>
    </form>
  </AppLayout>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppLayout from '@/layouts/AppLayout.vue'
import PageTitle from '@/components/ui/PageTitle.vue'
import FormHistory from '@/components/character/form/FormHistory.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseTextarea from '@/components/ui/BaseTextarea.vue'
import SectionTitle from '@/components/ui/SectionTitle.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import { worldsApi } from '@/api/worlds.api'
import { useToast } from '@/composables/useToast'
import { emptyWorldForm, validateWorldForm, WORLD_LIMITS, worldPayload, type WorldFormErrors } from '@/domain/worlds'
import type { WorldInput } from '@/types/world.types'

const route = useRoute()
const router = useRouter()
const toast = useToast()

const LORE_PLACEHOLDER = `# Lugares
## Vila Cinza
Uma cidade portuária coberta de neblina...

# Povos e facções
- **A Ordem da Brasa**: caçadores do sobrenatural`

const isNew = computed(() => route.name === 'world-new')
const worldId = computed(() => Number(route.params.id))
const form = ref<WorldInput>(emptyWorldForm())
const errors = ref<WorldFormErrors>({})
const loading = ref(false)
const loadError = ref('')
const saving = ref(false)

/** O BaseInput devolve string | number; o nome é sempre texto. */
const name = computed({
  get: () => form.value.name,
  set: (value: string | number) => (form.value.name = String(value)),
})

watch(
  () => [isNew.value, worldId.value] as const,
  async ([creating, id]) => {
    errors.value = {}
    loadError.value = ''
    if (creating) {
      form.value = emptyWorldForm()
      return
    }
    loading.value = true
    try {
      const { data } = await worldsApi.get(id)
      if (!data.canEdit) {
        loadError.value = 'Só quem criou o mundo pode alterá-lo.'
        return
      }
      form.value = { name: data.name, description: data.description, lore: data.lore }
    } catch (err) {
      loadError.value = err instanceof Error ? err.message : 'Não foi possível abrir o mundo.'
    } finally {
      loading.value = false
    }
  },
  { immediate: true },
)

async function save() {
  errors.value = validateWorldForm(form.value)
  if (Object.keys(errors.value).length) {
    toast.error('Confira os campos destacados.')
    return
  }
  saving.value = true
  try {
    const payload = worldPayload(form.value)
    const { data } = isNew.value ? await worldsApi.create(payload) : await worldsApi.update(worldId.value, payload)
    toast.success(isNew.value ? 'Mundo criado!' : 'Mundo salvo.')
    router.push({ name: 'world-details', params: { id: data.id } })
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Não foi possível salvar o mundo.')
  } finally {
    saving.value = false
  }
}

function cancel() {
  router.push(isNew.value ? { name: 'worlds' } : { name: 'world-details', params: { id: worldId.value } })
}
</script>
