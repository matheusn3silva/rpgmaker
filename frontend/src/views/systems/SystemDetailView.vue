<template>
  <AppLayout>
    <RouterLink
      :to="{ name: 'systems' }"
      class="mb-4 inline-flex items-center gap-1 rounded-md text-sm font-semibold text-fg-muted hover:text-fg focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
    >
      <AppIcon name="chevron-left" :size="16" /> Sistemas
    </RouterLink>

    <StateMessage v-if="loading" tone="loading">Abrindo o sistema...</StateMessage>

    <StateMessage v-else-if="error" tone="error">
      {{ error }}
      <template #action>
        <BaseButton variant="secondary" size="sm" @click="router.push({ name: 'systems' })">Ver os sistemas</BaseButton>
      </template>
    </StateMessage>

    <template v-else-if="system">
      <header class="mb-6">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0">
            <h1 class="break-words font-display text-2xl font-bold text-fg sm:text-3xl">{{ system.name }}</h1>
            <p class="mt-1 flex flex-wrap items-center gap-2 text-sm text-fg-muted">
              <BaseBadge :tone="system.official ? 'accent' : system.builtIn ? 'info' : system.isPublic ? 'success' : 'neutral'">{{ systemBadge(system) }}</BaseBadge>
              <span v-if="system.isMine && system.isPublic">Todos podem ver e usar</span>
              <span v-else-if="system.isMine">Só você vê e usa</span>
            </p>
          </div>
          <div class="flex shrink-0 flex-wrap gap-2">
            <BaseButton variant="secondary" size="sm" :loading="copying" @click="copy">
              <AppIcon name="copy" :size="15" /> Fazer uma cópia
            </BaseButton>
            <template v-if="system.canEdit">
              <BaseButton size="sm" @click="router.push({ name: 'system-edit', params: { id: system.id } })">
                <AppIcon name="edit" :size="15" /> Editar
              </BaseButton>
              <BaseButton variant="danger-ghost" size="sm" @click="confirmDelete = true">
                <AppIcon name="trash" :size="15" /> Excluir
              </BaseButton>
            </template>
          </div>
        </div>
        <p v-if="system.description" class="mt-3 text-fg-muted">{{ system.description }}</p>
      </header>

      <div class="space-y-5">
        <!-- O livro do oficial já explica os testes (com a tabela inteira) -->
        <BaseCard v-if="!system.official">
          <SectionTitle>Testes</SectionTitle>
          <p class="font-semibold text-fg">{{ rule.label }}</p>
          <p class="mt-1 text-fg-muted">{{ rule.description }}</p>
          <dl class="mt-3 grid gap-1.5 text-sm sm:grid-cols-3">
            <div v-for="m in TEST_MODES" :key="m" class="rounded-md bg-raised px-2.5 py-1.5">
              <dt class="font-semibold text-fg">{{ TEST_MODE_LABELS[m].label }}</dt>
              <dd class="text-fg-muted">{{ rule.modes[m] }}</dd>
            </div>
          </dl>
          <p class="mt-3 text-xs text-fg-muted">Na mesa, os testes dos atributos e das perícias da ficha seguem esta regra.</p>
          <p class="mt-1 text-xs text-fg-muted" data-testid="initiative-label">
            Iniciativa na batalha: <strong class="text-fg">{{ initiativeLabel ? `teste de ${initiativeLabel}` : 'cada um rola 1d20' }}</strong>
            (a ordem sai do resultado).
          </p>
        </BaseCard>

        <BaseCard v-if="!system.official" data-testid="system-base-parts">
          <SectionTitle>Ficha base do RPG Maker</SectionTitle>
          <p v-if="parts.length" class="mb-2 text-sm text-fg-muted">As fichas deste sistema usam estas partes da ficha do RPG Maker:</p>
          <p v-else class="text-sm text-fg-muted">As fichas deste sistema usam só os campos próprios (nada da ficha do RPG Maker além de nome, foto, raça e história).</p>
          <ul v-if="parts.length" class="flex flex-wrap gap-1.5">
            <li v-for="p in parts" :key="p" class="rounded-md border border-line bg-raised px-2.5 py-1 text-sm text-fg">{{ basePartLabel(p) }}</li>
          </ul>
          <p v-if="!parts.includes('ATRIBUTOS')" class="mt-3 text-sm text-fg-muted">
            Vida na mesa: <strong class="text-fg">{{ lifeLabel ?? 'nenhuma (a peça fica sem Vida)' }}</strong>
          </p>
        </BaseCard>

        <BaseCard v-for="sheet in fieldSheets" :key="sheet.title" :data-testid="sheet.testid">
          <SectionTitle>{{ sheet.title }}</SectionTitle>
          <p class="mb-3 text-sm text-fg-muted">{{ sheet.hint }}</p>
          <dl class="space-y-2">
            <!-- Com seções, cada uma com os seus campos (e o tipo de cada um); sem seções, os grupos por tipo -->
            <div v-for="section in sheetSections(sheet.fields)" :key="section.key">
              <dt v-if="section.title" class="text-xs font-semibold tracking-wide text-fg-muted uppercase">{{ section.title }}</dt>
              <dd class="mt-1 flex flex-wrap gap-1.5">
                <span v-for="field in section.fields" :key="field.id" class="rounded-md border border-line bg-raised px-2.5 py-1 text-sm text-fg">
                  {{ field.label }}<span v-if="usesSections(sheet.fields)" class="text-fg-muted"> · {{ sheetFieldTypeInfo(field.type).label }}</span
                  ><span v-if="fieldAttributeLabel(sheet.fields, field)" class="text-fg-muted"> · {{ fieldAttributeLabel(sheet.fields, field) }}</span
                  ><span v-if="fieldDetail(field)" class="text-fg-muted"> · {{ fieldDetail(field) }}</span>
                </span>
              </dd>
            </div>
          </dl>
        </BaseCard>

        <BaseCard v-if="system.quickRolls.length">
          <SectionTitle>Rolagens rápidas</SectionTitle>
          <p class="mb-3 text-sm text-fg-muted">Aparecem como botões no chat de todas as mesas que usam este sistema.</p>
          <ul class="flex flex-wrap gap-2">
            <li v-for="(q, i) in system.quickRolls" :key="i" class="rounded-md border border-accent/40 bg-accent-soft px-2.5 py-1 text-sm">
              <span class="font-semibold text-fg">{{ q.name }}</span>
              <code class="ml-1.5 text-fg-muted">{{ q.formula }}</code>
            </li>
          </ul>
        </BaseCard>

        <BaseCard v-if="system.official">
          <OfficialRulebook />
        </BaseCard>
        <BaseCard v-else>
          <SectionTitle>Regras</SectionTitle>
          <div v-if="system.rules.trim()" class="prose-rpg break-words" v-html="rulesHtml" />
          <p v-else class="text-fg-muted">
            {{ system.canEdit ? 'Você ainda não escreveu as regras. Toque em Editar para escrever.' : 'O criador ainda não escreveu as regras.' }}
          </p>
        </BaseCard>
      </div>
    </template>

    <BaseModal v-if="confirmDelete && system" size="sm" title="Excluir sistema?" @close="confirmDelete = false">
      <p class="text-fg-muted">
        <strong class="text-fg">{{ system.name }}</strong> será excluído. Se alguma mesa usa este sistema, troque o sistema dela antes.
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
import OfficialRulebook from '@/components/system/OfficialRulebook.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import SectionTitle from '@/components/ui/SectionTitle.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import { systemsApi } from '@/api/systems.api'
import { useToast } from '@/composables/useToast'
import { systemBadge } from '@/domain/systems'
import {
  basePartLabel,
  fieldAttributeLabel,
  fieldDetail,
  initiativeAttributeLabel,
  partsOf,
  sheetFieldTypeInfo,
  sheetSections,
  usesSections,
} from '@/domain/system-sheet'
import { TEST_MODE_LABELS, TEST_MODES, testRuleInfo } from '@/domain/test-rules'
import { renderMarkdown } from '@/utils/markdown'
import type { SystemDetail } from '@/types/system.types'

const route = useRoute()
const router = useRouter()
const toast = useToast()

const system = ref<SystemDetail | null>(null)
const loading = ref(true)
const error = ref('')
const copying = ref(false)
const confirmDelete = ref(false)
const deleting = ref(false)

const rule = computed(() => testRuleInfo(system.value?.testRule))
const parts = computed(() => partsOf(system.value))
/** Ficha do sistema e ficha de NPC (só as que têm campos). */
const fieldSheets = computed(() =>
  [
    { title: 'Ficha do sistema', hint: 'Campos que toda ficha deste sistema ganha.', fields: system.value?.sheetFields ?? [], testid: 'system-fields' },
    { title: 'Ficha de NPC', hint: 'Campos da ficha dos NPCs deste sistema.', fields: system.value?.npcFields ?? [], testid: 'npc-fields' },
  ].filter((s) => s.fields.length),
)
const lifeLabel = computed(() => system.value?.sheetFields.find((f) => f.id === system.value?.lifeField)?.label ?? null)
const initiativeLabel = computed(() =>
  system.value ? initiativeAttributeLabel(system.value.sheetFields ?? [], parts.value, system.value.initiativeField ?? null) : null,
)
const rulesHtml = computed(() => renderMarkdown(system.value?.rules))

async function load(id: number) {
  loading.value = true
  error.value = ''
  try {
    system.value = (await systemsApi.get(id)).data
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Não foi possível abrir o sistema.'
  } finally {
    loading.value = false
  }
}

watch(
  () => Number(route.params.id),
  (id) => id && load(id),
  { immediate: true },
)

async function copy() {
  if (!system.value) return
  copying.value = true
  try {
    const { data } = await systemsApi.copy(system.value.id)
    toast.success('Cópia criada. Agora é só adaptar.')
    router.push({ name: 'system-edit', params: { id: data.id } })
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Não foi possível copiar o sistema.')
  } finally {
    copying.value = false
  }
}

async function remove() {
  if (!system.value) return
  deleting.value = true
  try {
    await systemsApi.remove(system.value.id)
    toast.success('Sistema excluído.')
    router.push({ name: 'systems' })
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Não foi possível excluir o sistema.')
    confirmDelete.value = false
  } finally {
    deleting.value = false
  }
}
</script>
