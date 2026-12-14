<template>
  <!--
    Ficha de NPC (leitura; só o Mestre). Na mesa, os ataques rolam o dano. Fora do RPG Maker, no
    lugar da ficha do PDF vem a ficha de NPC do sistema (Atributos e Perícias rolam o teste).
  -->
  <div class="space-y-4">
    <div class="flex flex-wrap items-center gap-2">
      <!-- Categoria (só o Mestre vê a ficha de NPC) -->
      <span class="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-semibold" :class="category.badge" data-testid="npc-category-badge">
        <span class="size-2 rounded-full" :class="category.dot" aria-hidden="true" />{{ category.label }}
      </span>
      <template v-if="pdf">
        <BaseBadge tone="info">{{ IMPORTANCE_INFO[npc.importance].label }}</BaseBadge>
        <BaseBadge :tone="RELATION_INFO[npc.relation].tone">Relação: {{ RELATION_INFO[npc.relation].label }}</BaseBadge>
      </template>
      <span v-if="pdf && npc.location" class="flex items-center gap-1 text-sm text-fg-muted"><AppIcon name="map-pin" :size="14" /> {{ npc.location }}</span>
    </div>

    <!-- Números do NPC (a Vida aparece na barra da peça) -->
    <p v-if="numbers.length" class="flex flex-wrap gap-x-4 gap-y-1 text-sm text-fg" data-testid="npc-numbers">
      <span v-for="n in numbers" :key="n.label">{{ n.label }} <strong class="tabular-nums">{{ n.value }}</strong></span>
    </p>

    <dl class="grid gap-x-6 gap-y-3" :class="!compact && 'sm:grid-cols-2'">
      <div v-for="f in texts" :key="f.label" :class="f.wide && !compact && 'sm:col-span-2'">
        <dt class="mb-0.5 text-xs tracking-wider text-fg-faint uppercase">{{ f.label }}</dt>
        <dd class="text-sm whitespace-pre-line text-fg">{{ f.value }}</dd>
      </div>
    </dl>

    <!-- Ficha de NPC do sistema -->
    <section v-if="systemSections.length" class="space-y-2" data-testid="npc-system-fields">
      <div v-for="section in systemSections" :key="section.key">
        <h3 v-if="section.title" class="mb-1 text-xs tracking-wider text-fg-faint uppercase">{{ section.title }}</h3>
        <ul class="grid grid-cols-1 gap-1" :class="!compact && 'sm:grid-cols-2'">
          <li v-for="field in section.fields" :key="field.id" :class="!compact && (field.type === 'TEXTO' || field.type === 'LISTA') && 'sm:col-span-2'">
            <SheetListRows
              v-if="field.type === 'LISTA'"
              :field="field"
              :values="values"
              :context="context"
              :rollable="rollable"
              :busy="busy"
              @roll="(row, column) => $emit('roll-list', field.id, row, column)"
            />
            <button
              v-else-if="rollable && (isRollable(field.type) || field.type === 'ROLAGEM')"
              type="button"
              class="flex w-full items-center gap-2 rounded-md border border-line px-2.5 py-1.5 text-left text-sm hover:border-accent hover:bg-accent-soft focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none disabled:opacity-60"
              :disabled="busy"
              :title="field.type === 'ROLAGEM' ? `Rolar ${field.label}` : `Teste de ${field.label}`"
              :data-testid="`npc-field-${field.id}`"
              @click="$emit('roll-field', field.id)"
            >
              <AppIcon name="dice" :size="15" class="shrink-0 text-accent" />
              <span class="min-w-0 flex-1 truncate text-fg">{{ field.label }}</span>
              <strong class="text-fg tabular-nums">{{ displayValue(field, values, context) }}</strong>
            </button>
            <div v-else class="flex items-start gap-2 rounded-md border border-line px-2.5 py-1.5 text-sm">
              <span class="min-w-0 flex-1 text-fg">{{ field.label }}</span>
              <strong class="text-right break-words whitespace-pre-line text-fg" :class="field.type !== 'TEXTO' && 'tabular-nums'" :title="field.formula">{{
                displayValue(field, values, context)
              }}</strong>
            </div>
          </li>
        </ul>
      </div>
    </section>

    <section v-if="npc.secrets.length && pdf">
      <h3 class="mb-1 flex items-center gap-1.5 text-xs tracking-wider text-fg-faint uppercase">
        <AppIcon name="eye-off" :size="13" /> {{ npc.secrets.length === 1 ? 'Segredo' : 'Segredos' }}
      </h3>
      <ul class="space-y-1">
        <li v-for="(s, i) in npc.secrets" :key="i" class="rounded-md border border-line bg-raised px-2.5 py-1.5 text-sm whitespace-pre-line text-fg">{{ s }}</li>
      </ul>
    </section>

    <section v-if="npc.connections.length && pdf">
      <h3 class="mb-1 text-xs tracking-wider text-fg-faint uppercase">Conexões</h3>
      <ul class="space-y-1 text-sm">
        <li v-for="(c, i) in npc.connections" :key="i"><strong class="text-fg">{{ c.name }}</strong><span v-if="c.nature" class="text-fg-muted"> — {{ c.nature }}</span></li>
      </ul>
    </section>

    <section v-if="npc.hooks.length && pdf">
      <h3 class="mb-1 text-xs tracking-wider text-fg-faint uppercase">Ganchos com os jogadores</h3>
      <ul class="space-y-1 text-sm">
        <li v-for="(h, i) in npc.hooks" :key="i"><strong class="text-fg">{{ h.character || '—' }}</strong><span v-if="h.hook" class="text-fg-muted"> — {{ h.hook }}</span></li>
      </ul>
    </section>

    <section v-if="npc.attacks.length">
      <h3 class="mb-1 text-xs tracking-wider text-fg-faint uppercase">Ataques</h3>
      <ul class="space-y-1.5">
        <li v-for="(a, i) in npc.attacks" :key="i">
          <component
            :is="rollable && formulaIn(a.damage) ? 'button' : 'div'"
            :type="rollable && formulaIn(a.damage) ? 'button' : undefined"
            class="flex w-full items-start gap-2 rounded-md border border-line px-2.5 py-1.5 text-left text-sm"
            :class="rollable && formulaIn(a.damage) && 'hover:border-accent hover:bg-accent-soft focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none disabled:opacity-60'"
            :disabled="rollable && formulaIn(a.damage) ? busy : undefined"
            :title="rollable && formulaIn(a.damage) ? `Rolar ${formulaIn(a.damage)}` : undefined"
            @click="rollable && formulaIn(a.damage) && $emit('attack', a)"
          >
            <AppIcon v-if="rollable && formulaIn(a.damage)" name="dice" :size="15" class="mt-0.5 shrink-0 text-accent" />
            <span class="min-w-0 flex-1">
              <strong class="text-fg">{{ a.name }}</strong>
              <span v-if="a.damage" class="text-fg-muted"> — {{ a.damage }}</span>
              <span v-if="a.effect" class="block text-xs text-fg-muted">{{ a.effect }}</span>
            </span>
          </component>
        </li>
      </ul>
    </section>

    <p v-if="empty" class="text-sm text-fg-muted">Ficha de NPC ainda vazia.</p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import SheetListRows from '@/components/system/SheetListRows.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import { formulaIn } from '@/domain/bestiary'
import { CATEGORY_INFO, IMPORTANCE_INFO, npcCategory, RELATION_INFO, usesPdfSheet } from '@/domain/npc'
import { displayValue, isRollable, sheetContext, sheetSections } from '@/domain/system-sheet'
import type { Npc, NpcSheet } from '@/types/npc.types'
import type { SavedSheetField } from '@/types/system.types'

const props = defineProps<{
  /** A ficha de NPC; com os dados do NPC, mostra também ocupação, personalidade e os números. */
  npc: NpcSheet & Partial<Pick<Npc, 'occupation' | 'personality' | 'movement' | 'dexterity' | 'system' | 'systemSheet' | 'category'>>
  /** Fora do RPG Maker: os campos da ficha de NPC do sistema. */
  fields?: SavedSheetField[]
  /** Na mesa: ataques com fórmula rolam o dano. */
  rollable?: boolean
  busy?: boolean
  /** Painel estreito (uma coluna). */
  compact?: boolean
}>()
defineEmits<{
  attack: [attack: NpcSheet['attacks'][number]]
  'roll-field': [fieldId: string]
  /** Coluna Rolagem de uma linha da Lista. */
  'roll-list': [fieldId: string, row: number, column: string]
}>()

/** RPG Maker: a ficha de NPC do PDF. */
const pdf = computed(() => usesPdfSheet(props.npc.system))
/** Vilão, Aliado ou Neutro (a ficha da mesa pode vir sem ela: vale Neutro). */
const category = computed(() => CATEGORY_INFO[npcCategory(props.npc)])

const values = computed(() => props.npc.systemSheet ?? {})
/** Calculados e Rolagens da ficha de NPC (sem os atributos da ficha base). */
const context = computed(() => sheetContext(props.fields ?? [], values.value))
/** Com seções, a ordem do dono; sem seções, os grupos por tipo. */
const systemSections = computed(() => (pdf.value ? [] : sheetSections(props.fields ?? [])))

const numbers = computed(() =>
  [
    { label: 'Defesa', value: pdf.value ? props.npc.defense : null },
    { label: 'Movimento', value: props.npc.movement ?? null },
    { label: 'DES', value: pdf.value ? (props.npc.dexterity ?? null) : null },
  ].filter((n) => n.value !== null),
)

const texts = computed(() =>
  [
    { label: 'Ocupação', value: props.npc.occupation ?? '', wide: false, always: true },
    { label: 'Personalidade', value: props.npc.personality ?? '', wide: false, always: true },
    { label: 'Aparência', value: props.npc.appearance, wide: false, always: false },
    { label: 'Motivação', value: props.npc.motivation, wide: false, always: false },
    { label: 'Papel na história', value: props.npc.storyRole, wide: false, always: false },
    { label: 'Arco / evolução prevista', value: props.npc.arc, wide: false, always: false },
    { label: 'Histórico relevante', value: props.npc.background, wide: true, always: false },
    { label: 'Notas do Mestre', value: props.npc.notes, wide: true, always: true },
  ].filter((f) => f.value && (f.always || pdf.value)),
)

const empty = computed(
  () =>
    !texts.value.length &&
    !(pdf.value && (props.npc.secrets.length || props.npc.connections.length || props.npc.hooks.length)) &&
    !numbers.value.length &&
    !systemSections.value.length &&
    !props.npc.attacks.length,
)
</script>
