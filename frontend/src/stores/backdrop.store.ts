import { defineStore } from 'pinia'
import { ref } from 'vue'
import { prefersReducedMotion } from '@/composables/useReducedMotion'
import { BACKDROP_STORAGE_KEY, backdropEnabled, savedBackdropChoice } from '@/domain/backdrop'

/**
 * "Fundo animado" (Configurações → Tema), salvo no aparelho. Sem escolha, ligado, menos em
 * quem pede "reduzir movimento" (regra em `domain/backdrop.ts`).
 */
export const useBackdropStore = defineStore('backdrop', () => {
  const enabled = ref(backdropEnabled(savedBackdropChoice((key) => localStorage.getItem(key)), prefersReducedMotion()))

  function set(on: boolean) {
    enabled.value = on
    localStorage.setItem(BACKDROP_STORAGE_KEY, on ? 'on' : 'off')
  }

  return { enabled, set }
})
