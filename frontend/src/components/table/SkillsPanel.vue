<template>
  <TableDrawer title="Habilidades" icon="sparkles" @close="$emit('close')">
    <SheetPicker v-model="tokenId" :options="options" />

    <StateMessage v-if="loading && !sheet" tone="loading">Abrindo a ficha…</StateMessage>
    <template v-else-if="sheet && token">
      <!-- Quanto sobra para gastar: Centelha (azul) e Brasa (âmbar) -->
      <p v-if="token.spark !== null" class="mb-2 flex flex-wrap gap-1.5 text-sm text-fg-muted" data-testid="skills-spark">
        <span class="vtt-card flex items-center gap-1.5 px-2.5 py-1">
          <AppIcon name="sparkles" :size="14" class="text-spark" /> Centelha:
          <strong class="text-fg tabular-nums">{{ token.spark }} / {{ token.maxSpark }}</strong>
        </span>
        <span v-if="token.embers !== null" class="vtt-card flex items-center gap-1.5 px-2.5 py-1">
          <AppIcon name="flame" :size="14" class="text-ember" /> Brasa:
          <strong class="text-fg tabular-nums">{{ token.embers }} / {{ token.maxEmbers }}</strong>
        </span>
      </p>
      <p v-if="token.spark !== null" class="mb-4 text-xs leading-relaxed text-fg-muted">
        <strong class="text-fg">Usar</strong> gasta a Centelha. Habilidades não falham: se a descrição tiver dano (ex.: 1d8),
        ele é rolado direto. <strong class="text-ember">Aprimorar</strong> gasta também a Brasa e usa o dano do aprimoramento.
      </p>
      <template v-else>
        <p v-if="usedResources.length" class="mb-2 flex flex-wrap gap-1.5 text-sm text-fg-muted" data-testid="skills-resources">
          <span v-for="r in usedResources" :key="r.id" class="vtt-card px-2.5 py-1">
            {{ r.label }}: <strong class="text-fg tabular-nums">{{ r.value.current }} / {{ r.value.max }}</strong>
          </span>
        </p>
        <p class="mb-4 text-xs leading-relaxed text-fg-muted" data-testid="skills-no-spark">
          Habilidades não falham: <strong class="text-fg">Usar</strong> gasta o Recurso da habilidade (se ela tiver um), registra o uso no chat
          e, se a descrição tiver dano (ex.: 1d8), ele é rolado direto.
        </p>
      </template>

      <!-- Habilidades (da classe e do personagem) -->
      <ul v-if="sheet.skills.length" class="space-y-2">
        <li v-for="s in sheet.skills" :key="`${s.origin}-${s.id}`" class="vtt-card p-3">
          <div class="flex items-start gap-2">
            <div class="min-w-0 flex-1">
              <p class="font-semibold text-fg">{{ s.name }}</p>
              <p class="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs">
                <BaseBadge :tone="skillType(s.type).tone">{{ skillType(s.type).label }}</BaseBadge>
                <span v-if="s.sparkCost && token.spark !== null" class="font-semibold text-spark">{{ s.sparkCost }} Centelha</span>
                <span v-else-if="token.spark === null && costOf(s)" class="font-semibold text-accent">{{ resourceCostLabel(costOf(s)!) }}</span>
                <span v-if="s.origin === 'class'" class="text-fg-muted">da classe</span>
              </p>
            </div>
            <div v-if="s.type !== 'PASSIVA'" class="flex shrink-0 flex-col items-end gap-1">
              <BaseButton
                size="sm"
                :disabled="busy || skillUseProblem(s, token, false, sheet) !== null"
                :title="skillUseProblem(s, token, false, sheet) ?? useTitle(s)"
                @click="$emit('use-skill', s, false)"
              >
                Usar
              </BaseButton>
              <BaseButton
                v-if="canUpgrade(s) && token.spark !== null"
                size="sm"
                variant="secondary"
                :disabled="busy || skillUseProblem(s, token, true) !== null"
                :title="skillUseProblem(s, token, true) ?? `Aprimorar: gasta ${s.emberCost} Brasa além da Centelha`"
                @click="$emit('use-skill', s, true)"
              >
                <span class="text-ember">Aprimorar</span>
              </BaseButton>
            </div>
          </div>
          <button type="button" class="mt-1.5 text-xs font-semibold text-accent hover:underline" :aria-expanded="open.has(key(s))" @click="toggle(s)">
            {{ open.has(key(s)) ? 'Esconder descrição' : 'Ver descrição' }}
          </button>
          <div v-if="open.has(key(s))" class="mt-2 space-y-1 border-t border-line pt-2 text-sm whitespace-pre-line text-fg">
            <p>{{ s.description }}</p>
            <p v-if="s.upgradeDescription && token.spark !== null" class="text-fg-muted">
              <strong class="text-ember">Aprimorar ({{ s.emberCost }} Brasa):</strong> {{ s.upgradeDescription }}
            </p>
          </div>
        </li>
      </ul>
      <p v-else class="text-sm text-fg-muted">Este personagem ainda não tem habilidades.</p>

      <!-- Rolagens prontas (macros) -->
      <h3 class="vtt-label mt-6 mb-1">Rolagens prontas</h3>
      <p class="mb-2 text-xs text-fg-muted">Salve uma conta uma vez (ex.: ataque <code>1d20+3</code>, dano <code>1d8+2</code>, dois ataques <code>2#1d20+3</code>) e role com um toque.</p>
      <ul v-if="sheet.macros.length" class="mb-2 space-y-1">
        <li v-for="m in sheet.macros" :key="m.id" class="vtt-card flex items-center gap-2 px-2.5 py-1">
          <button
            type="button"
            class="flex min-w-0 flex-1 items-center gap-2 py-1 text-left hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
            :disabled="busy"
            :title="`Rolar ${m.formula}`"
            @click="$emit('roll-macro', m.id)"
          >
            <AppIcon name="dice" :size="16" class="shrink-0 text-accent" />
            <span class="min-w-0 flex-1 truncate font-semibold text-fg">{{ m.name }}</span>
            <code class="text-sm text-fg-muted">{{ m.formula }}</code>
          </button>
          <button type="button" class="rounded p-1 text-fg-muted hover:text-danger" :aria-label="`Apagar ${m.name}`" @click="$emit('remove-macro', m.id)">
            <AppIcon name="trash" :size="15" />
          </button>
        </li>
      </ul>
      <form class="grid grid-cols-[1fr_6.5rem_auto] items-end gap-2" @submit.prevent="add">
        <BaseInput v-model="macroName" label="Nome" :maxlength="60" placeholder="Ataque" />
        <BaseInput v-model="macroFormula" label="Rolagem" :maxlength="100" placeholder="1d20+3" />
        <BaseButton type="submit" size="icon" aria-label="Salvar rolagem pronta" :disabled="busy"><AppIcon name="plus" :size="18" /></BaseButton>
      </form>
    </template>
  </TableDrawer>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import TableDrawer from './TableDrawer.vue'
import SheetPicker from './SheetPicker.vue'
import { looksLikeRoll } from '@/domain/dice'
import { canUpgrade, skillUseProblem } from '@/domain/skill-use'
import { skillType } from '@/domain/labels'
import { resourceCostLabel, skillResourceCost, skillResources } from '@/domain/skill-resource'
import { resourceValue } from '@/domain/system-sheet'
import { useToast } from '@/composables/useToast'
import type { SheetSkill, TableSheet } from '@/types/play.types'
import type { BoardToken } from '@/types/table.types'

const props = defineProps<{ options: BoardToken[]; token: BoardToken | null; sheet: TableSheet | null; loading: boolean; busy: boolean }>()
const emit = defineEmits<{
  close: []
  'use-skill': [skill: SheetSkill, upgrade: boolean]
  'roll-macro': [macroId: number]
  'add-macro': [input: { name: string; formula: string }]
  'remove-macro': [macroId: number]
}>()
const tokenId = defineModel<number | null>('tokenId', { required: true })

const toast = useToast()

const open = reactive(new Set<string>())
const macroName = ref<string | number>('')
const macroFormula = ref<string | number>('')

/** Fora do RPG Maker: os Recursos da ficha que as habilidades podem gastar. */
const resources = computed(() =>
  props.sheet?.systemSheet ? skillResources(props.sheet.systemSheet.fields, props.sheet.baseParts ?? [], props.sheet.systemSheet.lifeField) : [],
)
const costOf = (s: SheetSkill) => skillResourceCost(s, resources.value)
/** Recursos gastos por alguma habilidade, com o valor atual da ficha. */
const usedResources = computed(() =>
  resources.value
    .filter((r) => props.sheet?.skills.some((s) => costOf(s)?.id === r.id))
    .map((r) => ({ ...r, value: resourceValue(props.sheet?.systemSheet?.values ?? {}, r.id) })),
)

function useTitle(s: SheetSkill) {
  if (props.token?.spark !== null) return 'Usar: gasta a Centelha e rola o dano, se houver'
  const cost = costOf(s)
  return cost ? `Usar: gasta ${resourceCostLabel(cost)} e rola o dano, se houver` : 'Usar: rola o dano, se houver'
}

const key = (s: SheetSkill) => `${s.origin}-${s.id}`
function toggle(s: SheetSkill) {
  if (open.has(key(s))) open.delete(key(s))
  else open.add(key(s))
}

function add() {
  const name = String(macroName.value).trim()
  const formula = String(macroFormula.value).trim()
  if (!name || !formula) return toast.error('Dê um nome e escreva a rolagem.')
  if (!looksLikeRoll(formula)) return toast.error('Rolagem inválida. Use algo como 1d20+3 (ou 3#1d20+3 para repetir).')
  emit('add-macro', { name, formula })
  macroName.value = ''
  macroFormula.value = ''
}
</script>
