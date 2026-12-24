<template>
  <AppLayout>
    <RouterLink
      :to="{ name: 'bestiary' }"
      class="mb-4 inline-flex items-center gap-1 rounded-md text-sm font-semibold text-fg-muted hover:text-fg focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
    >
      <AppIcon name="chevron-left" :size="16" /> Bestiário
    </RouterLink>

    <PageTitle section="bestiary" :title="isNew ? 'Nova criatura' : 'Editar criatura'" class="mb-5" />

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

        <!-- Tipo de ficha -->
        <ChoiceCards legend="Tipo de ficha" name="kind" :options="KIND_OPTIONS" :model-value="form.kind" @update:model-value="(k) => (form = changeKind(form, k))" />

        <BaseInput v-model="name" label="Nome" required :maxlength="CREATURE_LIMITS.name" placeholder="Ex.: Lobo Cinzento" :error="errors.name" />
        <BaseSelect
          v-if="worldChoices.length > 1"
          v-model="worldId"
          label="Mundo"
          :options="worldChoices"
          hint="Opcional. A criatura de um mundo só aparece nas mesas desse mundo (ou sem mundo)."
        />
        <BaseTextarea v-model="form.description" label="Descrição" :rows="2" :maxlength="SHEET_LIMITS.description" placeholder="Como é, onde vive, o que quer…" />
        <BaseTextarea
          v-if="form.kind === 'CHEFE'"
          v-model="form.storyRole"
          label="Papel na história"
          :rows="2"
          :maxlength="SHEET_LIMITS.storyRole"
          placeholder="O que ele representa na trama"
        />
      </BaseCard>

      <BaseCard class="space-y-3">
        <SectionTitle>Atributos</SectionTitle>
        <div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <BaseInput v-model="hp" type="number" label="Vitalidade" required :min="CREATURE_LIMITS.minHp" :max="CREATURE_LIMITS.maxHp" :error="errors.maxHp" />
          <BaseInput
            v-model="dexterity"
            type="number"
            label="DES"
            hint="Teste de iniciativa"
            required
            :min="0"
            :max="CREATURE_LIMITS.dexterity"
            :error="errors.dexterity"
            data-testid="creature-dexterity"
          />
          <BaseInput
            v-model="physicalDefense"
            type="number"
            label="Defesa Física"
            nullable
            :min="0"
            :max="SHEET_LIMITS.maxStat"
            :hint="defenseHint(form.physicalDefense)"
            :error="errors.physicalDefense"
            data-testid="creature-physical-defense"
          />
          <BaseInput
            v-model="supernaturalDefense"
            type="number"
            label="Defesa Sobrenatural"
            nullable
            :min="0"
            :max="SHEET_LIMITS.maxStat"
            :hint="defenseHint(form.supernaturalDefense)"
            :error="errors.supernaturalDefense"
            data-testid="creature-supernatural-defense"
          />
          <BaseInput v-model="movement" type="number" label="Movimento" nullable :min="0" :max="SHEET_LIMITS.maxStat" :error="errors.movement" />
          <BaseInput
            v-model="hitValue"
            type="number"
            label="Valor de Acerto"
            nullable
            :min="0"
            :max="SHEET_LIMITS.maxStat"
            :error="errors.hitValue"
            data-testid="creature-hit-value"
          />
        </div>
        <p class="text-sm text-fg-muted">{{ COMBAT_HINTS.hitValue }}</p>
        <p class="text-sm text-fg-muted">{{ COMBAT_HINTS.defense }}</p>
        <p v-if="form.kind === 'MINI_CHEFE'" class="text-sm text-fg-muted"><strong class="text-fg">Pulso:</strong> 1 uso por combate.</p>
        <div v-if="form.kind === 'CHEFE'" class="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <BaseSelect v-model="form.pulses" label="Pulso (por combate)" :options="[2, 3].map((n) => ({ value: n, label: `${n} usos` }))" />
          <BaseSelect
            v-model="form.emberPulses"
            label="Pulso de Brasa"
            hint="Opcional"
            :options="[0, 1, 2].map((n) => ({ value: n, label: n ? `${n} ${n === 1 ? 'uso' : 'usos'}` : 'Não tem' }))"
          />
        </div>
      </BaseCard>

      <BaseCard class="space-y-3">
        <SectionTitle>Ataques</SectionTitle>
        <p class="text-sm text-fg-muted">
          Se o dano for uma rolagem (como <code>1d6+2</code>), você rola com um toque na mesa. O Acerto em branco usa o Valor de Acerto.
        </p>
        <AttackListEditor v-model="form.attacks" :hit-value="form.hitValue" />
      </BaseCard>

      <BaseCard v-if="pulseRules.max" class="space-y-3" data-testid="creature-abilities">
        <SectionTitle>{{ abilitiesTitle(form.kind) }}</SectionTitle>
        <p class="text-sm text-fg-muted">{{ COMBAT_HINTS.pulseHit }} Na mesa, cada uso gasta os Pulsos do custo.</p>
        <p v-if="pulseRules.emberPulses" class="text-sm text-fg-muted">{{ COMBAT_HINTS.emberPulse }}</p>
        <PulseAbilityEditor v-model="form.abilities" :rules="pulseRules" :hit-value="form.hitValue" />
      </BaseCard>

      <BaseCard class="space-y-3">
        <SectionTitle>Efeitos especiais</SectionTitle>
        <p class="text-sm text-fg-muted">Da referência do sistema. Marque os que esta criatura causa e ajuste o texto.</p>
        <EffectPicker v-model="form.effects" />
      </BaseCard>

      <BaseCard v-if="KIND_RULES[form.kind].notes" class="space-y-3" data-testid="creature-notes">
        <SectionTitle>Notas do Mestre</SectionTitle>
        <p class="text-sm text-fg-muted">Comportamento em combate, gatilhos narrativos, fraquezas, fase 2 se houver. Só você vê.</p>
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
import ChoiceCards from '@/components/ui/ChoiceCards.vue'
import { computed, onBeforeUnmount, ref, useTemplateRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppLayout from '@/layouts/AppLayout.vue'
import PageTitle from '@/components/ui/PageTitle.vue'
import CreatureImage from '@/components/bestiary/CreatureImage.vue'
import FormHistory from '@/components/character/form/FormHistory.vue'
import PulseAbilityEditor from '@/components/bestiary/PulseAbilityEditor.vue'
import AttackListEditor from '@/components/bestiary/AttackListEditor.vue'
import EffectPicker from '@/components/bestiary/EffectPicker.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import { worldsApi } from '@/api/worlds.api'
import { worldIdPayload, worldOptions } from '@/domain/worlds'
import type { TableWorld, WorldSummary } from '@/types/world.types'
import BaseTextarea from '@/components/ui/BaseTextarea.vue'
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
  abilitiesTitle,
  changeKind,
  CREATURE_KINDS,
  CREATURE_LIMITS,
  creaturePayload,
  creatureToForm,
  emptyCreatureForm,
  KIND_INFO,
  KIND_RULES,
  normalizeSheet,
  optionalStat,
  SHEET_LIMITS,
  validateCreatureForm,
  type CreatureFormErrors,
} from '@/domain/bestiary'
import { COMBAT_HINTS, defenseReduction, type PulseRules } from '@/domain/combat-sheet'
import { IMAGE_UPLOAD, imageFileError } from '@/utils/image'
import type { CreatureInput } from '@/types/creature.types'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const KIND_OPTIONS = CREATURE_KINDS.map((k) => ({ value: k, label: KIND_INFO[k].label, hint: KIND_INFO[k].hint }))

const NOTES_PLACEHOLDER = `## Comportamento
Ataca em bando e foge com metade da Vitalidade.

## Fraquezas
Fogo.`

const isNew = computed(() => route.name === 'creature-new')
const creatureId = computed(() => Number(route.params.id))

const form = ref<CreatureInput>(emptyCreatureForm())
/** Mundos do Mestre (a criatura só pode ser de um mundo seu); 0 = sem mundo. */
const worlds = ref<WorldSummary[]>([])
const currentWorld = ref<TableWorld | null>(null)
const worldChoices = computed(() => worldOptions(worlds.value, currentWorld.value))
const worldId = computed({
  get: () => form.value.worldId ?? 0,
  set: (value: number) => (form.value.worldId = worldIdPayload(value)),
})
worldsApi.list().then(({ data }) => (worlds.value = data), () => {})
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
const dexterity = computed({
  get: () => form.value.dexterity,
  set: (value: string | number) => (form.value.dexterity = Number(value)),
})
/** Números opcionais da ficha (em branco = não tem). */
function statModel(key: 'physicalDefense' | 'supernaturalDefense' | 'movement' | 'hitValue') {
  return computed({
    get: () => form.value[key] ?? '',
    set: (value: string | number) => (form.value[key] = optionalStat(value)),
  })
}
const physicalDefense = statModel('physicalDefense')
const supernaturalDefense = statModel('supernaturalDefense')
const movement = statModel('movement')
const hitValue = statModel('hitValue')

/** "−3 de dano" embaixo da Defesa (a cada 3 pontos, 1 de dano a menos). */
const defenseHint = (value: number | null) => (defenseReduction(value) ? `−${defenseReduction(value)} de dano` : undefined)

/** Habilidades de Pulso do tipo: quantas cabem, Pulsos, Pulsos de Brasa e se escolhe o custo. */
const pulseRules = computed<PulseRules>(() => {
  const rules = KIND_RULES[form.value.kind]
  return { max: rules.abilities, pulses: form.value.pulses, emberPulses: form.value.emberPulses, costs: rules.abilityCost }
})
/*
 * Menos Pulsos (ou sem Pulso de Brasa): os custos das habilidades voltam para dentro da faixa.
 * Uma fonte por número, para o Vue comparar os valores: com `() => [pulses, emberPulses]` (uma
 * lista nova a cada leitura), trocar o formulário disparava o watch de novo, sem fim, e na
 * produção a tela ficava carregando para sempre (bug de 2026-12-24).
 */
watch([() => form.value.pulses, () => form.value.emberPulses], () => (form.value = normalizeSheet(form.value, true)))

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
      currentWorld.value = data.world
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
