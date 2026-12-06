/**
 * Desfazer (Ctrl+Z) dos desenhos. Cada pessoa tem a própria pilha, só do que ela fez
 * nesta cena: desenhar (desfazer = apagar), apagar um desenho (desfazer = devolver da
 * lixeira) e, para o Mestre, limpar tudo (desfazer = devolver a última limpeza).
 * O servidor guarda os apagados por 1 hora.
 */

export type DrawingUndo =
  | { kind: 'draw'; id: number }
  | { kind: 'erase'; id: number }
  | { kind: 'clear' }

/** Quantos passos dá para voltar. */
export const UNDO_LIMIT = 50

/** Pilha com o passo novo no fim (os mais antigos saem quando passa do limite). */
export function pushUndo(stack: DrawingUndo[], entry: DrawingUndo, limit = UNDO_LIMIT): DrawingUndo[] {
  return [...stack, entry].slice(-limit)
}

/**
 * O desenho provisório (id negativo) ganhou o id definitivo do servidor: atualiza a pilha.
 */
export function replaceUndoId(stack: DrawingUndo[], from: number, to: number): DrawingUndo[] {
  return stack.map((e) => (e.kind !== 'clear' && e.id === from ? { ...e, id: to } : e))
}

/** Ctrl+Z (ou Cmd+Z no Mac), sem Shift nem Alt. */
export function isUndoShortcut(event: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'shiftKey' | 'altKey'>): boolean {
  return (event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'z'
}

/** Foco num campo de texto: o Ctrl+Z é do campo (desfaz a digitação), não do tabuleiro. */
export function isTypingTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  return !!el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName))
}
