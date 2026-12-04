<template>
  <FloatingPanel title="Ficha" icon="scroll" @close="$emit('close')">
    <SheetPicker v-model="tokenId" :options="options" />

    <StateMessage v-if="loading && !sheet" tone="loading">Abrindo a ficha…</StateMessage>
    <template v-else-if="sheet && token">
      <div class="mb-3 flex items-center gap-3">
        <CharacterAvatar :src="sheet.photoUrl" :name="sheet.name" :archetype="sheet.archetype" size="sm" />
        <div class="min-w-0">
          <p class="truncate font-semibold text-fg">{{ sheet.name }}</p>
          <p class="truncate text-sm text-fg-muted">{{ sheet.className }} · Grau {{ sheet.level }}</p>
        </div>
      </div>

      <!-- Vida e Centelha da mesa (editáveis) -->
      <div class="space-y-3">
        <ResourceBar label="Vida" kind="hp" :value="token.hp" :max="token.maxHp" editable @change="$emit('update', { hp: $event })" />
        <ResourceBar
          v-if="token.spark !== null && token.maxSpark !== null"
          label="Centelha"
          kind="spark"
          :value="token.spark"
          :max="token.maxSpark"
          editable
          @change="$emit('update', { spark: $event })"
        />
      </div>

      <dl v-if="sheet.status" class="mt-3 grid grid-cols-4 gap-1.5 text-center">
        <div v-for="s in statusList" :key="s.label" class="rounded-md border border-line bg-raised px-1 py-1.5">
          <dt class="text-[0.7rem] font-semibold tracking-wide text-fg-muted uppercase">{{ s.label }}</dt>
          <dd class="text-lg font-bold text-fg tabular-nums">{{ s.value }}</dd>
        </div>
      </dl>

      <!-- Atributos -->
      <h3 class="mt-4 mb-1.5 text-sm font-semibold text-fg-muted">Atributos</h3>
      <dl v-if="sheet.attributes" class="grid grid-cols-4 gap-1.5 text-center">
        <div v-for="a in ATTRIBUTES" :key="a.key" class="rounded-md border border-line px-1 py-1.5" :title="a.label">
          <dt class="text-[0.7rem] font-semibold tracking-wide text-fg-muted">{{ a.abbr }}</dt>
          <dd class="text-lg font-bold text-fg tabular-nums">{{ sheet.attributes[a.key] }}</dd>
        </div>
      </dl>

      <!-- Perícias: toque para rolar -->
      <div class="mt-4 mb-1.5 flex items-center gap-2">
        <h3 class="mr-auto text-sm font-semibold text-fg-muted">Perícias</h3>
        <label class="text-xs text-fg-muted" :for="dieId">Dado</label>
        <select
          :id="dieId"
          v-model.number="die"
          class="h-8 cursor-pointer rounded-md border border-line bg-surface px-1.5 text-sm font-bold text-fg focus:border-accent focus:outline-none"
        >
          <option v-for="d in ROLL_DICE" :key="d" :value="d">d{{ d }}</option>
        </select>
      </div>
      <p class="mb-2 text-xs text-fg-muted">Toque numa perícia para rolar <strong class="text-fg">1d{{ die }} + valor</strong>. O resultado vai para o chat.</p>

      <div v-for="group in groups" :key="group.category" class="mb-2">
        <p class="mb-1 text-xs font-semibold tracking-wide text-fg-muted uppercase">{{ group.label }}</p>
        <ul class="grid grid-cols-1 gap-1 min-[380px]:grid-cols-2">
          <li v-for="p in group.items" :key="p.id">
            <button
              type="button"
              class="flex w-full items-center gap-2 rounded-md border border-line px-2 py-1.5 text-left hover:border-accent hover:bg-accent-soft focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none disabled:opacity-50"
              :disabled="rolling"
              :title="`Rolar ${proficiencyFormula(p.value, die)}`"
              @click="$emit('roll-proficiency', p.id, die)"
            >
              <span class="min-w-0 flex-1 truncate text-sm text-fg">{{ p.name }}</span>
              <span class="text-sm font-bold text-fg tabular-nums" :class="p.value ? '' : 'text-fg-muted'">{{ p.value > 0 ? `+${p.value}` : p.value }}</span>
            </button>
          </li>
        </ul>
      </div>
      <button type="button" class="mt-1 text-sm font-semibold text-accent hover:underline" @click="showAll = !showAll">
        {{ showAll ? 'Mostrar só as perícias com pontos' : 'Mostrar todas as perícias' }}
      </button>
    </template>
  </FloatingPanel>
</template>

<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import CharacterAvatar from '@/components/character/CharacterAvatar.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import FloatingPanel from './FloatingPanel.vue'
import ResourceBar from './ResourceBar.vue'
import SheetPicker from './SheetPicker.vue'
import { proficienciesApi } from '@/api/proficiencies.api'
import { DEFAULT_ROLL_DIE, proficiencyFormula, ROLL_DICE } from '@/domain/dice'
import { ATTRIBUTES, groupByCategory } from '@/domain/labels'
import type { Proficiency } from '@/types/character.types'
import type { TableSheet } from '@/types/play.types'
import type { BoardToken, TokenUpdateInput } from '@/types/table.types'

const props = defineProps<{
  options: BoardToken[]
  token: BoardToken | null
  sheet: TableSheet | null
  loading: boolean
  rolling: boolean
}>()
defineEmits<{ close: []; update: [input: TokenUpdateInput]; 'roll-proficiency': [proficiencyId: number, sides: number] }>()
const tokenId = defineModel<number | null>('tokenId', { required: true })

const dieId = useId()
const DIE_KEY = 'rpgmaker.table.rollDie'
const die = ref<number>(Number(localStorage.getItem(DIE_KEY)) || DEFAULT_ROLL_DIE)
watch(die, (value) => localStorage.setItem(DIE_KEY, String(value)))

const showAll = ref(false)
const allProficiencies = ref<Proficiency[]>([])
watch(showAll, async (all) => {
  if (all && !allProficiencies.value.length) allProficiencies.value = (await proficienciesApi.getAll()).data
})

const statusList = computed(() => {
  const s = props.sheet?.status
  if (!s) return []
  return [
    { label: 'Brasa', value: s.embers },
    { label: 'Alma', value: s.soul },
    { label: 'Inic.', value: s.initiative },
    { label: 'Mov.', value: s.movement },
  ]
})

/** Perícias do personagem (com pontos) ou todas, agrupadas por categoria. */
const groups = computed(() => {
  const own = props.sheet?.proficiencies ?? []
  const list = showAll.value
    ? allProficiencies.value.map((p) => ({ ...p, value: own.find((o) => o.id === p.id)?.value ?? 0 }))
    : own.filter((p) => p.value !== 0)
  return groupByCategory(list, (p) => p.category)
})
</script>
