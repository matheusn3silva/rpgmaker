<template>
  <AppLayout>
    <RouterLink
      :to="{ name: 'classes' }"
      class="mb-4 inline-flex items-center gap-1 rounded-md text-sm font-semibold text-fg-muted hover:text-fg focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
    >
      <AppIcon name="chevron-left" :size="16" /> Classes
    </RouterLink>

    <PageTitle section="classes" :title="isNew ? 'Nova classe' : 'Editar classe'" class="mb-5" />

    <StateMessage v-if="loading" tone="loading">Abrindo a classe...</StateMessage>
    <StateMessage v-else-if="loadError" tone="error">{{ loadError }}</StateMessage>

    <form v-else class="space-y-5" novalidate @submit.prevent="save">
      <BaseCard class="space-y-4">
        <BaseSelect
          v-if="isNew"
          v-model="form.systemId"
          label="Sistema de RPG"
          :options="systemChoices"
          hint="A classe só aparece nas fichas deste sistema. Ele não muda depois."
          data-testid="class-system"
        />
        <p v-else class="text-sm text-fg-muted">
          Sistema: <strong class="text-fg">{{ systemName }}</strong> <span class="text-fg-faint">(não muda depois de criada)</span>
        </p>

        <BaseInput v-model="name" label="Nome" required :maxlength="CLASS_LIMITS.name" placeholder="Ex.: Cavaleiro, Mago, Arqueiro" :error="errors.name" />
        <BaseTextarea
          v-model="form.description"
          label="Descrição"
          :rows="4"
          :maxlength="CLASS_LIMITS.description"
          placeholder="Quem são, como lutam, o que buscam..."
          :error="errors.description"
        />

        <ChoiceCards
          v-if="usesSpark"
          v-model="form.sparkAttribute"
          legend="Atributo da Centelha"
          name="class-spark"
          :options="SPARK_OPTIONS"
          data-testid="class-spark"
        />
        <p v-if="usesSpark && errors.sparkAttribute" class="-mt-2 text-sm text-danger">{{ errors.sparkAttribute }}</p>
        <p v-else-if="!usesSpark" class="rounded-md bg-raised px-3 py-2 text-sm text-fg-muted" data-testid="class-no-spark">
          Este sistema não tem Centelha nem Brasa (são do RPG Maker): a classe tem nome, descrição e habilidades.
        </p>

        <label class="flex cursor-pointer items-start gap-3">
          <input v-model="form.isPublic" type="checkbox" class="mt-1 size-4 shrink-0 accent-(--c-accent-bg)" data-testid="class-public" />
          <span>
            <span class="block font-semibold text-fg">Pública</span>
            <span class="block text-sm text-fg-muted">Todos veem, usam nas fichas e podem copiar. Privada: só você (e os jogadores das suas mesas).</span>
          </span>
        </label>
      </BaseCard>

      <BaseCard class="space-y-3">
        <SectionTitle>Habilidades da classe</SectionTitle>
        <FormSkills :skills="form.skills" :show-costs="usesSpark" :resources="resources" @create="openSkill(null)" @edit="openSkill" @remove="removeSkill">
          <template #intro>
            Toda ficha desta classe tem estas habilidades: ativas (ação, movimento, reação ou ação bônus) ou passivas. Até {{ CLASS_LIMITS.skills }}.
          </template>
        </FormSkills>
        <p v-if="errors.skills" class="text-sm text-danger">{{ errors.skills }}</p>
      </BaseCard>

      <div class="flex flex-wrap items-center gap-2">
        <BaseButton v-if="!isNew" variant="danger-ghost" @click="confirmDelete = true"><AppIcon name="trash" :size="15" /> Excluir</BaseButton>
        <div class="ml-auto flex gap-2">
          <BaseButton variant="secondary" @click="router.push({ name: 'classes' })">Cancelar</BaseButton>
          <BaseButton type="submit" :loading="saving">{{ isNew ? 'Criar classe' : 'Salvar' }}</BaseButton>
        </div>
      </div>
    </form>

    <SkillModal
      v-if="showSkillModal"
      :editing-skill="editingSkill"
      :show-costs="usesSpark"
      :resources="resources"
      description="Habilidade de todas as fichas desta classe."
      @save="saveSkill"
      @close="showSkillModal = false"
    />

    <BaseModal v-if="confirmDelete" size="sm" title="Excluir classe?" @close="confirmDelete = false">
      <p class="text-fg-muted">
        <strong class="text-fg">{{ form.name }}</strong> sai das suas classes, com as habilidades. Uma classe que está numa ficha não pode ser excluída.
      </p>
      <template #footer>
        <BaseButton variant="secondary" class="flex-1" @click="confirmDelete = false">Cancelar</BaseButton>
        <BaseButton variant="danger" class="flex-1" :loading="deleting" @click="remove">Excluir</BaseButton>
      </template>
    </BaseModal>
  </AppLayout>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppLayout from '@/layouts/AppLayout.vue'
import PageTitle from '@/components/ui/PageTitle.vue'
import SkillModal from '@/components/character/SkillModal.vue'
import FormSkills from '@/components/character/form/FormSkills.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import BaseTextarea from '@/components/ui/BaseTextarea.vue'
import ChoiceCards from '@/components/ui/ChoiceCards.vue'
import SectionTitle from '@/components/ui/SectionTitle.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import { classesApi } from '@/api/classes.api'
import { systemsApi } from '@/api/systems.api'
import { useToast } from '@/composables/useToast'
import { CLASS_LIMITS, classPayload, classToForm, emptyClassForm, validateClassForm, type ClassForm, type ClassFormErrors } from '@/domain/classes'
import { officialSystemId, systemOptions } from '@/domain/systems'
import { skillResources, type SkillResourceOption } from '@/domain/skill-resource'
import { SPARK_ATTRIBUTE_LABELS, SPARK_ATTRIBUTE_NAMES, SPARK_ATTRIBUTES, sparkFormulaLabel } from '@/utils/spark'
import type { SkillDraft } from '@/types/character.types'
import type { SystemSummary } from '@/types/system.types'

const route = useRoute()
const router = useRouter()
const toast = useToast()

const SPARK_OPTIONS = SPARK_ATTRIBUTES.map((a) => ({
  value: a,
  label: `${SPARK_ATTRIBUTE_NAMES[a]} (${SPARK_ATTRIBUTE_LABELS[a]})`,
  hint: `Centelha = ${sparkFormulaLabel(a)}`,
}))

const isNew = computed(() => route.name === 'class-new')
const classId = computed(() => Number(route.params.id))

const form = ref<ClassForm>(emptyClassForm())
const systems = ref<SystemSummary[]>([])
/** Na edição: o sistema da classe e se ele tem Centelha (vêm da própria classe). */
const savedSystem = ref<{ name: string; usesSpark: boolean } | null>(null)
const errors = ref<ClassFormErrors>({})
const loading = ref(false)
const loadError = ref('')
const saving = ref(false)
const confirmDelete = ref(false)
const deleting = ref(false)

const systemChoices = computed(() => systemOptions(systems.value))
const systemName = computed(() => savedSystem.value?.name ?? systems.value.find((s) => s.id === form.value.systemId)?.name ?? '')
/** Só o RPG Maker (o oficial) tem Centelha e Brasa. */
const usesSpark = computed(() =>
  isNew.value ? !!systems.value.find((s) => s.id === form.value.systemId)?.official : (savedSystem.value?.usesSpark ?? false),
)

/** Fora do RPG Maker: os Recursos da ficha do sistema que as habilidades podem gastar (Mana, Energia…). */
const resources = ref<SkillResourceOption[]>([])

const name = computed({
  get: () => form.value.name,
  set: (value: string | number) => (form.value.name = String(value)),
})

// ── Habilidades ───────────────────────────────────────────
const showSkillModal = ref(false)
const editingSkill = ref<SkillDraft | null>(null)

function openSkill(skill: SkillDraft | null) {
  editingSkill.value = skill
  showSkillModal.value = true
}

function saveSkill(data: Omit<SkillDraft, 'tempId'>) {
  const target = editingSkill.value && form.value.skills.find((s) => s.tempId === editingSkill.value!.tempId)
  if (target) Object.assign(target, data)
  else form.value.skills.push({ ...data, tempId: crypto.randomUUID() })
  showSkillModal.value = false
}

function removeSkill(skill: SkillDraft) {
  form.value.skills = form.value.skills.filter((s) => s.tempId !== skill.tempId)
}

// ── Carregar, salvar, excluir ─────────────────────────────
watch(
  () => [isNew.value, classId.value] as const,
  async ([creating, id]) => {
    errors.value = {}
    loadError.value = ''
    loading.value = true
    try {
      if (creating) {
        systems.value = (await systemsApi.list()).data
        savedSystem.value = null
        form.value = emptyClassForm(Number(route.query.systemId) || officialSystemId(systems.value) || 0)
        return
      }
      const { data } = await classesApi.getById(id)
      if (!data.canEdit) {
        loadError.value = data.official
          ? 'As classes oficiais não podem ser editadas. Faça uma cópia para adaptar.'
          : 'Só quem criou a classe pode alterá-la. Faça uma cópia para adaptar.'
        return
      }
      form.value = classToForm(data)
      savedSystem.value = { name: data.system.name, usesSpark: data.usesSpark }
      resources.value = data.resources ?? []
    } catch (err) {
      loadError.value = err instanceof Error ? err.message : 'Não foi possível abrir a classe.'
    } finally {
      loading.value = false
    }
  },
  { immediate: true },
)

// Criando: os Recursos vêm da ficha do sistema escolhido (o RPG Maker usa Centelha e Brasa)
watch(
  () => [isNew.value, form.value.systemId, usesSpark.value] as const,
  async ([creating, systemId, spark]) => {
    if (!creating) return
    resources.value = []
    if (!systemId || spark) return
    try {
      const { data } = await systemsApi.get(systemId)
      if (form.value.systemId === systemId) resources.value = skillResources(data.sheetFields, data.baseParts ?? [], data.lifeField)
    } catch {
      // Sem a ficha do sistema, as habilidades ficam sem Recurso
    }
  },
)

async function save() {
  errors.value = validateClassForm(form.value, usesSpark.value)
  if (Object.keys(errors.value).length) {
    toast.error('Confira os campos destacados.')
    return
  }
  saving.value = true
  try {
    const payload = classPayload(form.value, usesSpark.value, isNew.value, resources.value)
    if (isNew.value) await classesApi.create(payload)
    else await classesApi.update(classId.value, payload)
    toast.success(isNew.value ? 'Classe criada!' : 'Classe salva.')
    router.push({ name: 'classes' })
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Não foi possível salvar a classe.')
  } finally {
    saving.value = false
  }
}

async function remove() {
  deleting.value = true
  try {
    await classesApi.remove(classId.value)
    toast.success('Classe excluída.')
    router.push({ name: 'classes' })
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Não foi possível excluir a classe.')
    confirmDelete.value = false
  } finally {
    deleting.value = false
  }
}
</script>
