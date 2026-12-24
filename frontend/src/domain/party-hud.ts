/**
 * HUD de Vida da mesa (pedido do autor em 2026-12-24: "uma aba de vida de todos os jogadores e NPC,
 * sem fundo, igual a um RPG"; antes, as peças com Vida só apareciam juntas na batalha).
 *
 * - Fica sobre o mapa, sempre à vista: retrato, nome, Vida (com o escudo) e Centelha de cada peça
 *   da cena, em grupos: Personagens (as minhas primeiro), NPCs e Criaturas.
 * - Peças escondidas pela névoa não aparecem (o HUD não pode revelar o que o mapa esconde).
 * - Tocar num retrato escolhe a peça (dois toques abrem a Ficha); no modo de mirar ou de dano e
 *   cura, tocar põe ou tira a peça dos alvos, como no mapa.
 * - Na batalha (pedido do autor em 2026-12-24: "a ordem dos personagens deve ser a ordem da
 *   batalha"; o painel Batalha saiu), a lista segue a fila e as peças de fora ficam num grupo
 *   recolhido embaixo. O Mestre muda a fila arrastando os retratos. Acabou a batalha, volta aos grupos.
 */
import type { BoardCombat, BoardToken } from '@/types/table.types'
import { combatantKind, combatants } from './battle'
import { hpVisible, resourcePercent } from './board'

export type HudGroupId = 'character' | 'npc' | 'creature' | 'battle' | 'outside'

export const HUD_GROUP_LABELS: Record<HudGroupId, string> = {
  character: 'Personagens',
  npc: 'NPCs',
  creature: 'Criaturas',
  battle: 'Na batalha',
  outside: 'Fora da batalha',
}

/** Grupos que começam recolhidos (podem ser muitos): as criaturas e, na batalha, as peças de fora. */
export const HUD_COLLAPSED: readonly HudGroupId[] = ['creature', 'outside']

export interface HudGroup {
  id: HudGroupId
  label: string
  tokens: BoardToken[]
}

const ORDER = ['character', 'npc', 'creature'] as const
const byName = (a: BoardToken, b: BoardToken) => a.name.localeCompare(b.name, 'pt-BR', { numeric: true, sensitivity: 'base' })

/** Personagens (os meus primeiro), NPCs e Criaturas, cada um em ordem de nome (só os que têm peças). */
function byKind(tokens: readonly BoardToken[], myId: number | undefined): HudGroup[] {
  return ORDER.map((id) => {
    const list = tokens.filter((t) => combatantKind(t) === id).sort(byName)
    if (id === 'character' && myId !== undefined) list.sort((a, b) => Number(b.ownerId === myId) - Number(a.ownerId === myId))
    return { id, label: HUD_GROUP_LABELS[id], tokens: list }
  }).filter((g) => g.tokens.length > 0)
}

/**
 * Os grupos do HUD (só os que têm peças), sem as peças escondidas pela névoa. Com uma batalha na
 * cena: "Na batalha", na ordem da fila, e "Fora da batalha" (na ordem dos grupos de sempre).
 */
export function hudGroups(
  tokens: readonly BoardToken[],
  opts: { hiddenIds?: readonly number[]; myId?: number; combat?: BoardCombat | null },
): HudGroup[] {
  const hidden = new Set(opts.hiddenIds ?? [])
  const shown = tokens.filter((t) => !hidden.has(t.id))
  if (!opts.combat) return byKind(shown, opts.myId)
  const inBattle = combatants(opts.combat, [...tokens])
    .map((c) => c.token)
    .filter((t) => !hidden.has(t.id))
  const inside = new Set(opts.combat.entries.map((e) => e.tokenId))
  const outside = byKind(
    shown.filter((t) => !inside.has(t.id)),
    opts.myId,
  ).flatMap((g) => g.tokens)
  return [
    { id: 'battle' as const, label: HUD_GROUP_LABELS.battle, tokens: inBattle },
    { id: 'outside' as const, label: HUD_GROUP_LABELS.outside, tokens: outside },
  ].filter((g) => g.tokens.length > 0)
}

// ── Mudar a fila arrastando os retratos (Mestre) ──

/**
 * Onde a peça arrastada fica na lista: quantos retratos (sem contar ela) têm o meio acima do
 * ponteiro. `centers` = o meio de cada retrato, na ordem em que estavam ao começar a arrastar.
 */
export function dragIndex(centers: readonly number[], from: number, y: number): number {
  return centers.reduce((index, center, i) => (i !== from && center < y ? index + 1 : index), 0)
}

/**
 * A posição na fila do servidor para soltar `tokenId` no lugar `toIndex` da lista do HUD (que
 * pode esconder peças pela névoa): a peça toma o lugar da que estava ali. `null` = não mudou.
 */
export function battleDropPosition(combat: BoardCombat, shownIds: readonly number[], tokenId: number, toIndex: number): number | null {
  const from = shownIds.indexOf(tokenId)
  if (from < 0) return null
  const index = Math.min(Math.max(Math.round(toIndex), 0), shownIds.length - 1)
  if (index === from) return null
  const position = combat.entries.findIndex((e) => e.tokenId === shownIds[index])
  return position < 0 ? null : position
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
