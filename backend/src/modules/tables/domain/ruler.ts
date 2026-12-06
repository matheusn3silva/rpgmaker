/**
 * Régua do tabuleiro (como no Owlbear): enquanto alguém mede, os outros veem a linha.
 * Ela não é salva: vai pelo WebSocket e some quando a pessoa solta (ou sai da mesa).
 * Os pontos ficam em casas (o centro de uma casa, como 2.5), igual às peças e desenhos.
 */

export interface RulerPoint {
  x: number
  y: number
}

export interface RulerLine {
  sceneId: number
  from: RulerPoint
  to: RulerPoint
}

/** Limite de coordenada (o mesmo dos desenhos, com folga). */
const COORD_LIMIT = 10_001

function point(value: unknown): RulerPoint | null {
  if (!value || typeof value !== 'object') return null
  const { x, y } = value as Record<string, unknown>
  if (typeof x !== 'number' || typeof y !== 'number') return null
  if (!Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x) > COORD_LIMIT || Math.abs(y) > COORD_LIMIT) return null
  return { x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 }
}

/**
 * Lê o que o cliente mandou: uma régua válida, `null` (parou de medir) ou
 * `undefined` (lixo: o servidor ignora). Só passa adiante o que conhece.
 */
export function parseRuler(body: unknown): RulerLine | null | undefined {
  if (body === null || (typeof body === 'object' && (body as { ruler?: unknown }).ruler === null)) return null
  if (!body || typeof body !== 'object') return undefined
  const raw = (body as { ruler?: unknown }).ruler
  if (!raw || typeof raw !== 'object') return undefined
  const { sceneId, from, to } = raw as Record<string, unknown>
  if (typeof sceneId !== 'number' || !Number.isInteger(sceneId) || sceneId < 1) return undefined
  const a = point(from)
  const b = point(to)
  if (!a || !b) return undefined
  return { sceneId, from: a, to: b }
}
