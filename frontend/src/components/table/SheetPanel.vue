<template>
  <!--
    Ficha da peça na mesa. Em cima, o retrato, o nome e as barras (Vida, Centelha, Brasa)
    com o Movimento e as ações da peça (tamanho, centralizar, duplicar, tirar). Embaixo, as
    abas: Atributos (testes, perícias e a ficha do sistema), Habilidades, Inventário e Combate
    (dano, cura, escudo, efeitos e a morte). Desde 2026-12-14 não há mais o cartão solto da
    peça: tudo fica aqui. O Mestre abre criaturas e NPCs com a aba Ficha (ataques e
    habilidades) e o Combate; as peças dos outros abrem só o Combate.
  -->
  <TableDrawer title="Ficha" icon="scroll" @close="$emit('close')">
    <!-- Explicações no (i) do cabeçalho (pedido do autor em 2026-12-14: interface limpa) -->
    <template #tips>
      <ul class="space-y-1">
        <li>Dois toques numa peça do mapa abrem a Ficha dela; com a Ficha aberta, um toque troca a peça.</li>
        <li><strong class="text-fg">Ctrl+C</strong> e <strong class="text-fg">Ctrl+V</strong> duplicam as peças selecionadas.</li>
        <li v-if="shownTab === 'sheet' && sheet?.status">Editar máximos muda os máximos da ficha, para quando o personagem evolui. O dono e o Mestre podem mudar.</li>
        <li v-if="shownTab === 'skills'">
          Rolagens prontas: salve uma conta uma vez (ex.: ataque <code class="text-fg">1d20+3</code>, dano <code class="text-fg">1d8+2</code>, dois ataques
          <code class="text-fg">2#1d20+3</code>) e role com um toque.
        </li>
        <li v-if="shownTab === 'combat'">Em Mais opções do efeito, a Vida máx. e a Centelha máx. somam (ou tiram) do máximo enquanto o efeito durar. Para tirar Vida agora, use Dano.</li>
      </ul>
    </template>

    <SheetPicker v-model="tokenId" :options="options" :others="others" />

    <StateMessage v-if="fullSheet && loading && !sheet" tone="loading">Abrindo a ficha…</StateMessage>
    <template v-else-if="token && (sheet || !fullSheet)">
      <!-- Peça sem a ficha inteira aqui: o retrato, o nome e a Vida (se for visível para você) -->
      <div v-if="!sheet" class="vtt-card p-3" data-testid="sheet-hero">
        <div class="flex items-center gap-3" :class="showHp && 'mb-3'">
          <TokenPortrait :token="token" size="card" />
          <div class="min-w-0 flex-1">
            <p class="flex items-center gap-2 text-lg leading-tight font-semibold text-fg">
              <span class="truncate" :class="token.dead && 'text-fg-muted line-through'">{{ token.name }}</span>
              <span
                v-if="token.dead"
                class="flex shrink-0 items-center gap-1 rounded-full bg-danger-soft px-2 py-0.5 text-xs font-bold text-danger"
                data-testid="dead-badge"
              >
                <AppIcon name="skull" :size="12" /> Morto
              </span>
            </p>
            <p class="mt-0.5 truncate text-sm text-fg-muted">{{ tokenKind }}</p>
          </div>
        </div>
        <div v-if="showHp" class="space-y-3">
          <ResourceBar
            label="Vida"
            kind="hp"
            :value="token.hp"
            :max="token.maxHp"
            :shield="token.shield"
            :editable="canControl && !token.dead"
            @change="$emit('update', { hp: $event })"
          />
          <ResourceBar
            v-if="token.spark !== null && token.maxSpark !== null"
            label="Centelha"
            kind="spark"
            :value="token.spark"
            :max="token.maxSpark"
            :editable="canControl && !token.dead"
            @change="$emit('update', { spark: $event })"
          />
        </div>
        <SheetTokenActions
          :token="token"
          :can-control="canControl"
          :is-mine="isMine"
          :busy="combatBusy"
          @resize="(size) => $emit('update', { size })"
          @center="$emit('center')"
          @duplicate="$emit('duplicate')"
          @remove="$emit('remove')"
        />
      </div>

      <!-- Cartão do personagem: quem é e a Vida, a Centelha e a Brasa da mesa (editáveis) -->
      <div v-else class="vtt-card p-3" data-testid="sheet-hero">
        <div class="mb-3 flex items-center gap-3">
          <CharacterAvatar :src="sheet.photoUrl" :name="sheet.name" :archetype="sheet.archetype" size="card" />
          <div class="min-w-0 flex-1">
            <p class="flex items-center gap-2 text-lg leading-tight font-semibold text-fg">
              <span class="truncate" :class="token.dead && 'text-fg-muted line-through'">{{ token.name }}</span>
              <span
                v-if="token.dead"
                class="flex shrink-0 items-center gap-1 rounded-full bg-danger-soft px-2 py-0.5 text-xs font-bold text-danger"
                data-testid="dead-badge"
              >
                <AppIcon name="skull" :size="12" /> Morto
              </span>
            </p>
            <p class="mt-0.5 truncate text-sm text-fg-muted">
              {{ [token.clone ? 'Cópia' : '', sheet.className, `Grau ${sheet.level}`, isMine ? '' : ownerName].filter(Boolean).join(' · ') }}
            </p>
            <!-- Movimento não tem máximo: fica como informação, sem barra -->
            <p v-if="movement !== null" class="mt-2 flex items-center gap-1.5 text-sm" data-testid="sheet-movement">
              <AppIcon name="footprints" :size="15" class="shrink-0 text-fg-muted" />
              <span class="font-semibold text-fg">Movimento</span>
              <span class="font-bold text-fg tabular-nums">{{ movement }}</span>
            </p>
          </div>
        </div>

        <div class="space-y-3">
          <ResourceBar
            label="Vida"
            kind="hp"
            :value="token.hp"
            :max="token.maxHp"
            :shield="token.shield"
            editable
            @change="$emit('update', { hp: $event })"
          />
          <ResourceBar
            v-if="token.spark !== null && token.maxSpark !== null"
            label="Centelha"
            kind="spark"
            :value="token.spark"
            :max="token.maxSpark"
            editable
            @change="$emit('update', { spark: $event })"
          />
          <ResourceBar
            v-if="token.embers !== null && token.maxEmbers !== null && token.maxEmbers > 0"
            label="Brasa"
            kind="embers"
            :value="token.embers"
            :max="token.maxEmbers"
            editable
            @change="$emit('update', { embers: $event })"
          />
        </div>
        <SheetTokenActions
          :token="token"
          can-control
          :is-mine="isMine"
          :busy="combatBusy"
          @resize="(size) => $emit('update', { size })"
          @center="$emit('center')"
          @duplicate="$emit('duplicate')"
          @remove="$emit('remove')"
        />
      </div>

      <!-- Abas da Ficha (Habilidades, Inventário e Combate também abrem pelos atalhos H, I e X) -->
      <PanelTabs
        v-if="tabs.length > 1"
        v-model="shownTab"
        class="mt-3"
        :tabs="tabs"
        :stacked="tabs.length > 3"
        label="Partes da ficha"
        :base-id="tabsId"
        :panel-id="`${tabsId}-panel`"
        testid="sheet-tab"
      />
      <!-- Só o Combate (peças dos outros): um título no lugar das abas -->
      <h3 v-else class="vtt-label mt-4 flex items-center gap-1.5" data-testid="sheet-combat-title">
        <AppIcon name="shield" :size="14" /> Combate
      </h3>

      <div
        :id="`${tabsId}-panel`"
        class="mt-3"
        :role="tabs.length > 1 ? 'tabpanel' : undefined"
        :aria-labelledby="tabs.length > 1 ? `${tabsId}-${shownTab}` : undefined"
      >
        <TokenCombat
          v-if="shownTab === 'combat'"
          :token="token"
          :can-control="canControl"
          :show-hp="showHp"
          :is-master="isMaster"
          :battle="battle"
          :busy="combatBusy"
          @death="(dead) => $emit('death', dead)"
          @battle="(join) => $emit('battle', join)"
          @hit="(input) => $emit('hit', input)"
          @shield="(shield) => $emit('update', { shield })"
          @add-effect="(input) => $emit('add-effect', input)"
          @remove-effect="(id) => $emit('remove-effect', id)"
        />
        <!-- Mestre: a ficha da criatura do bestiário (ataques e habilidades) ou a do NPC -->
        <CreatureSheetView
          v-else-if="shownTab === 'sheet' && !sheet && creature"
          :creature="creature"
          :token="token"
          :busy="rolling || combatBusy"
          data-testid="sheet-creature"
          @attack="(a) => $emit('attack', a)"
          @ability="(a, upgrade) => $emit('ability', a, upgrade)"
          @reset-pulses="$emit('update', { pulsesUsed: 0, emberPulsesUsed: 0 })"
        />
        <NpcSheetView
          v-else-if="shownTab === 'sheet' && !sheet && npc"
          :npc="npc"
          :fields="npcFields"
          :token="token"
          compact
          rollable
          :busy="rolling || combatBusy"
          data-testid="sheet-npc"
          @attack="(a) => $emit('attack', a)"
          @ability="(a, upgrade) => $emit('ability', a, upgrade)"
          @reset-pulses="$emit('update', { pulsesUsed: 0, emberPulsesUsed: 0 })"
          @roll-field="(fieldId) => $emit('roll-field', fieldId, 'NORMAL')"
          @roll-list="(fieldId, row, column) => $emit('roll-list', fieldId, row, column)"
        />
        <SheetSkillsTab
          v-else-if="shownTab === 'skills' && sheet"
          :token="token"
          :sheet="sheet"
          :busy="rolling"
          @use-skill="(skill, upgrade) => $emit('use-skill', skill, upgrade)"
          @roll-macro="(id) => $emit('roll-macro', id)"
          @add-macro="(input) => $emit('add-macro', input)"
          @remove-macro="(id) => $emit('remove-macro', id)"
        />
        <SheetInventoryTab
          v-else-if="shownTab === 'inventory' && sheet"
          :sheet="sheet"
          :token-id="tokenId"
          @save="(id, inventory, done) => $emit('save-inventory', id, inventory, done)"
        />
        <template v-else-if="sheet">
          <!-- Alma e Dano Extra, cada um na sua cor, e os máximos da ficha -->
          <dl v-if="statusList.length" class="grid grid-cols-2 gap-1.5 text-center">
            <div v-for="s in statusList" :key="s.label" class="vtt-card px-1 py-1.5">
              <dt class="text-[0.68rem] font-semibold tracking-wide text-fg-muted uppercase">{{ s.label }}</dt>
              <dd class="text-lg font-bold tabular-nums" :class="s.tone">{{ s.value }}</dd>
            </div>
          </dl>
          <SheetStatusEditor v-if="sheet.status" :status="sheet.status" :busy="rolling" @save="$emit('sheet-status', $event)" />

          <!-- Testes pela regra do sistema da mesa; o Mestre pode dar vantagem ou desvantagem -->
          <div class="vtt-card mt-3 p-2.5">
            <div class="grid grid-cols-3 gap-1 rounded-md bg-page p-1" role="radiogroup" aria-label="Tipo de teste">
              <button
                v-for="m in TEST_MODES"
                :key="m"
                type="button"
                role="radio"
                :aria-checked="mode === m"
                class="rounded-md px-1 py-1.5 text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
                :class="mode === m ? 'bg-accent-bg text-on-accent shadow-sm' : 'text-fg-muted hover:bg-surface hover:text-fg'"
                :title="rule.modes[m]"
                @click="mode = m"
              >
                {{ TEST_MODE_LABELS[m].label }}
              </button>
            </div>
            <p v-if="effectsOnTests.length" class="mt-1.5 text-xs text-fg-muted" data-testid="test-effects">
              Efeitos nos testes:
              <strong v-for="(e, i) in effectsOnTests" :key="e.id" class="text-fg">{{ i ? ', ' : '' }}{{ e.name }} ({{ TEST_MODE_LABELS[e.test!].label.toLowerCase() }})</strong>.
              Vantagem e desvantagem se anulam.
            </p>
          </div>

          <!-- Atributos com o nome inteiro (toque = teste) -->
          <h3 v-if="sheet.attributes" class="vtt-label mt-5 mb-2">Atributos</h3>
          <ul v-if="sheet.attributes" class="grid grid-cols-[repeat(auto-fill,minmax(4.6rem,1fr))] gap-1.5 text-center">
            <li v-for="a in ATTRIBUTES" :key="a.key">
              <button
                type="button"
                class="vtt-tile w-full px-1 py-2 disabled:opacity-60"
                :disabled="rolling"
                :title="`Teste de ${a.label}: ${describeTest(testRule, sheet.attributes[a.key])}`"
                :aria-label="`Teste de ${a.label} (${sheet.attributes[a.key]})`"
                @click="test('roll-attribute', a.key)"
              >
                <span class="block truncate text-[0.7rem] font-semibold text-fg-muted">{{ a.label }}</span>
                <span class="block text-2xl leading-8 font-bold text-fg tabular-nums">{{ sheet.attributes[a.key] }}</span>
              </button>
            </li>
          </ul>

          <!-- Perícias (toque = teste), se o sistema da ficha usa as da ficha base -->
          <template v-if="usesProficiencies">
          <h3 class="vtt-label mt-5 mb-2">Perícias</h3>

          <div v-for="group in groups" :key="group.category" class="mb-2.5">
            <p class="mb-1 text-xs font-semibold text-fg-muted">{{ group.label }}</p>
            <ul class="grid grid-cols-1 gap-1 min-[380px]:grid-cols-2">
              <li v-for="p in group.items" :key="p.id">
                <button
                  type="button"
                  class="vtt-tile flex w-full items-center gap-2 px-2.5 py-1.5 text-left disabled:opacity-50"
                  :disabled="rolling"
                  :title="`Teste de ${p.name}: ${describeTest(testRule, p.value)}`"
                  @click="test('roll-proficiency', p.id)"
                >
                  <span class="min-w-0 flex-1 truncate text-sm text-fg">{{ p.name }}</span>
                  <span class="text-sm font-bold tabular-nums" :class="p.value ? 'text-fg' : 'text-fg-muted'">{{ p.value }}</span>
                </button>
              </li>
            </ul>
          </div>
          <button type="button" class="mt-1 text-sm font-semibold text-accent hover:underline" @click="showAll = !showAll">
            {{ showAll ? 'Mostrar só as perícias com pontos' : 'Mostrar todas as perícias' }}
          </button>
          </template>

          <!-- Ficha própria do sistema da mesa: atributos/perícias rolam o teste, recursos têm − e + -->
          <section v-if="systemSections.length" class="mt-6 border-t border-line pt-4" data-testid="system-sheet">
            <h3 class="vtt-label mb-3">Ficha do sistema</h3>
            <div v-for="section in systemSections" :key="section.key" class="mb-3" :data-testid="`system-section-${section.key}`">
              <p v-if="section.title" class="mb-1 text-xs font-semibold text-fg-muted">{{ section.title }}</p>

              <!-- Dois por linha (a partir de 380px); Recurso, Marcas e Texto ocupam a linha toda -->
              <div class="grid grid-cols-1 gap-1 min-[380px]:grid-cols-2">
                <template v-for="field in section.fields" :key="field.id">
                  <button
                    v-if="isRollable(field.type)"
                    type="button"
                    class="vtt-tile flex w-full items-center gap-2 px-2.5 py-1.5 text-left disabled:opacity-50"
                    :disabled="rolling"
                    :title="`Teste de ${field.label}: ${describeTest(testRule, numberValue(systemValues, field.id), fieldContext(field))}`"
                    @click="rollField(field.id)"
                  >
                    <span class="min-w-0 flex-1 truncate text-sm text-fg">{{ field.label }}</span>
                    <span v-if="attributeName(field)" class="shrink-0 text-[0.7rem] font-semibold tracking-wide text-fg-muted">{{ attributeName(field) }}</span>
                    <span class="text-sm font-bold text-fg tabular-nums">{{ numberValue(systemValues, field.id) }}</span>
                  </button>

                  <!-- Rolagem: os dados com os valores da ficha (sem teste: vantagem e desvantagem não valem) -->
                  <button
                    v-else-if="field.type === 'ROLAGEM'"
                    type="button"
                    class="vtt-tile flex w-full items-center gap-2 px-2.5 py-1.5 text-left disabled:opacity-50"
                    :disabled="rolling"
                    :title="`Rolar ${field.label}: ${systemContext.rolls[field.id] ?? ''}`"
                    :data-testid="`sheet-roll-${field.id}`"
                    @click="$emit('roll-field', field.id, 'NORMAL')"
                  >
                    <AppIcon name="dice" :size="14" class="shrink-0 text-accent" />
                    <span class="min-w-0 flex-1 truncate text-sm text-fg">{{ field.label }}</span>
                    <code class="shrink-0 text-xs text-fg-muted">{{ systemContext.rolls[field.id] }}</code>
                  </button>

                  <ResourceBar
                    v-else-if="field.type === 'RECURSO'"
                    class="col-span-full my-1"
                    :label="field.label"
                    kind="custom"
                    :value="resourceValue(systemValues, field.id).current"
                    :max="resourceValue(systemValues, field.id).max"
                    editable
                    @change="$emit('sheet-resource', field.id, $event)"
                  />

                  <!-- Marcador: tocar marca ou desmarca (dono ou Mestre) -->
                  <button
                    v-else-if="field.type === 'MARCADOR'"
                    type="button"
                    class="vtt-tile flex w-full items-center gap-2 px-2.5 py-1.5 text-left"
                    :aria-pressed="checkedValue(systemValues, field.id)"
                    :data-testid="`sheet-check-${field.id}`"
                    @click="$emit('sheet-resource', field.id, checkedValue(systemValues, field.id) ? 0 : 1)"
                  >
                    <span
                      class="flex size-4 shrink-0 items-center justify-center rounded border-2 border-accent"
                      :class="checkedValue(systemValues, field.id) && 'bg-accent-bg text-on-accent'"
                      aria-hidden="true"
                    >
                      <AppIcon v-if="checkedValue(systemValues, field.id)" name="check" :size="11" />
                    </span>
                    <span class="min-w-0 flex-1 truncate text-sm text-fg">{{ field.label }}</span>
                  </button>

                  <!-- Marcas: bolinhas (tocar marca até ela; tocar na última marcada desmarca) -->
                  <div
                    v-else-if="field.type === 'MARCAS'"
                    class="vtt-card col-span-full flex items-center gap-2 px-2.5 py-1.5"
                    :data-testid="`sheet-marks-${field.id}`"
                  >
                    <span class="min-w-0 flex-1 truncate text-sm text-fg">{{ field.label }}</span>
                    <SheetMarks
                      :marks="marksOf(field)"
                      :value="marksValue(systemValues, field)"
                      :label="field.label"
                      editable
                      @change="$emit('sheet-resource', field.id, $event)"
                    />
                  </div>

                  <div v-else-if="field.type === 'TEXTO'" class="col-span-full">
                    <p class="text-sm font-semibold text-fg">{{ field.label }}</p>
                    <p class="text-sm break-words whitespace-pre-line text-fg-muted">{{ textValue(systemValues, field.id) || '—' }}</p>
                  </div>

                  <!-- Lista: as linhas, com um botão por coluna Rolagem -->
                  <SheetListRows
                    v-else-if="field.type === 'LISTA'"
                    class="col-span-full"
                    :field="field"
                    :values="systemValues"
                    :context="systemContext"
                    rollable
                    :busy="rolling"
                    @roll="(row, column) => $emit('roll-list', field.id, row, column)"
                  />

                  <!-- Número, Calculado e Escolha: só consulta -->
                  <div v-else class="vtt-card flex items-center gap-2 px-2.5 py-1.5">
                    <span class="min-w-0 flex-1 truncate text-sm text-fg-muted">{{ field.label }}</span>
                    <span class="max-w-[60%] truncate text-sm font-bold text-fg tabular-nums" :title="field.formula">{{
                      displayValue(field, systemValues, systemContext)
                    }}</span>
                  </div>
                </template>
              </div>
            </div>
          </section>
        </template>
      </div>
    </template>
  </TableDrawer>
</template>

<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import CharacterAvatar from '@/components/character/CharacterAvatar.vue'
import NpcSheetView from '@/components/npc/NpcSheetView.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import AppIcon, { type IconName } from '@/components/ui/AppIcon.vue'
import SheetMarks from '@/components/system/SheetMarks.vue'
import SheetListRows from '@/components/system/SheetListRows.vue'
import TableDrawer from './TableDrawer.vue'
import CreatureSheetView from './CreatureSheetView.vue'
import ResourceBar from './ResourceBar.vue'
import SheetTokenActions from './SheetTokenActions.vue'
import SheetPicker from './SheetPicker.vue'
import SheetStatusEditor from './SheetStatusEditor.vue'
import PanelTabs from './PanelTabs.vue'
import SheetSkillsTab from './SheetSkillsTab.vue'
import SheetInventoryTab from './SheetInventoryTab.vue'
import TokenCombat from './TokenCombat.vue'
import TokenPortrait from './TokenPortrait.vue'
import { proficienciesApi } from '@/api/proficiencies.api'
import { damageBonusLabel } from '@/domain/derived-stats'
import type { EditableStatus } from '@/domain/editable-status'
import { ATTRIBUTES, groupByCategory } from '@/domain/labels'
import { describeTest, TEST_MODE_LABELS, TEST_MODES, testRuleInfo, type TestContext, type TestMode } from '@/domain/test-rules'
import {
  ALL_BASE_PARTS,
  checkedValue,
  displayValue,
  fieldAttribute,
  fieldAttributeShort,
  hasPart,
  isRollable,
  marksOf,
  marksValue,
  numberValue,
  resourceValue,
  sheetContext,
  sheetSections,
  textValue,
} from '@/domain/system-sheet'
import type { SheetTab } from '@/domain/table-panels'
import { testEffects } from '@/domain/token-effects'
import type { CharacterAttributes, Proficiency } from '@/types/character.types'
import type { SheetSkill, TableSheet } from '@/types/play.types'
import type { BoardToken, EffectInput, TokenHitInput, TokenUpdateInput } from '@/types/table.types'
import type { SavedSheetField } from '@/types/system.types'
import type { Creature, CreatureAbility, CreatureAttack } from '@/types/creature.types'
import type { Npc } from '@/types/npc.types'

const props = defineProps<{
  /** Peças que você controla (os seus personagens; o Mestre, todas). */
  options: BoardToken[]
  /** As outras peças que você vê: só a aba Combate. */
  others: BoardToken[]
  token: BoardToken | null
  /** A peça escolhida é um personagem que você controla (tem Atributos, Habilidades e Inventário aqui). */
  fullSheet: boolean
  /** Quem controla a peça (o dono ou o Mestre): edita a Vida e o escudo. */
  canControl: boolean
  /** A Vida da peça é visível para você (criaturas e NPCs: só o Mestre). */
  showHp: boolean
  /** Dano, cura ou efeito a caminho. */
  combatBusy: boolean
  sheet: TableSheet | null
  loading: boolean
  rolling: boolean
  /** Regra de teste do sistema da mesa. */
  testRule: string
  /** O Mestre decide a morte (aba Combate). */
  isMaster?: boolean
  /** (Mestre, com uma batalha na cena) A peça está na fila ou fora (aba Combate); `null` = sem batalha. */
  battle?: 'in' | 'out' | null
  /** A peça é de um personagem seu (atalho para a ficha completa). */
  isMine?: boolean
  /** Nome de quem é a peça (aparece nos personagens dos outros). */
  ownerName?: string
  /** (Mestre) Ficha da criatura do bestiário da peça: a aba Ficha mostra ataques e habilidades. */
  creature?: Creature | null
  /** (Mestre) Ficha do NPC da peça. */
  npc?: Npc | null
  /** Ficha de NPC do sistema da mesa (fora do RPG Maker). */
  npcFields?: SavedSheetField[]
}>()
const emit = defineEmits<{
  close: []
  update: [input: TokenUpdateInput]
  'roll-proficiency': [proficiencyId: number, mode: TestMode]
  'roll-attribute': [attribute: keyof CharacterAttributes, mode: TestMode]
  /** Atributo ou perícia da ficha própria do sistema. */
  'roll-field': [fieldId: string, mode: TestMode]
  /** Coluna Rolagem de uma linha da Lista da ficha do sistema. */
  'roll-list': [fieldId: string, row: number, column: string]
  /** Novo valor atual de um recurso da ficha do sistema. */
  'sheet-resource': [fieldId: string, current: number]
  /** Máximos novos da ficha (Vida, Centelha, Brasa, Alma, Movimento). */
  'sheet-status': [change: Partial<EditableStatus>]
  // Aba Habilidades
  'use-skill': [skill: SheetSkill, upgrade: boolean]
  'roll-macro': [macroId: number]
  'add-macro': [input: { name: string; formula: string }]
  'remove-macro': [macroId: number]
  // Aba Inventário
  'save-inventory': [tokenId: number, inventory: string, done: (ok: boolean) => void]
  // Aba Combate (qualquer pessoa da mesa, em qualquer peça)
  hit: [input: TokenHitInput]
  'add-effect': [input: EffectInput]
  'remove-effect': [id: string]
  /** (Mestre) Morreu (`true`) ou voltou à vida (`false`). */
  death: [dead: boolean]
  /** (Mestre) Pôr na batalha (`true`) ou tirar dela (`false`). */
  battle: [join: boolean]
  // Ações da peça (no topo)
  center: []
  duplicate: []
  remove: []
  // Ficha da criatura ou do NPC (Mestre)
  attack: [attack: CreatureAttack]
  /** Habilidade de Pulso (`upgrade` = com o aprimoramento de Pulso de Brasa). */
  ability: [ability: CreatureAbility, upgrade: boolean]
}>()
const tokenId = defineModel<number | null>('tokenId', { required: true })
/** Aba aberta (`sheet` = Atributos); na Mesa ela é o próprio painel, para os atalhos H e I. */
const tab = defineModel<SheetTab>('tab', { default: 'sheet' })

const tabsId = useId()
const COMBAT_TAB = { id: 'combat', label: 'Combate', icon: 'shield' } as const

/**
 * Sem os Atributos da ficha base (sistema sem eles), a primeira aba mostra só a ficha do
 * sistema. Criatura do bestiário ou NPC do Mestre: a aba Ficha (ataques e habilidades) e o
 * Combate. As peças dos outros (e a criatura avulsa, que não tem ficha): só o Combate.
 */
const tabs = computed<{ id: SheetTab; label: string; icon: IconName }[]>(() => {
  if (props.fullSheet)
    return [
      { id: 'sheet', label: props.sheet?.attributes ? 'Atributos' : 'Ficha', icon: 'user' },
      { id: 'skills', label: 'Habilidades', icon: 'sparkles' },
      { id: 'inventory', label: 'Inventário', icon: 'backpack' },
      COMBAT_TAB,
    ]
  if (props.canControl && (props.creature || props.npc)) return [{ id: 'sheet', label: 'Ficha', icon: props.npc ? 'mask' : 'skull' }, COMBAT_TAB]
  return [COMBAT_TAB]
})
/** A aba que aparece: a escolhida, se a peça tiver; senão, a primeira dela (a escolhida volta depois). */
const shownTab = computed<SheetTab>({
  get: () => (tabs.value.some((t) => t.id === tab.value) ? tab.value : tabs.value[0]!.id),
  set: (next) => (tab.value = next),
})

/** Quem é a peça sem ficha: criatura, NPC ou o personagem de outra pessoa. */
const tokenKind = computed(() => {
  const t = props.token
  if (!t) return ''
  if (t.character) return [t.clone ? 'Cópia' : '', t.character.class?.name, `Grau ${t.character.level}`, props.ownerName].filter(Boolean).join(' · ')
  if (t.npc) return props.npc?.occupation ? `NPC · ${props.npc.occupation}` : 'NPC'
  return t.creature ? 'Criatura do bestiário' : 'Criatura do Mestre'
})

/**
 * Vantagem/desvantagem vale para um teste: o Mestre concede caso a caso,
 * então volta para "Normal" depois de rolar.
 */
const mode = ref<TestMode>('NORMAL')

/** Efeitos da peça que dão vantagem/desvantagem (o servidor junta com o tipo escolhido). */
const effectsOnTests = computed(() => testEffects(props.token?.effects ?? []))

function test(event: 'roll-proficiency', id: number): void
function test(event: 'roll-attribute', id: keyof CharacterAttributes): void
function test(event: 'roll-proficiency' | 'roll-attribute', id: number | keyof CharacterAttributes) {
  if (event === 'roll-proficiency') emit('roll-proficiency', id as number, mode.value)
  else emit('roll-attribute', id as keyof CharacterAttributes, mode.value)
  mode.value = 'NORMAL'
}

function rollField(fieldId: string) {
  emit('roll-field', fieldId, mode.value)
  mode.value = 'NORMAL'
}

/**
 * Campos da ficha do sistema, nas seções do dono (ou agrupados pelo tipo, sem seções);
 * atributos e perícias rolam. O Recurso que é a Vida da peça fica de fora: ele aparece na barra de Vida.
 */
const systemSections = computed(() => {
  const lifeField = props.sheet?.systemSheet?.lifeField
  return sheetSections((props.sheet?.systemSheet?.fields ?? []).filter((f) => f.id !== lifeField))
})

/** Atributo da perícia do sistema (o teste usa nas regras estilo D&D e Ordem Paranormal). */
function fieldContext(field: SavedSheetField): TestContext {
  const attribute = fieldAttribute(props.sheet?.systemSheet?.fields ?? [], field)
  return { kind: field.type === 'PERICIA' ? 'PERICIA' : 'ATRIBUTO', ...(attribute ? { attribute: numberValue(systemValues.value, attribute) } : {}) }
}
const attributeName = (field: SavedSheetField) => fieldAttributeShort(props.sheet?.systemSheet?.fields ?? [], field)

/** Fichas antigas (sem `baseParts`) usam a ficha completa. */
const usesProficiencies = computed(() => hasPart(props.sheet?.baseParts ?? ALL_BASE_PARTS, 'PERICIAS'))
const systemValues = computed(() => props.sheet?.systemSheet?.values ?? {})
/** Calculados e Rolagens da ficha do sistema ({FOR}… vêm dos atributos da ficha base). */
const systemContext = computed(() => sheetContext(props.sheet?.systemSheet?.fields ?? [], systemValues.value, props.sheet?.attributes))

const showAll = ref(false)
const allProficiencies = ref<Proficiency[]>([])
watch(showAll, async (all) => {
  if (all && !allProficiencies.value.length) allProficiencies.value = (await proficienciesApi.getAll()).data
})

/** Regra de teste do sistema da mesa (dado, modos e o que é preciso tirar). */
const rule = computed(() => testRuleInfo(props.testRule))

/** Movimento da ficha (`null` = o sistema não usa). Fica no alto, junto das barras. */
const movement = computed(() => props.sheet?.status?.movement ?? null)

/**
 * Alma e Dano Extra, na aba Atributos. A Brasa máxima aparece na barra dela e o
 * Movimento, no alto da ficha.
 */
const statusList = computed(() => {
  const s = props.sheet?.status
  if (!s) return []
  const d = props.sheet?.derived
  // `null` = parte que o sistema da ficha não usa; `tone` = cor do número (a mesma em toda a Mesa)
  const list: { label: string; value: number | string | null; tone: string }[] = [
    { label: 'Alma', value: s.soul, tone: 'text-soul' },
    ...(d ? [{ label: 'Dano Extra', value: damageBonusLabel(d.damageBonus), tone: 'text-fg' }] : []),
  ]
  return list.filter((item) => item.value !== null)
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
