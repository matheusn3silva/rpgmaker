<template>
  <!-- Ficha de NPC (fichas do sistema: NPC Secundário e NPC Importante) -->
  <div class="space-y-5">
    <p class="text-sm text-fg-muted">
      Nome, Ocupação e Personalidade ficam em <strong class="text-fg">Dados gerais</strong>. Esta ficha (segredos, notas…) só aparece para você e,
      na mesa, para o Mestre. Os jogadores veem só a peça, sem a Vida.
    </p>

    <ChoiceCards v-model="npc.importance" legend="Tipo de NPC" name="npc-importance" :options="IMPORTANCE_OPTIONS" />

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
            <BaseInput v-model="c.nature" label="Natureza da relação" :maxlength="NPC_LIMITS.linkText" placeholder="Ex.: deve um favor" />
            <RemoveButton class="self-end" :label="`Tirar a conexão ${c.name || i + 1}`" @click="npc.connections.splice(i, 1)" />
          </div>
          <BaseButton v-if="npc.connections.length < NPC_LIMITS.connections" variant="secondary" size="sm" @click="npc.connections.push({ name: '', nature: '' })">
            <AppIcon name="plus" :size="15" /> Adicionar conexão
          </BaseButton>
        </div>
      </section>

      <section>
        <h3 class="mb-2 text-sm font-semibold text-fg">Ganchos com os jogadores</h3>
        <div class="space-y-2">
          <div v-for="(h, i) in npc.hooks" :key="i" class="grid gap-2 rounded-lg border border-line p-3 sm:grid-cols-[12rem_1fr_auto]">
            <BaseInput v-model="h.character" :label="`Personagem ${i + 1}`" :maxlength="NPC_LIMITS.linkName" placeholder="Ex.: Iris" />
            <BaseInput v-model="h.hook" label="Gancho" :maxlength="NPC_LIMITS.linkText" placeholder="Ex.: conheceu o pai dela" />
            <RemoveButton class="self-end" :label="`Tirar o gancho ${i + 1}`" @click="npc.hooks.splice(i, 1)" />
          </div>
          <BaseButton v-if="npc.hooks.length < NPC_LIMITS.hooks" variant="secondary" size="sm" @click="npc.hooks.push({ character: '', hook: '' })">
            <AppIcon name="plus" :size="15" /> Adicionar gancho
          </BaseButton>
        </div>
      </section>

      <BaseTextarea v-model="npc.arc" label="Arco / evolução prevista" :rows="2" :maxlength="NPC_LIMITS.longText" placeholder="Como ele pode mudar ao longo da campanha" />
    </template>

    <BaseTextarea v-model="npc.notes" label="Notas do Mestre" :rows="3" :maxlength="NPC_LIMITS.longText" />

    <!-- Combate opcional: Vitalidade e Movimento vêm dos atributos -->
    <details class="rounded-lg border border-line" :open="hasCombat">
      <summary class="cursor-pointer px-3 py-2 text-sm font-semibold text-fg">Combate (opcional)</summary>
      <div class="space-y-3 px-3 pb-3">
        <p class="text-xs text-fg-muted">Vitalidade e Movimento saem dos atributos, como em qualquer ficha. Na mesa, toque num ataque para rolar o dano.</p>
        <BaseInput v-model="defense" class="max-w-40" label="Defesa" type="number" :min="0" :max="NPC_LIMITS.maxStat" placeholder="—" />
        <AttackListEditor v-model="npc.attacks" />
      </div>
    </details>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import AttackListEditor from '@/components/bestiary/AttackListEditor.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import BaseTextarea from '@/components/ui/BaseTextarea.vue'
import ChoiceCards from '@/components/ui/ChoiceCards.vue'
import { optionalStat } from '@/domain/bestiary'
import { IMPORTANCE_INFO, NPC_IMPORTANCES, NPC_LIMITS, NPC_RELATIONS, RELATION_INFO } from '@/domain/npc'
import type { NpcSheet } from '@/types/character.types'
import RemoveButton from './RemoveButton.vue'

const npc = defineModel<NpcSheet>({ required: true })

const IMPORTANCE_OPTIONS = NPC_IMPORTANCES.map((i) => ({ value: i, label: IMPORTANCE_INFO[i].label, hint: IMPORTANCE_INFO[i].hint }))
const RELATION_OPTIONS = NPC_RELATIONS.map((r) => ({ value: r, label: RELATION_INFO[r].label }))

/** Secundário: o único segredo. */
const secret = computed({
  get: () => npc.value.secrets[0] ?? '',
  set: (value: string) => (npc.value.secrets = [value, ...npc.value.secrets.slice(1)]),
})

const defense = computed({
  get: () => npc.value.defense ?? '',
  set: (value: string | number) => {
    const n = optionalStat(String(value))
    npc.value.defense = n === null || Number.isNaN(n) ? null : n
  },
})

const hasCombat = npc.value.defense !== null || npc.value.attacks.length > 0
</script>
