import { computed, onScopeDispose, readonly, ref } from 'vue'

const REDUCED_QUERY = '(prefers-reduced-motion: reduce)'

/**
 * O aparelho pede "reduzir movimento" agora (leitura única, para as preferências salvas: Dados 3D
 * e Fundo animado). Sem `matchMedia`, como nos testes, trata como não.
 */
export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(REDUCED_QUERY).matches
}

/**
 * "Ver animação" vale para a sessão toda: depois do toque (no tutorial ou nos
 * dados da mesa), todos os temas do tutorial animam e os dados rolam. Recarregar
 * a página volta a respeitar o aparelho.
 */
const motionAllowed = ref(false)

/** Liga ou desliga a escolha "Ver animação" (o `false` serve para os testes). */
export function setMotionAllowed(value: boolean) {
  motionAllowed.value = value
}

/**
 * O aparelho pede "reduzir movimento" (Windows: Efeitos de animação desligado;
 * Android: Remover animações; iPhone: Reduzir movimento). Por padrão o tutorial
 * e os dados da mesa respeitam e aparecem parados; a pessoa pode pedir a animação
 * mesmo assim.
 */
export function useReducedMotion() {
  // Sem matchMedia (navegador muito antigo, testes): trata como sem pedido
  const media = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia(REDUCED_QUERY)
    : null
  const reduced = ref(media?.matches ?? false)
  const onChange = (e: MediaQueryListEvent) => (reduced.value = e.matches)
  media?.addEventListener?.('change', onChange)
  onScopeDispose(() => media?.removeEventListener?.('change', onChange))

  return {
    /** O aparelho pede menos movimento. */
    reduced: readonly(reduced),
    /** A pessoa tocou em "Ver animação". */
    motionAllowed: readonly(motionAllowed),
    /** A cena fica parada: o aparelho pede e a pessoa não pediu a animação. */
    still: computed(() => reduced.value && !motionAllowed.value),
    allowMotion: () => setMotionAllowed(true),
  }
}
