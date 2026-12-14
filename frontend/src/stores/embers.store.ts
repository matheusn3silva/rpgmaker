import { defineStore } from 'pinia'
import { ref } from 'vue'
import { prefersReducedMotion } from '@/composables/useReducedMotion'
import { EMBERS_STORAGE_KEY, embersEnabled } from '@/domain/embers'

/**
 * "Fundo animado" (Configurações → Aparência), salvo no aparelho. Sem escolha, ligado, menos
 * em quem pede "reduzir movimento" (regra em `domain/embers.ts`).
 */
export const useEmbersStore = defineStore('embers', () => {
  const enabled = ref(embersEnabled(localStorage.getItem(EMBERS_STORAGE_KEY), prefersReducedMotion()))

  function set(on: boolean) {
    enabled.value = on
    localStorage.setItem(EMBERS_STORAGE_KEY, on ? 'on' : 'off')
  }

  return { enabled, set }
})
