<template>
  <AppLayout>
    <div class="mx-auto max-w-3xl pb-24">
      <RouterLink
        :to="isEditing ? `/characters/${characterId}` : '/characters'"
        class="mb-4 inline-flex items-center gap-1.5 text-sm text-fg-muted hover:text-fg"
      >
        <AppIcon name="arrow-left" :size="14" /> {{ isEditing ? 'Voltar para a ficha' : 'Personagens' }}
      </RouterLink>

      <h1 class="mb-6 font-display text-2xl font-bold text-fg">
        {{ isEditing ? `Editar ${noun}` : state.imported.value ? 'Importar personagem' : `Novo ${noun}` }}
      </h1>

      <!-- Veio de um arquivo: nada foi salvo ainda -->
      <BaseAlert v-if="state.imported.value" class="mb-5">
        <p>Dados lidos do arquivo. <strong>Confira e clique em Criar</strong> para salvar. A foto não vem no arquivo.</p>
        <ul v-if="state.importWarnings.value.length" class="mt-1.5 list-disc pl-4">
          <li v-for="warning in state.importWarnings.value" :key="warning">{{ warning }}</li>
        </ul>
      </BaseAlert>

      <StateMessage v-if="state.loading.value" tone="loading">Carregando...</StateMessage>
      <StateMessage v-else-if="state.loadError.value" tone="error">{{ state.loadError.value }}</StateMessage>

      <template v-else>
        <BaseTabs v-model="activeTab" :tabs="tabs" class="mb-5" />

        <BaseCard>
          <FormGeneral
            v-if="activeTab === 'general'"
            v-model:form="state.form.value"
            :errors="state.errors.value"
            :classes="state.classes.value"
            :systems="state.systems.value"
            :current-system="state.currentSystem.value"
            :worlds="state.worlds.value"
            :current-world="state.currentWorld.value"
            :selected-class="state.selectedClass.value"
            :hide-class="!hasPart(state.baseParts.value, 'ARQUETIPO')"
            :photo-src="photo.previewUrl.value || state.existingPhotoUrl.value"
            :photo-error="photo.error.value"
            @select-photo="photo.handleFileSelect"
            @show-class="showClassModal = true"
          />
          <FormAttributes
            v-else-if="activeTab === 'attributes'"
            v-model:form="state.form.value"
            :selected-class="state.selectedClass.value"
            :spark-preview="state.sparkPreview.value"
          />
          <FormProficiencies
            v-else-if="activeTab === 'proficiencies'"
            v-model:values="state.proficiencyValues.value"
            :proficiencies="state.proficiencies.value"
          />
          <FormSkills
            v-else-if="activeTab === 'skills'"
            :skills="state.skills.value"
            @create="openSkillModal(null)"
            @edit="openSkillModal"
            @remove="state.removeSkill"
          />
          <FormSystemSheet
            v-else-if="activeTab === 'system' && state.sheetFields.value.length"
            v-model:values="state.sheetValues.value"
            :fields="state.sheetFields.value"
            :system-name="systemName"
          />
          <FormHistory v-else-if="activeTab === 'history'" v-model="state.form.value.history" />
          <FormNpc v-else-if="activeTab === 'npc'" v-model="state.form.value.npc" />
        </BaseCard>
      </template>
    </div>

    <!-- Barra de ações fixa: salvar fica sempre à mão em qualquer aba -->
    <div
      v-if="!state.loading.value && !state.loadError.value"
      class="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur md:left-64"
    >
      <!-- pb com safe-area: no iPhone a barra não fica atrás da barra de gestos -->
      <div class="mx-auto flex max-w-3xl items-center gap-3 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-4">
        <p v-if="hasErrors" class="hidden flex-1 text-sm text-danger sm:block">
          Preencha os campos obrigatórios em "Dados gerais".
        </p>
        <span v-else class="hidden flex-1 sm:block" />
        <BaseButton variant="secondary" class="flex-1 sm:flex-none" :to="isEditing ? `/characters/${characterId}` : '/characters'">
          Cancelar
        </BaseButton>
        <BaseButton class="flex-1 sm:flex-none" :loading="state.submitting.value" @click="handleSubmit">
          <template v-if="state.submitting.value">Salvando...</template>
          <!-- Rótulo curto no celular para caber numa linha -->
          <template v-else-if="isEditing">Salvar<span class="hidden sm:inline">&nbsp;alterações</span></template>
          <template v-else>Criar<span class="hidden sm:inline">&nbsp;{{ noun }}</span></template>
        </BaseButton>
      </div>
    </div>

    <ClassDetailModal
      v-if="showClassModal && state.selectedClass.value"
      :rpg-class="state.selectedClass.value"
      @close="showClassModal = false"
    />
    <SkillModal v-if="showSkillModal" :editing-skill="editingSkill" @save="handleSaveSkill" @close="showSkillModal = false" />
  </AppLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppLayout from '@/layouts/AppLayout.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseAlert from '@/components/ui/BaseAlert.vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import BaseTabs from '@/components/ui/BaseTabs.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import ClassDetailModal from '@/components/character/ClassDetailModal.vue'
import SkillModal from '@/components/character/SkillModal.vue'
import FormAttributes from '@/components/character/form/FormAttributes.vue'
import FormGeneral from '@/components/character/form/FormGeneral.vue'
import FormHistory from '@/components/character/form/FormHistory.vue'
import FormProficiencies from '@/components/character/form/FormProficiencies.vue'
import FormSkills from '@/components/character/form/FormSkills.vue'
import FormNpc from '@/components/character/form/FormNpc.vue'
import FormSystemSheet from '@/components/character/form/FormSystemSheet.vue'
import { useCharacterForm, type SkillInput } from '@/composables/useCharacterForm'
import { usePhotoUpload } from '@/composables/usePhotoUpload'
import { useToast } from '@/composables/useToast'
import type { SkillDraft } from '@/types/character.types'
import type { BasePart } from '@/types/system.types'
import { hasPart } from '@/domain/system-sheet'

type TabId = 'general' | 'npc' | 'attributes' | 'proficiencies' | 'skills' | 'system' | 'history'
const TAB_IDS: TabId[] = ['general', 'npc', 'attributes', 'proficiencies', 'skills', 'system', 'history']

const route = useRoute()
const router = useRouter()
const toast = useToast()

const characterId = route.params.id ? Number(route.params.id) : null
const isEditing = characterId !== null

// "Novo NPC" na lista abre /characters/new?kind=NPC
const state = useCharacterForm(
  characterId,
  route.query.kind === 'NPC' ? 'NPC' : 'PERSONAGEM',
  Number(route.query.systemId) || 0,
  Number(route.query.worldId) || 0,
)
const isNpc = computed(() => state.form.value.kind === 'NPC')
const noun = computed(() => (isNpc.value ? 'NPC' : 'personagem'))
const photo = usePhotoUpload()

// Abre direto numa aba com ?tab=skills (links "Criar habilidade" da ficha)
const initialTab = route.query.tab as TabId
const activeTab = ref<TabId>(TAB_IDS.includes(initialTab) ? initialTab : 'general')

const hasErrors = computed(() => Object.keys(state.errors.value).length > 0)

/** Partes da ficha base que o sistema escolhido usa. */
const uses = (part: BasePart) => hasPart(state.baseParts.value, part)

const tabs = computed(() => [
  { id: 'general' as const, label: 'Dados gerais', badge: hasErrors.value },
  ...(isNpc.value ? [{ id: 'npc' as const, label: 'Ficha de NPC' }] : []),
  ...(uses('ATRIBUTOS') ? [{ id: 'attributes' as const, label: 'Atributos e status' }] : []),
  ...(uses('PERICIAS') ? [{ id: 'proficiencies' as const, label: 'Perícias' }] : []),
  ...(uses('HABILIDADES')
    ? [{ id: 'skills' as const, label: `Habilidades${state.skills.value.length ? ` (${state.skills.value.length})` : ''}` }]
    : []),
  ...(state.sheetFields.value.length ? [{ id: 'system' as const, label: 'Ficha do sistema' }] : []),
  { id: 'history' as const, label: 'História' },
])

/** Nome do sistema escolhido (o da lista ou o salvo, se não estiver mais nela). */
const systemName = computed(() => {
  const id = state.form.value.systemId
  return state.systems.value.find((s) => s.id === id)?.name ?? (state.currentSystem.value?.id === id ? state.currentSystem.value.name : 'escolhido')
})

// Trocar para um sistema sem a aba aberta (campos próprios ou parte da ficha base): volta para Dados gerais
watch(
  () => [tabs.value.map((t) => t.id).join(), state.loading.value],
  () => {
    if (!state.loading.value && !tabs.value.some((t) => t.id === activeTab.value)) activeTab.value = 'general'
  },
)

const showClassModal = ref(false)
const showSkillModal = ref(false)
const editingSkill = ref<SkillDraft | null>(null)

function openSkillModal(skill: SkillDraft | null) {
  editingSkill.value = skill
  showSkillModal.value = true
}

function handleSaveSkill(data: SkillInput) {
  state.saveSkill(data, editingSkill.value?.tempId)
  showSkillModal.value = false
}

onMounted(state.load)

async function handleSubmit() {
  try {
    const id = await state.save(async (savedId) => {
      if (photo.previewUrl.value && !(await photo.upload(savedId))) {
        toast.error('O personagem foi salvo, mas a foto não foi enviada.')
      }
    })

    if (id === null) {
      activeTab.value = 'general'
      toast.error('Preencha os campos obrigatórios.')
      return
    }

    toast.success(isNpc.value ? (isEditing ? 'NPC atualizado!' : 'NPC criado!') : isEditing ? 'Personagem atualizado!' : 'Personagem criado!')
    router.push(`/characters/${id}`)
  } catch (err) {
    toast.error((err as Error).message || 'Erro ao salvar personagem.')
  }
}
</script>
