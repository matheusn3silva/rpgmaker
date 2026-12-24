/**
 * HUD de Vida da mesa (pedido do autor em 2026-12-24: "uma aba de vida de todos os jogadores e NPC,
 * sem fundo, igual a um RPG"; antes, as peças com Vida só apareciam juntas na batalha).
 *
 * - Fica sobre o mapa, sempre à vista: retrato, nome, Vida (com o escudo) e Centelha de cada peça
 *   da cena, em grupos: Personagens (as minhas primeiro), NPCs e Criaturas.
 * - Peças escondidas pela névoa não aparecem (o HUD não pode revelar o que o mapa esconde).
 * - Tocar num retrato escolhe a peça (dois toques abrem a Ficha); no modo de mirar ou de dano e
 *   cura, tocar põe ou tira a peça dos alvos, como no mapa.
 */
import type { BoardToken } from '@/types/table.types'
import { combatantKind } from './battle'
import { hpVisible, resourcePercent } from './board'

export type HudGroupId = 'character' | 'npc' | 'creature'

export const HUD_GROUP_LABELS: Record<HudGroupId, string> = {
  character: 'Personagens',
  npc: 'NPCs',
  creature: 'Criaturas',
}

export interface HudGroup {
  id: HudGroupId
  label: string
  tokens: BoardToken[]
}

const ORDER: HudGroupId[] = ['character', 'npc', 'creature']
const byName = (a: BoardToken, b: BoardToken) => a.name.localeCompare(b.name, 'pt-BR', { numeric: true, sensitivity: 'base' })

/** Os grupos do HUD (só os que têm peças), sem as peças escondidas pela névoa. */
export function hudGroups(tokens: readonly BoardToken[], opts: { hiddenIds?: readonly number[]; myId?: number }): HudGroup[] {
  const hidden = new Set(opts.hiddenIds ?? [])
  const shown = tokens.filter((t) => !hidden.has(t.id))
  return ORDER.map((id) => {
    const list = shown.filter((t) => combatantKind(t) === id).sort(byName)
    // Personagens: os meus primeiro
    if (id === 'character' && opts.myId !== undefined) list.sort((a, b) => Number(b.ownerId === opts.myId) - Number(a.ownerId === opts.myId))
    return { id, label: HUD_GROUP_LABELS[id], tokens: list }
  }).filter((g) => g.tokens.length > 0)
}

/** As barras de um retrato do HUD (`null` = quem olha não vê aquele número). */
export interface HudBars {
  hp: { value: number; max: number; percent: number; shieldPercent: number } | null
  spark: { value: number; max: number; percent: number } | null
}

/**
 * Vida (com o escudo, em cinza depois dela) só para quem a vê (\`hpVisible\`: criaturas e NPCs só
 * para o Mestre); Centelha só nos personagens que a têm.
 */
export function hudBars(token: BoardToken, viewerControls: boolean): HudBars {
  const hp = hpVisible(token, viewerControls)
    ? (() => {
        const bar = Math.max(token.maxHp, token.hp + token.shield)
        return {
          value: token.hp,
          max: token.maxHp,
          percent: resourcePercent(token.hp, bar),
          shieldPercent: token.shield > 0 ? resourcePercent(token.shield, bar) : 0,
        }
      })()
    : null
  const spark = token.maxSpark !== null && token.maxSpark > 0 && token.spark !== null ? { value: token.spark, max: token.maxSpark, percent: resourcePercent(token.spark, token.maxSpark) } : null
  return { hp, spark }
}

/** Preferência do HUD aberto/recolhido (vale para todas as mesas, neste aparelho). */
export const HUD_STORAGE_KEY = 'rpgmaker.table.hud'

export function readHudOpen(storage: Pick<Storage, 'getItem'> | undefined): boolean {
  try {
    return storage?.getItem(HUD_STORAGE_KEY) !== 'closed'
  } catch {
    return true
  }
}

export function writeHudOpen(storage: Pick<Storage, 'setItem'> | undefined, open: boolean): void {
  try {
    storage?.setItem(HUD_STORAGE_KEY, open ? 'open' : 'closed')
  } catch {
    // Sem armazenamento (modo privado): só não lembra
  }
}

/**
 * Altura da lista do HUD (pedido do autor em 2026-12-24: "em telas grandes, podem deixar da altura
 * que quiserem; largura não mexe"). Arrasta-se a alça de baixo; dois toques nela voltam ao automático
 * (`null`: até um terço da tela no celular e metade no computador). Vale para todas as mesas, neste aparelho.
 */
export const HUD_HEIGHT_KEY = 'rpgmaker.table.hud.height'
/** Menor altura da lista (px): um retrato e meio. */
export const HUD_HEIGHT_MIN = 72
/** Passo das setas do teclado na alça (px). */
export const HUD_HEIGHT_STEP = 24

/** A altura dentro dos limites: no mínimo `HUD_HEIGHT_MIN`, no máximo o espaço que sobra no mapa. */
export function clampHudHeight(height: number, max: number): number {
  return Math.round(Math.max(HUD_HEIGHT_MIN, Math.min(height, Math.max(max, HUD_HEIGHT_MIN))))
}

export function readHudHeight(storage: Pick<Storage, 'getItem'> | undefined): number | null {
  try {
    const value = Number(storage?.getItem(HUD_HEIGHT_KEY))
    return Number.isFinite(value) && value >= HUD_HEIGHT_MIN ? Math.round(value) : null
  } catch {
    return null
  }
}

export function writeHudHeight(storage: Pick<Storage, 'setItem' | 'removeItem'> | undefined, height: number | null): void {
  try {
    if (height === null) storage?.removeItem(HUD_HEIGHT_KEY)
    else storage?.setItem(HUD_HEIGHT_KEY, String(Math.round(height)))
  } catch {
    // Sem armazenamento (modo privado): só não lembra
  }
}
