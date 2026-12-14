<template>
  <!-- Configurações → Mesa: preferências da Mesa guardadas neste aparelho -->
  <BaseCard>
    <h2 class="font-semibold text-fg">Mesa</h2>
    <p class="mt-0.5 mb-4 text-sm text-fg-muted">Vale só para este aparelho.</p>

    <BaseSwitch
      :model-value="store.enabled"
      label="Dados 3D"
      hint="As rolagens aparecem com dados de verdade girando no meio da mesa (d4, d6, d8, d10, d12 e d20). Desligado, os dados aparecem desenhados, sem girar."
      testid="dice3d-switch"
      @update:model-value="store.set"
    />

    <p v-if="reduced" class="mt-4 flex gap-2 text-sm text-fg-muted" data-testid="dice3d-reduced">
      <AppIcon name="info" :size="16" class="mt-0.5 shrink-0 text-info" />
      O seu aparelho pede menos movimento (acessibilidade): por isso os Dados 3D começam desligados. Pode ligar se quiser.
    </p>
  </BaseCard>
</template>

<script setup lang="ts">
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import BaseSwitch from '@/components/ui/BaseSwitch.vue'
import { useReducedMotion } from '@/composables/useReducedMotion'
import { useDice3DStore } from '@/stores/dice3d.store'

const store = useDice3DStore()
const { reduced } = useReducedMotion()
</script>
