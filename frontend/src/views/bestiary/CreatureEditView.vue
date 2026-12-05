<template>
  <AppLayout>
    <RouterLink
      :to="{ name: 'bestiary' }"
      class="mb-4 inline-flex items-center gap-1 rounded-md text-sm font-semibold text-fg-muted hover:text-fg focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
    >
      <AppIcon name="chevron-left" :size="16" /> Bestiário
    </RouterLink>

    <h1 class="mb-5 font-display text-2xl font-bold text-fg sm:text-3xl">{{ isNew ? 'Nova criatura' : 'Editar criatura' }}</h1>

    <StateMessage v-if="loading" tone="loading">Abrindo a criatura...</StateMessage>
    <StateMessage v-else-if="loadError" tone="error">{{ loadError }}</StateMessage>

    <form v-else class="space-y-5" novalidate @submit.prevent="save">
      <BaseCard class="space-y-4">
        <div class="flex items-start gap-4">
          <CreatureImage :src="shownImage" :name="name || 'Criatura'" :icon-size="36" class="size-24 shrink-0" />
          <div class="min-w-0 flex-1 space-y-2">
            <p class="text-sm text-fg-muted">A imagem aparece na peça, no tabuleiro. JPG, PNG ou WebP até 5MB.</p>
            <div class="flex flex-wrap gap-2">
              <BaseButton variant="secondary" size="sm" @click="fileInput?.click()">
                <AppIcon name="upload" :size="15" /> {{ shownImage ? 'Trocar imagem' : 'Escolher imagem' }}
              </BaseButton>
              <BaseButton v-if="shownImage" variant="danger-ghost" size="sm" @click="clearImage">
                <AppIcon name="trash" :size="15" /> Tirar
              </BaseButton>
            </div>
            <input ref="file" type="file" :accept="IMAGE_UPLOAD.accept" class="sr-only" tabindex="-1" aria-hidden="true" @change="pickImage" />
            <p v-if="imageError" class="text-sm text-danger">{{ imageError }}</p>
          </div>
        </div>

        <div class="grid grid-cols-[1fr_6.5rem] gap-3">
          <BaseInput v-model="name" label="Nome" required :maxlength="CREATURE_LIMITS.name" placeholder="Ex.: Lobo Cinzento" :error="errors.name" />
          <BaseInput v-model="hp" type="number" label="Vida" required :min="CREATURE_LIMITS.minHp" :max="CREATURE_LIMITS.maxHp" :error="errors.maxHp" />
        </div>
      </BaseCard>

      <BaseCard class="space-y-3">
        <SectionTitle>Anotações</SectionTitle>
        <p class="text-sm text-fg-muted">Ataques, defesa, comportamento… Só você vê; na mesa, aparecem quando você toca na peça.</p>
        <FormHistory v-model="form.notes" :placeholder="NOTES_PLACEHOLDER" />
        <p v-if="errors.notes" class="text-sm text-danger">{{ errors.notes }}</p>
      </BaseCard>

      <div class="flex flex-wrap items-center gap-2">
        <BaseButton v-if="!isNew" variant="danger-ghost" @click="confirmDelete = true"><AppIcon name="trash" :size="15" /> Excluir</BaseButton>
        <div class="ml-auto flex gap-2">
          <BaseButton variant="secondary" @click="router.push({ name: 'bestiary' })">Cancelar</BaseButton>
          <BaseButton type="submit" :loading="saving">{{ isNew ? 'Criar criatura' : 'Salvar' }}</BaseButton>
        </div>
      </div>
    </form>

    <BaseModal v-if="confirmDelete" size="sm" title="Excluir criatura?" @close="confirmDelete = false">
      <p class="text-fg-muted">
        <strong class="text-fg">{{ form.name }}</strong> sai do bestiário. As peças dela que já estão nas mesas continuam lá, mas sem a imagem.
      </p>
      <template #footer>
        <BaseButton variant="secondary" class="flex-1" @click="confirmDelete = false">Cancelar</BaseButton>
        <BaseButton variant="danger" class="flex-1" :loading="deleting" @click="remove">Excluir</BaseButton>
      </template>
    </BaseModal>
  </AppLayout>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useTemplateRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppLayout from '@/layouts/AppLayout.vue'
import CreatureImage from '@/components/bestiary/CreatureImage.vue'
import FormHistory from '@/components/character/form/FormHistory.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import SectionTitle from '@/components/ui/SectionTitle.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import { creaturesApi } from '@/api/creatures.api'
import { useToast } from '@/composables/useToast'
import {
  CREATURE_LIMITS,
  creaturePayload,
  creatureToForm,
  emptyCreatureForm,
  validateCreatureForm,
  type CreatureFormErrors,
} from '@/domain/bestiary'
import { IMAGE_UPLOAD, imageFileError } from '@/utils/image'
import type { CreatureInput } from '@/types/creature.types'

const route = useRoute()
const router = useRouter()
const toast = useToast()

const NOTES_PLACEHOLDER = `## Ataques
- Mordida: 1d6+2

## Comportamento
Ataca em bando e foge com metade da Vida.`

const isNew = computed(() => route.name === 'creature-new')
const creatureId = computed(() => Number(route.params.id))

const form = ref<CreatureInput>(emptyCreatureForm())
const errors = ref<CreatureFormErrors>({})
const loading = ref(false)
const loadError = ref('')
const saving = ref(false)
const confirmDelete = ref(false)
const deleting = ref(false)

/** Imagem salva, a escolhida agora (prévia local) e se o usuário pediu para tirar. */
const savedImage = ref<string | null>(null)
const pendingFile = ref<File | null>(null)
const previewUrl = ref<string | null>(null)
const dropImage = ref(false)
const imageError = ref('')
const fileInput = useTemplateRef<HTMLInputElement>('file')
const shownImage = computed(() => previewUrl.value ?? (dropImage.value ? null : savedImage.value))

/** O BaseInput devolve string | number. */
const name = computed({
  get: () => form.value.name,
  set: (value: string | number) => (form.value.name = String(value)),
})
const hp = computed({
  get: () => form.value.maxHp,
  set: (value: string | number) => (form.value.maxHp = Number(value)),
})

function resetImage() {
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value)
  previewUrl.value = null
  pendingFile.value = null
  dropImage.value = false
  imageError.value = ''
}
onBeforeUnmount(resetImage)

watch(
  () => [isNew.value, creatureId.value] as const,
  async ([creating, id]) => {
    errors.value = {}
    loadError.value = ''
    resetImage()
    if (creating) {
      form.value = emptyCreatureForm()
      savedImage.value = null
      return
    }
    loading.value = true
    try {
      const { data } = await creaturesApi.get(id)
      form.value = creatureToForm(data)
      savedImage.value = data.imageUrl
    } catch (err) {
      loadError.value = err instanceof Error ? err.message : 'Não foi possível abrir a criatura.'
    } finally {
      loading.value = false
    }
  },
  { immediate: true },
)

function pickImage(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  const problem = imageFileError(file)
  if (problem) {
    imageError.value = problem
    return
  }
  resetImage()
  pendingFile.value = file
  previewUrl.value = URL.createObjectURL(file)
}

function clearImage() {
  const hadSaved = !!savedImage.value
  resetImage()
  dropImage.value = hadSaved
}

async function save() {
  errors.value = validateCreatureForm(form.value)
  if (Object.keys(errors.value).length) {
    toast.error('Confira os campos destacados.')
    return
  }
  saving.value = true
  try {
    const payload = creaturePayload(form.value)
    const { data } = isNew.value ? await creaturesApi.create(payload) : await creaturesApi.update(creatureId.value, payload)
    try {
      if (pendingFile.value) await creaturesApi.uploadImage(data.id, pendingFile.value)
      else if (dropImage.value) await creaturesApi.removeImage(data.id)
    } catch (err) {
      // A criatura já foi salva: avisa só da imagem
      toast.error(err instanceof Error ? err.message : 'A criatura foi salva, mas a imagem não.')
      router.push({ name: 'creature-edit', params: { id: data.id } })
      return
    }
    toast.success(isNew.value ? 'Criatura no bestiário!' : 'Criatura salva.')
    router.push({ name: 'bestiary' })
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Não foi possível salvar a criatura.')
  } finally {
    saving.value = false
  }
}

async function remove() {
  deleting.value = true
  try {
    await creaturesApi.remove(creatureId.value)
    toast.success('Criatura excluída.')
    router.push({ name: 'bestiary' })
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Não foi possível excluir a criatura.')
    confirmDelete.value = false
  } finally {
    deleting.value = false
  }
}
</script>
