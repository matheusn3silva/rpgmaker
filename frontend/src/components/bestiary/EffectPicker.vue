<template>
  <!-- Efeitos especiais da referência do sistema: marque e ajuste o texto (troque o "X" pelo número) -->
  <div class="space-y-2">
    <details v-for="group in SPECIAL_EFFECTS" :key="group.group" class="rounded-lg border border-line" :open="group.effects.some((e) => picked(e.name))">
      <summary class="cursor-pointer px-3 py-2 font-semibold text-fg select-none">
        {{ group.group }}
        <span v-if="countIn(group.effects)" class="ml-1 text-sm font-normal text-accent">· {{ countIn(group.effects) }} na ficha</span>
      </summary>
      <ul class="space-y-2 px-3 pb-3">
        <li v-for="effect in group.effects" :key="effect.name">
          <label class="flex cursor-pointer items-start gap-2">
            <input type="checkbox" class="mt-1 size-4 accent-accent-bg" :checked="picked(effect.name)" @change="toggle(effect)" />
            <span class="text-sm">
              <strong class="text-fg">{{ effect.name }}</strong>
              <span v-if="!picked(effect.name)" class="text-fg-muted"> — {{ effect.text }}</span>
            </span>
          </label>
          <BaseInput
            v-if="picked(effect.name)"
            v-model="find(effect.name)!.text"
            class="mt-1 ml-6"
            :label="`Texto de ${effect.name}`"
            :maxlength="SHEET_LIMITS.effectText"
            hint="Troque o X pelo número desta criatura."
          />
        </li>
      </ul>
    </details>
  </div>
</template>

<script setup lang="ts">
import BaseInput from '@/components/ui/BaseInput.vue'
import { SHEET_LIMITS, SPECIAL_EFFECTS } from '@/domain/bestiary'
import type { CreatureEffect } from '@/types/creature.types'

const effects = defineModel<CreatureEffect[]>({ required: true })

const find = (name: string) => effects.value.find((e) => e.name === name)
const picked = (name: string) => !!find(name)
const countIn = (list: { name: string }[]) => list.filter((e) => picked(e.name)).length

function toggle(effect: { name: string; text: string }) {
  if (picked(effect.name)) effects.value = effects.value.filter((e) => e.name !== effect.name)
  else if (effects.value.length < SHEET_LIMITS.effects) effects.value = [...effects.value, { ...effect }]
}
</script>
