<template>
  <AppLayout>
    <RouterLink
      :to="{ name: 'npcs' }"
      class="mb-4 inline-flex items-center gap-1 rounded-md text-sm font-semibold text-fg-muted hover:text-fg focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
    >
      <AppIcon name="chevron-left" :size="16" /> NPCs
    </RouterLink>

    <h1 class="mb-5 font-display text-2xl font-bold text-fg sm:text-3xl">{{ isNew ? 'Novo NPC' : 'Editar NPC' }}</h1>

    <StateMessage v-if="loading" tone="loading">Abrindo o NPC...</StateMessage>
    <StateMessage v-else-if="loadError" tone="error">{{ loadError }}</StateMessage>

    <form v-else class="space-y-5" novalidate @submit.prevent="save">
      <BaseCard class="space-y-4">
        <div class="flex items-start gap-4">
          <NpcImage :src="shownImage" :name="name || 'NPC'" :icon-size="36" class="size-24 shrink-0" />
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

        <ChoiceCards v-model="form.importance" legend="Tipo de NPC" name="npc-importance" :options="IMPORTANCE_OPTIONS" />

        <BaseInput v-model="name" label="Nome" required :maxlength="NPC_LIMITS.name" placeholder="Ex.: Capitão Rhys" :error="errors.name" />
        <div class="grid gap-4 sm:grid-cols-2">
          <BaseInput v-model="occupation" label="Ocupação" :maxlength="NPC_LIMITS.occupation" placeholder="Ex.: capitão da guarda" />
          <BaseInput v-model="personality" label="Personalidade" :maxlength="NPC_LIMITS.personality" placeholder="Ex.: desconfiado, leal" />
        </div>
        <BaseSelect
          v-if="worldChoices.length > 1"
          v-model="worldId"
          label="Mundo"
          :options="worldChoices"
          hint="Opcional. O NPC de um mundo só aparece nas mesas desse mundo (ou sem mundo)."
        />
      </BaseCard>

      <BaseCard class="space-y-3">
        <SectionTitle>Vida e movimento</SectionTitle>
        <div class="grid grid-cols-3 gap-3">
          <BaseInput v-model="hp" type="number" label="Vida" required :min="NPC_LIMITS.minHp" :max="NPC_LIMITS.maxHp" :error="errors.maxHp" />
          <BaseInput v-model="movement" type="number" label="Movimento" hint="Opcional" :min="0" :max="NPC_LIMITS.movement" :error="errors.movement" />
          <BaseInput
            v-model="dexterity"
            type="number"
            label="DES"
            hint="Teste de iniciativa"
            required
            :min="0"
            :max="NPC_LIMITS.dexterity"
            :error="errors.dexterity"
            data-testid="npc-dexterity"
          />
        </div>
      </BaseCard>

      <BaseCard class="space-y-3">
        <SectionTitle>Ficha de NPC</SectionTitle>
        <p class="text-sm text-fg-muted">Só você vê. Na mesa, os jogadores veem a peça, sem a Vida.</p>
        <NpcSheetForm v-model="form" :defense-error="errors.defense" />
        <p v-if="errors.notes" class="text-sm text-danger">{{ errors.notes }}</p>
      </BaseCard>

      <div class="flex flex-wrap items-center gap-2">
        <BaseButton v-if="!isNew" variant="danger-ghost" @click="confirmDelete = true"><AppIcon name="trash" :size="15" /> Excluir</BaseButton>
        <div class="ml-auto flex gap-2">
          <BaseButton variant="secondary" @click="router.push({ name: 'npcs' })">Cancelar</BaseButton>
          <BaseButton type="submit" :loading="saving">{{ isNew ? 'Criar NPC' : 'Salvar' }}</BaseButton>
        </div>
      </div>
    </form>

    <BaseModal v-if="confirmDelete" size="sm" title="Excluir NPC?" @close="confirmDelete = false">
      <p class="text-fg-muted">
        <strong class="text-fg">{{ form.name }}</strong> sai dos seus NPCs. As peças dele que já estão nas mesas continuam lá, mas sem a imagem e a ficha.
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
import NpcImage from '@/components/npc/NpcImage.vue'
import NpcSheetForm from '@/components/npc/NpcSheetForm.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import ChoiceCards from '@/components/ui/ChoiceCards.vue'
import SectionTitle from '@/components/ui/SectionTitle.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import { npcsApi } from '@/api/npcs.api'
import { worldsApi } from '@/api/worlds.api'
import { useToast } from '@/composables/useToast'
import { optionalStat } from '@/domain/bestiary'
import { emptyNpcForm, IMPORTANCE_INFO, NPC_IMPORTANCES, NPC_LIMITS, npcPayload, npcToForm, validateNpcForm, type NpcFormErrors } from '@/domain/npc'
import { worldIdPayload, worldOptions } from '@/domain/worlds'
import { IMAGE_UPLOAD, imageFileError } from '@/utils/image'
import type { NpcInput } from '@/types/npc.types'
import type { TableWorld, WorldSummary } from '@/types/world.types'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const IMPORTANCE_OPTIONS = NPC_IMPORTANCES.map((i) => ({ value: i, label: IMPORTANCE_INFO[i].label, hint: IMPORTANCE_INFO[i].hint }))

const isNew = computed(() => route.name === 'npc-new')
const npcId = computed(() => Number(route.params.id))

const form = ref<NpcInput>(emptyNpcForm())
/** Mundos do Mestre (o NPC só pode ser de um mundo seu); 0 = sem mundo. */
const worlds = ref<WorldSummary[]>([])
const currentWorld = ref<TableWorld | null>(null)
const worldChoices = computed(() => worldOptions(worlds.value, currentWorld.value))
const worldId = computed({
  get: () => form.value.worldId ?? 0,
  set: (value: number) => (form.value.worldId = worldIdPayload(value)),
})
worldsApi.list().then(({ data }) => (worlds.value = data), () => {})
const errors = ref<NpcFormErrors>({})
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
function textModel(key: 'name' | 'occupation' | 'personality') {
  return computed({
    get: () => form.value[key],
    set: (value: string | number) => (form.value[key] = String(value)),
  })
}
const name = textModel('name')
const occupation = textModel('occupation')
const personality = textModel('personality')
const hp = computed({
  get: () => form.value.maxHp,
  set: (value: string | number) => (form.value.maxHp = Number(value)),
})
const dexterity = computed({
  get: () => form.value.dexterity,
  set: (value: string | number) => (form.value.dexterity = Number(value)),
})
/** Em branco = sem Movimento. */
const movement = computed({
  get: () => form.value.movement ?? '',
  set: (value: string | number) => (form.value.movement = optionalStat(value)),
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
  () => [isNew.value, npcId.value] as const,
  async ([creating, id]) => {
    errors.value = {}
    loadError.value = ''
    resetImage()
    if (creating) {
      form.value = emptyNpcForm()
      savedImage.value = null
      return
    }
    loading.value = true
    try {
      const { data } = await npcsApi.get(id)
      form.value = npcToForm(data)
      currentWorld.value = data.world
      savedImage.value = data.imageUrl
    } catch (err) {
      loadError.value = err instanceof Error ? err.message : 'Não foi possível abrir o NPC.'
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
  errors.value = validateNpcForm(form.value)
  if (Object.keys(errors.value).length) {
    toast.error('Confira os campos destacados.')
    return
  }
  saving.value = true
  try {
    const payload = npcPayload(form.value)
    const { data } = isNew.value ? await npcsApi.create(payload) : await npcsApi.update(npcId.value, payload)
    try {
      if (pendingFile.value) await npcsApi.uploadImage(data.id, pendingFile.value)
      else if (dropImage.value) await npcsApi.removeImage(data.id)
    } catch (err) {
      // O NPC já foi salvo: avisa só da imagem
      toast.error(err instanceof Error ? err.message : 'O NPC foi salvo, mas a imagem não.')
      router.push({ name: 'npc-edit', params: { id: data.id } })
      return
    }
    toast.success(isNew.value ? 'NPC criado!' : 'NPC salvo.')
    router.push({ name: 'npcs' })
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Não foi possível salvar o NPC.')
  } finally {
    saving.value = false
  }
}

async function remove() {
  deleting.value = true
  try {
    await npcsApi.remove(npcId.value)
    toast.success('NPC excluído.')
    router.push({ name: 'npcs' })
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Não foi possível excluir o NPC.')
    confirmDelete.value = false
  } finally {
    deleting.value = false
  }
}
</script>
