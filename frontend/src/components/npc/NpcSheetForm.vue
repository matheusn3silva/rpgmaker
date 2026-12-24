<template>
  <!--
    Ficha de NPC (fichas de NPC do RPG Maker: Secundário e Importante). O tipo fica em cima, na tela do NPC.
    Fora do RPG Maker (`pdf` falso), só as notas e os ataques: o resto é a ficha de NPC do sistema.
  -->
  <div class="space-y-5">
    <template v-if="pdf">
      <div class="grid gap-4 sm:grid-cols-2">
        <BaseInput v-model="npc.location" label="Localização" :maxlength="NPC_LIMITS.shortText" placeholder="Onde costuma estar" />
        <BaseSelect v-model="npc.relation" label="Relação com os jogadores" :options="RELATION_OPTIONS" />
      </div>
      <BaseTextarea v-model="npc.appearance" label="Aparência" :rows="2" :maxlength="NPC_LIMITS.longText" placeholder="Como os jogadores o reconhecem" />
      <BaseTextarea v-model="npc.motivation" label="Motivação" :rows="2" :maxlength="NPC_LIMITS.longText" placeholder="O que ele quer" />

      <!-- Secundário: um segredo. Importante: vários. -->
      <BaseTextarea
        v-if="npc.importance === 'SECUNDARIO'"
        v-model="secret"
        label="Segredo"
        :rows="2"
        :maxlength="NPC_LIMITS.secret"
        placeholder="O que ele esconde"
      />
      <section v-else>
        <h3 class="mb-2 text-sm font-semibold text-fg">Segredos</h3>
        <div class="space-y-2">
          <div v-for="(_, i) in npc.secrets" :key="i" class="flex items-start gap-2">
            <BaseTextarea v-model="npc.secrets[i]" class="flex-1" :label="`Segredo ${i + 1}`" :rows="2" :maxlength="NPC_LIMITS.secret" />
            <RemoveButton class="mt-7" :label="`Tirar o segredo ${i + 1}`" @click="npc.secrets.splice(i, 1)" />
          </div>
          <BaseButton v-if="npc.secrets.length < NPC_LIMITS.secrets" variant="secondary" size="sm" @click="npc.secrets.push('')">
            <AppIcon name="plus" :size="15" /> Adicionar segredo
          </BaseButton>
        </div>
      </section>

      <!-- Só o NPC Importante -->
      <template v-if="npc.importance === 'IMPORTANTE'">
        <BaseTextarea v-model="npc.storyRole" label="Papel na história" :rows="2" :maxlength="NPC_LIMITS.longText" placeholder="Aliado, rival, mentor, vilão…" />
        <BaseTextarea v-model="npc.background" label="Histórico relevante" :rows="3" :maxlength="NPC_LIMITS.longText" />

        <section>
          <h3 class="mb-2 text-sm font-semibold text-fg">Conexões</h3>
          <div class="space-y-2">
            <div v-for="(c, i) in npc.connections" :key="i" class="grid gap-2 rounded-lg border border-line p-3 sm:grid-cols-[12rem_1fr_auto]">
              <BaseInput v-model="c.name" :label="`NPC ou facção ${i + 1}`" :maxlength="NPC_LIMITS.linkName" placeholder="Ex.: Ordem Cinzenta" />
              <BaseInput v-model="c.nature" label="Natureza da ligação" :maxlength="NPC_LIMITS.linkText" placeholder="Ex.: deve um favor" />
              <RemoveButton class="self-end" :label="`Tirar a conexão ${c.name || i + 1}`" @click="npc.connections.splice(i, 1)" />
            </div>
            <BaseButton v-if="npc.connections.length < NPC_LIMITS.connections" variant="secondary" size="sm" @click="npc.connections.push({ name: '', nature: '' })">
              <AppIcon name="plus" :size="15" /> Adicionar conexão
            </BaseButton>
          </div>
        </section>

        <section>
          <h3 class="mb-2 text-sm font-semibold text-fg">Ganchos</h3>
          <div class="space-y-2">
            <div v-for="(h, i) in npc.hooks" :key="i" class="grid gap-2 rounded-lg border border-line p-3 sm:grid-cols-[12rem_1fr_auto]">
              <BaseInput v-model="h.character" :label="`Personagem ${i + 1}`" :maxlength="NPC_LIMITS.linkName" placeholder="Ex.: Iris" />
              <BaseInput v-model="h.hook" label="Gancho específico" :maxlength="NPC_LIMITS.linkText" placeholder="Ex.: conheceu o pai dela" />
              <RemoveButton class="self-end" :label="`Tirar o gancho ${i + 1}`" @click="npc.hooks.splice(i, 1)" />
            </div>
            <BaseButton v-if="npc.hooks.length < NPC_LIMITS.hooks" variant="secondary" size="sm" @click="npc.hooks.push({ character: '', hook: '' })">
              <AppIcon name="plus" :size="15" /> Adicionar gancho
            </BaseButton>
          </div>
        </section>

        <BaseTextarea v-model="npc.arc" label="Arco / Evolução prevista" :rows="2" :maxlength="NPC_LIMITS.longText" placeholder="Como ele pode mudar ao longo da campanha" />
      </template>
    </template>

    <BaseTextarea v-model="npc.notes" label="Notas do Mestre" :rows="3" :maxlength="NPC_LIMITS.notes" />

    <!-- Combate opcional (a Vitalidade e o Movimento ficam em cima, na tela do NPC) -->
    <details class="rounded-lg border border-line" :open="hasCombat" data-testid="npc-combat">
      <summary class="cursor-pointer px-3 py-2 text-sm font-semibold text-fg">Combate (opcional)</summary>
      <div class="space-y-3 px-3 pb-3">
        <template v-if="pdf">
          <div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <BaseInput
              v-model="physicalDefense"
              label="Defesa Física"
              type="number"
              nullable
              :min="0"
              :max="NPC_LIMITS.maxStat"
              placeholder="—"
              :hint="defenseHint(npc.physicalDefense)"
              :error="errors.physicalDefense"
              data-testid="npc-physical-defense"
            />
            <BaseInput
              v-model="supernaturalDefense"
              label="Defesa Sobrenatural"
              type="number"
              nullable
              :min="0"
              :max="NPC_LIMITS.maxStat"
              placeholder="—"
              :hint="defenseHint(npc.supernaturalDefense)"
              :error="errors.supernaturalDefense"
              data-testid="npc-supernatural-defense"
            />
            <BaseInput
              v-model="hitValue"
              label="Valor de Acerto"
              type="number"
              nullable
              :min="0"
              :max="NPC_LIMITS.maxStat"
              placeholder="—"
              :error="errors.hitValue"
              data-testid="npc-hit-value"
            />
          </div>
          <p class="text-xs text-fg-muted">{{ COMBAT_HINTS.hitValue }}</p>
          <p class="text-xs text-fg-muted">{{ COMBAT_HINTS.defense }}</p>
        </template>
        <h3 class="text-sm font-semibold text-fg">Ataques</h3>
        <p class="text-xs text-fg-muted">Na mesa, toque num ataque para rolar o dano.</p>
        <AttackListEditor v-model="npc.attacks" :hit-value="npc.hitValue" />

        <!-- Só o NPC Importante: Pulso, Pulso de Brasa e as Habilidades de Pulso -->
        <template v-if="pdf && npc.importance === 'IMPORTANTE'">
          <div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <BaseSelect
              :model-value="npc.pulses"
              label="Pulso (por combate)"
              :options="PULSE_OPTIONS"
              data-testid="npc-pulses"
              @update:model-value="(v) => setPulses(Number(v))"
            />
            <BaseSelect
              v-if="npc.pulses > 0"
              :model-value="npc.emberPulses"
              label="Pulso de Brasa"
              hint="Opcional"
              :options="EMBER_OPTIONS"
              data-testid="npc-ember-pulses"
              @update:model-value="(v) => setEmberPulses(Number(v))"
            />
          </div>
          <template v-if="pulseRules.max">
            <h3 class="text-sm font-semibold text-fg">Habilidades de Pulso</h3>
            <p class="text-xs text-fg-muted">{{ COMBAT_HINTS.pulseHit }} Na mesa, cada uso gasta os Pulsos do custo.</p>
            <p v-if="pulseRules.emberPulses" class="text-xs text-fg-muted">{{ COMBAT_HINTS.emberPulse }}</p>
            <PulseAbilityEditor v-model="npc.abilities" :rules="pulseRules" :hit-value="npc.hitValue" />
          </template>
        </template>
      </div>
    </details>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import AttackListEditor from '@/components/bestiary/AttackListEditor.vue'
import PulseAbilityEditor from '@/components/bestiary/PulseAbilityEditor.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import BaseTextarea from '@/components/ui/BaseTextarea.vue'
import RemoveButton from '@/components/character/form/RemoveButton.vue'
import { optionalStat } from '@/domain/bestiary'
import { cleanPulseAbilities, COMBAT_HINTS, defenseReduction } from '@/domain/combat-sheet'
import { NPC_EMBER_PULSES_MAX, NPC_LIMITS, NPC_PULSES, NPC_RELATIONS, npcPulseRules, RELATION_INFO, type NpcFormErrors } from '@/domain/npc'
import type { NpcSheet } from '@/types/npc.types'

const npc = defineModel<NpcSheet>({ required: true })
withDefaults(
  defineProps<{
    /** Erros da parte de combate (Defesas e Valor de Acerto). */
    errors?: Pick<NpcFormErrors, 'physicalDefense' | 'supernaturalDefense' | 'hitValue'>
    /** RPG Maker: a ficha de NPC do PDF inteira. */
    pdf?: boolean
  }>(),
  { errors: () => ({}), pdf: true },
)

const RELATION_OPTIONS = NPC_RELATIONS.map((r) => ({ value: r, label: RELATION_INFO[r].label }))

/** Secundário: o único segredo. */
const secret = computed({
  get: () => npc.value.secrets[0] ?? '',
  set: (value: string) => (npc.value.secrets = [value, ...npc.value.secrets.slice(1)]),
})

/** Números opcionais do combate (em branco = não tem). */
function statModel(key: 'physicalDefense' | 'supernaturalDefense' | 'hitValue') {
  return computed({
    get: () => npc.value[key] ?? '',
    set: (value: string | number) => {
      const n = optionalStat(value)
      npc.value[key] = n === null || Number.isNaN(n) ? null : n
    },
  })
}
const physicalDefense = statModel('physicalDefense')
const supernaturalDefense = statModel('supernaturalDefense')
const hitValue = statModel('hitValue')

/** "−3 de dano" embaixo da Defesa (a cada 3 pontos, 1 de dano a menos). */
const defenseHint = (value: number | null) => (defenseReduction(value) ? `−${defenseReduction(value)} de dano` : undefined)

const PULSE_OPTIONS = NPC_PULSES.map((n) => ({ value: n, label: n ? `${n} usos` : 'Não tem' }))
const EMBER_OPTIONS = Array.from({ length: NPC_EMBER_PULSES_MAX + 1 }, (_, n) => ({ value: n, label: n ? `${n} ${n === 1 ? 'uso' : 'usos'}` : 'Não tem' }))
const pulseRules = computed(() => npcPulseRules(npc.value))

/** Menos Pulsos (ou nenhum Pulso de Brasa): os custos das habilidades voltam para a faixa. */
function setPulses(pulses: number) {
  npc.value.pulses = pulses
  if (!pulses) npc.value.emberPulses = 0
  npc.value.abilities = cleanPulseAbilities(npc.value.abilities, npcPulseRules(npc.value), true)
}
function setEmberPulses(emberPulses: number) {
  npc.value.emberPulses = emberPulses
  npc.value.abilities = cleanPulseAbilities(npc.value.abilities, npcPulseRules(npc.value), true)
}

const hasCombat =
  npc.value.physicalDefense !== null ||
  npc.value.supernaturalDefense !== null ||
  npc.value.hitValue !== null ||
  npc.value.attacks.length > 0 ||
  npc.value.pulses > 0
</script>
