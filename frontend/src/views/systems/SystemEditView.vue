<template>
  <AppLayout>
    <RouterLink
      :to="isNew ? { name: 'systems' } : { name: 'system-details', params: { id: systemId } }"
      class="mb-4 inline-flex items-center gap-1 rounded-md text-sm font-semibold text-fg-muted hover:text-fg focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
    >
      <AppIcon name="chevron-left" :size="16" /> {{ isNew ? 'Sistemas' : 'Voltar ao sistema' }}
    </RouterLink>

    <h1 class="mb-5 font-display text-2xl font-bold text-fg sm:text-3xl">{{ isNew ? 'Criar sistema' : 'Editar sistema' }}</h1>

    <StateMessage v-if="loading" tone="loading">Abrindo o sistema...</StateMessage>
    <StateMessage v-else-if="loadError" tone="error">{{ loadError }}</StateMessage>

    <form v-else class="space-y-5" novalidate @submit.prevent="save">
      <BaseCard class="space-y-4">
        <SectionTitle>Sobre o sistema</SectionTitle>
        <BaseInput v-model="name" label="Nome" required :maxlength="SYSTEM_LIMITS.name" placeholder="Ex.: Horror na Cidade" :error="errors.name" />
        <BaseTextarea
          v-model="form.description"
          label="Descrição curta"
          :rows="3"
          :maxlength="SYSTEM_LIMITS.description"
          placeholder="Uma ou duas frases: o clima, a época, o que os personagens fazem."
          :hint="`${form.description.length}/${SYSTEM_LIMITS.description}`"
          :error="errors.description"
        />
        <label class="flex cursor-pointer items-start gap-3 rounded-md border border-line bg-raised px-3 py-2.5">
          <input v-model="form.isPublic" type="checkbox" class="mt-1 size-4 shrink-0 accent-(--c-accent-bg)" />
          <span>
            <span class="block font-semibold text-fg">Compartilhar com a comunidade</span>
            <span class="block text-sm text-fg-muted">Todos poderão ver, copiar e usar este sistema nas mesas deles. Só você edita.</span>
          </span>
        </label>
      </BaseCard>

      <BaseCard class="space-y-3">
        <SectionTitle>Testes</SectionTitle>
        <BaseSelect v-model="form.testRule" label="Como os testes são rolados" :options="testRuleOptions()" />
        <p class="rounded-md bg-raised px-3 py-2 text-sm text-fg-muted">{{ rule.description }}</p>
        <p class="text-xs text-fg-muted">Na mesa, esta regra vale para os atributos e as perícias da ficha base e para os da ficha do sistema (abaixo).</p>
      </BaseCard>

      <BaseCard class="space-y-3">
        <SectionTitle>Ficha base do RPG Maker</SectionTitle>
        <p class="text-sm text-fg-muted">
          Quais partes da ficha do RPG Maker as fichas deste sistema usam. Desligue tudo para usar só os campos próprios (abaixo). Nome, foto, raça, história e
          inventário sempre aparecem. Centelha e Brasa são só do RPG Maker: as classes deste sistema você cria no menu <strong class="text-fg">Classes</strong>.
        </p>
        <div class="grid gap-2 sm:grid-cols-2" role="group" aria-label="Partes da ficha base" data-testid="base-parts">
          <label
            v-for="p in USER_BASE_PARTS"
            :key="p.part"
            class="flex cursor-pointer items-start gap-3 rounded-md border border-line bg-raised px-3 py-2.5"
            :data-testid="`base-part-${p.part}`"
          >
            <input
              type="checkbox"
              class="mt-1 size-4 shrink-0 accent-(--c-accent-bg)"
              :checked="form.baseParts.includes(p.part)"
              @change="togglePart(p.part, ($event.target as HTMLInputElement).checked)"
            />
            <span>
              <span class="block font-semibold text-fg">{{ p.label }}</span>
              <span class="block text-sm text-fg-muted">{{ p.hint }}</span>
              <span v-if="BASE_PART_NEEDS[p.part]" class="block text-xs text-fg-muted">Precisa de {{ basePartLabel(BASE_PART_NEEDS[p.part]!) }}.</span>
            </span>
          </label>
        </div>
        <div v-if="!form.baseParts.includes('ATRIBUTOS')" class="space-y-1.5" data-testid="life-field">
          <BaseSelect v-model="lifeField" label="Vida na mesa" :options="lifeOptions" />
          <p class="text-xs text-fg-muted">
            Sem os Atributos, a Vida da peça na mesa (barra, dano e cura) vem de um campo <strong class="text-fg">Recurso</strong> da ficha do sistema, como
            <code>Pontos de Vida</code>.
          </p>
        </div>
        <div class="space-y-1.5" data-testid="initiative-field">
          <BaseSelect v-model="initiativeField" label="Iniciativa na mesa" :options="initiativeOptions" />
          <p class="text-xs text-fg-muted">
            Na batalha, cada um faz um teste deste atributo e a ordem sai do resultado. Para escolher outro, crie um campo
            <strong class="text-fg">Atributo</strong> na ficha do sistema.
          </p>
        </div>
      </BaseCard>

      <BaseCard class="space-y-3">
        <SectionTitle>Ficha do sistema</SectionTitle>
        <p class="text-sm text-fg-muted">
          Campos próprios que toda ficha deste sistema ganha, além das partes da ficha base escolhidas acima. Ex.: <code>Sanidade</code> (Recurso),
          <code>Furtividade</code> (Perícia), <code>Antecedente</code> (Texto).
        </p>
        <ul v-if="form.sheetFields.length" class="space-y-2">
          <li v-for="(field, i) in form.sheetFields" :key="field.id ?? `novo-${i}`" class="flex flex-wrap items-start gap-2 sm:flex-nowrap" :data-testid="`sheet-field-${i}`">
            <input
              v-model="field.label"
              type="text"
              :aria-label="`Nome do campo ${i + 1}`"
              placeholder="Nome do campo"
              :maxlength="SHEET_LIMITS.label"
              :class="[fieldClasses, 'min-w-0 flex-1 basis-full border-line sm:basis-0']"
            />
            <!-- Largura fixa no computador (o fieldClasses traz w-full); no celular, divide a linha com os botões -->
            <div class="min-w-0 flex-1 sm:w-40 sm:flex-none">
              <select v-model="field.type" :aria-label="`Tipo do campo ${field.label || i + 1}`" :class="[fieldClasses, 'border-line']">
                <option v-for="t in SHEET_FIELD_TYPES" :key="t.type" :value="t.type">{{ t.label }}</option>
              </select>
            </div>
            <!-- Perícia: o atributo dela (as regras estilo D&D e Ordem Paranormal usam no teste) -->
            <div v-if="field.type === 'PERICIA' && attributes.length" class="min-w-0 flex-1 sm:w-40 sm:flex-none">
              <select
                :value="field.attribute ?? ''"
                :aria-label="`Atributo da perícia ${field.label || i + 1}`"
                :class="[fieldClasses, 'border-line']"
                :data-testid="`field-attribute-${i}`"
                @change="field.attribute = ($event.target as HTMLSelectElement).value || undefined"
              >
                <option value="">Sem atributo</option>
                <option v-for="a in attributes" :key="a.id" :value="a.id">{{ a.label }}</option>
              </select>
            </div>
            <div class="flex shrink-0 gap-1">
              <BaseButton variant="ghost" size="icon" :disabled="i === 0" :aria-label="`Subir ${field.label || 'o campo'}`" @click="move(i, -1)">
                <AppIcon name="chevron-up" :size="16" />
              </BaseButton>
              <BaseButton
                variant="ghost"
                size="icon"
                :disabled="i === form.sheetFields.length - 1"
                :aria-label="`Descer ${field.label || 'o campo'}`"
                @click="move(i, 1)"
              >
                <AppIcon name="chevron-down" :size="16" />
              </BaseButton>
              <BaseButton variant="danger-ghost" size="icon" :aria-label="`Remover o campo ${field.label || i + 1}`" @click="form.sheetFields.splice(i, 1)">
                <AppIcon name="trash" :size="16" />
              </BaseButton>
            </div>
          </li>
        </ul>
        <ul class="space-y-0.5 text-xs text-fg-muted">
          <li v-for="t in SHEET_FIELD_TYPES" :key="t.type"><strong class="text-fg">{{ t.label }}:</strong> {{ t.hint }}</li>
        </ul>
        <p v-if="!isNew && form.sheetFields.length" class="text-xs text-fg-muted">Remover um campo esconde o valor dele em todas as fichas do sistema.</p>
        <p v-if="errors.sheetFields" class="text-sm text-danger">{{ errors.sheetFields }}</p>
        <BaseButton
          v-if="form.sheetFields.length < SHEET_LIMITS.fields"
          variant="secondary"
          size="sm"
          @click="form.sheetFields.push({ id: newFieldId(form.sheetFields.map((f) => f.id)), label: '', type: 'ATRIBUTO' })"
        >
          <AppIcon name="plus" :size="15" /> Adicionar campo
        </BaseButton>
      </BaseCard>

      <BaseCard class="space-y-3">
        <SectionTitle>Rolagens rápidas</SectionTitle>
        <p class="text-sm text-fg-muted">
          Viram botões no chat de toda mesa que usa o sistema. Ex.: <code>Sanidade</code> · <code>1d100</code>,
          <code>Dano de queda</code> · <code>1d6</code>.
        </p>
        <ul v-if="form.quickRolls.length" class="space-y-2">
          <li v-for="(q, i) in form.quickRolls" :key="i" class="flex items-start gap-2">
            <input
              v-model="q.name"
              type="text"
              :aria-label="`Nome da rolagem ${i + 1}`"
              placeholder="Nome"
              :maxlength="SYSTEM_LIMITS.quickRollName"
              :class="[fieldClasses, 'min-w-0 flex-[3] border-line']"
            />
            <input
              v-model="q.formula"
              type="text"
              :aria-label="`Fórmula da rolagem ${i + 1}`"
              placeholder="1d20+3"
              autocomplete="off"
              :maxlength="SYSTEM_LIMITS.quickRollFormula"
              :class="[fieldClasses, 'min-w-0 flex-[2] border-line font-mono']"
            />
            <BaseButton variant="danger-ghost" size="icon" :aria-label="`Remover a rolagem ${q.name || i + 1}`" @click="form.quickRolls.splice(i, 1)">
              <AppIcon name="trash" :size="16" />
            </BaseButton>
          </li>
        </ul>
        <p v-if="errors.quickRolls" class="text-sm text-danger">{{ errors.quickRolls }}</p>
        <BaseButton
          v-if="form.quickRolls.length < SYSTEM_LIMITS.quickRolls"
          variant="secondary"
          size="sm"
          @click="form.quickRolls.push({ name: '', formula: '' })"
        >
          <AppIcon name="plus" :size="15" /> Adicionar rolagem
        </BaseButton>
      </BaseCard>

      <BaseCard class="space-y-3">
        <SectionTitle>Livro de regras</SectionTitle>
        <p class="text-sm text-fg-muted">Tudo o que os jogadores precisam saber: criação de personagem, combate, recursos, condições…</p>
        <FormHistory v-model="form.rules" :placeholder="RULES_PLACEHOLDER" />
        <p v-if="errors.rules" class="text-sm text-danger">{{ errors.rules }}</p>
      </BaseCard>

      <div class="flex justify-end gap-2">
        <BaseButton variant="secondary" @click="cancel">Cancelar</BaseButton>
        <BaseButton type="submit" :loading="saving">{{ isNew ? 'Criar sistema' : 'Salvar' }}</BaseButton>
      </div>
    </form>
  </AppLayout>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppLayout from '@/layouts/AppLayout.vue'
import FormHistory from '@/components/character/form/FormHistory.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import BaseTextarea from '@/components/ui/BaseTextarea.vue'
import SectionTitle from '@/components/ui/SectionTitle.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import { fieldClasses } from '@/components/ui/field-classes'
import { systemsApi } from '@/api/systems.api'
import { useToast } from '@/composables/useToast'
import {
  emptySystemForm,
  SYSTEM_LIMITS,
  systemPayload,
  systemToForm,
  validateSystemForm,
  type SystemFormErrors,
} from '@/domain/systems'
import { testRuleInfo, testRuleOptions } from '@/domain/test-rules'
import {
  BASE_PART_NEEDS,
  USER_BASE_PARTS,
  basePartLabel,
  initiativeFieldOptions,
  lifeFieldOptions,
  moveField,
  newFieldId,
  SHEET_FIELD_TYPES,
  SHEET_LIMITS,
  toggleBasePart,
  attributeOptions,
} from '@/domain/system-sheet'
import type { BasePart, SystemInput } from '@/types/system.types'

const route = useRoute()
const router = useRouter()
const toast = useToast()

const RULES_PLACEHOLDER = `# Criação de personagem
Distribua 60 pontos entre os atributos...

## Combate
- Cada rodada tem uma ação e um movimento`

const isNew = computed(() => route.name === 'system-new')
const systemId = computed(() => Number(route.params.id))

const form = ref<SystemInput>(emptySystemForm())
const errors = ref<SystemFormErrors>({})
const loading = ref(false)
const loadError = ref('')
const saving = ref(false)

/** O BaseInput devolve string | number; o nome é sempre texto. */
const name = computed({
  get: () => form.value.name,
  set: (value: string | number) => (form.value.name = String(value)),
})
const rule = computed(() => testRuleInfo(form.value.testRule))

function togglePart(part: BasePart, on: boolean) {
  form.value.baseParts = toggleBasePart(form.value.baseParts, part, on)
}

/** "Vida na mesa": nenhum ou um dos Recursos da ficha do sistema (o select usa texto). */
const lifeOptions = computed(() => [{ value: '', label: 'Nenhuma (a peça fica sem Vida)' }, ...lifeFieldOptions(form.value.sheetFields).map((o) => ({ value: o.id, label: o.label }))])
const lifeField = computed({
  get: () => form.value.lifeField ?? '',
  set: (value: string) => (form.value.lifeField = value || null),
})

/** "Iniciativa na mesa": a DES da ficha base (ou 1d20, sem os Atributos) ou um Atributo do sistema. */
const initiativeOptions = computed(() => [
  { value: '', label: form.value.baseParts.includes('ATRIBUTOS') ? 'DES (da ficha base)' : 'Nenhum (cada um rola 1d20)' },
  ...initiativeFieldOptions(form.value.sheetFields).map((o) => ({ value: o.id, label: o.label })),
])
const initiativeField = computed({
  get: () => form.value.initiativeField ?? '',
  set: (value: string) => (form.value.initiativeField = value || null),
})

/** Atributos da lista, para ligar cada perícia ao seu. */
const attributes = computed(() => attributeOptions(form.value.sheetFields))

function move(index: number, direction: -1 | 1) {
  form.value.sheetFields = moveField(form.value.sheetFields, index, direction)
}

watch(
  () => [isNew.value, systemId.value] as const,
  async ([creating, id]) => {
    errors.value = {}
    loadError.value = ''
    if (creating) {
      form.value = emptySystemForm()
      return
    }
    loading.value = true
    try {
      const { data } = await systemsApi.get(id)
      if (!data.canEdit) {
        loadError.value = data.official
          ? 'O sistema oficial não pode ser editado. Faça uma cópia para adaptar.'
          : data.builtIn
            ? 'Os sistemas prontos não podem ser editados. Faça uma cópia para adaptar.'
            : 'Só quem criou o sistema pode alterá-lo.'
        return
      }
      form.value = systemToForm(data)
    } catch (err) {
      loadError.value = err instanceof Error ? err.message : 'Não foi possível abrir o sistema.'
    } finally {
      loading.value = false
    }
  },
  { immediate: true },
)

async function save() {
  errors.value = validateSystemForm(form.value)
  if (Object.keys(errors.value).length) {
    toast.error('Confira os campos destacados.')
    return
  }
  saving.value = true
  try {
    const payload = systemPayload(form.value)
    const { data } = isNew.value ? await systemsApi.create(payload) : await systemsApi.update(systemId.value, payload)
    toast.success(isNew.value ? 'Sistema criado!' : 'Sistema salvo.')
    router.push({ name: 'system-details', params: { id: data.id } })
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Não foi possível salvar o sistema.')
  } finally {
    saving.value = false
  }
}

function cancel() {
  router.push(isNew.value ? { name: 'systems' } : { name: 'system-details', params: { id: systemId.value } })
}
</script>
