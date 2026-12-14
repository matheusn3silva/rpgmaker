<template>
  <!-- Configurações → Mesa: preferências da Mesa guardadas neste aparelho -->
  <BaseCard>
    <h2 class="font-semibold text-fg">Mesa</h2>
    <p class="mt-0.5 mb-4 text-sm text-fg-muted">Vale só para este aparelho.</p>

    <div class="flex items-start gap-3">
      <div class="min-w-0 flex-1">
        <p :id="labelId" class="text-sm font-medium text-fg">Dados 3D</p>
        <p :id="hintId" class="text-sm text-fg-muted">
          As rolagens aparecem com dados de verdade girando no meio da mesa (d4, d6, d8, d10, d12 e d20). Desligado, os dados aparecem desenhados, sem girar.
        </p>
      </div>
      <button
        type="button"
        role="switch"
        :aria-checked="store.enabled"
        :aria-labelledby="labelId"
        :aria-describedby="hintId"
        class="relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
        :class="store.enabled ? 'border-accent bg-accent' : 'border-line-strong bg-raised'"
        data-testid="dice3d-switch"
        @click="store.set(!store.enabled)"
      >
        <span
          class="inline-block size-4.5 rounded-full shadow transition-transform motion-reduce:transition-none"
          :class="store.enabled ? 'translate-x-5.5 bg-surface' : 'translate-x-0.5 bg-fg-muted'"
          aria-hidden="true"
        />
      </button>
    </div>

    <p v-if="reduced" class="mt-4 flex gap-2 text-sm text-fg-muted" data-testid="dice3d-reduced">
      <AppIcon name="info" :size="16" class="mt-0.5 shrink-0 text-info" />
      O seu aparelho pede menos movimento (acessibilidade): por isso os Dados 3D começam desligados. Pode ligar se quiser.
    </p>
  </BaseCard>
</template>

<script setup lang="ts">
import { useId } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import { useReducedMotion } from '@/composables/useReducedMotion'
import { useDice3DStore } from '@/stores/dice3d.store'

const store = useDice3DStore()
const { reduced } = useReducedMotion()
const labelId = useId()
const hintId = useId()
</script>
