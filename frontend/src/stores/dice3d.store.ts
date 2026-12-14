import { defineStore } from 'pinia'
import { ref } from 'vue'
import { DICE3D_STORAGE_KEY, dice3DEnabled } from '@/domain/dice-3d'

/** O aparelho pede "reduzir movimento" (sem `matchMedia`, como nos testes, trata como não). */
function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * "Dados 3D" (Configurações → Mesa), salvo no aparelho. Sem escolha, ligado, menos em quem
 * pede "reduzir movimento" (regra em `domain/dice-3d.ts`).
 */
export const useDice3DStore = defineStore('dice3d', () => {
  const enabled = ref(dice3DEnabled(localStorage.getItem(DICE3D_STORAGE_KEY), prefersReducedMotion()))

  function set(on: boolean) {
    enabled.value = on
    localStorage.setItem(DICE3D_STORAGE_KEY, on ? 'on' : 'off')
  }

  return { enabled, set }
})
