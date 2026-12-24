import { DEFAULT_SKILL_DAMAGE_TYPE, isSkillDamageType, type SkillDamageType } from './damage-defense'
import { normalizeEffect, type EffectInput, type TokenEffect } from './token-effects'

/**
 * Alvos e efeito da habilidade (pedido do autor em 2026-12-14: "ao clicar usar em uma habilidade
 * com efeito, escolhemos quais peças serão afetadas, já definido dano/cura ou pular turno").
 *
 * - Uma habilidade com alvos (`targeting`), ao ser usada na Mesa, pede as peças afetadas.
 * - **roll:** o que o dado da habilidade (o da descrição, ou o do aprimoramento) faz em cada
 *   alvo: `DANO` tira Vida (o escudo absorve primeiro), `CURA` devolve Vida (até o máximo),
 *   `NENHUM` só mostra a rolagem, como antes.
 * - **effect:** efeito pronto posto em cada alvo (o mesmo formulário da aba Combate: ícone,
 *   duração, dano/cura por turno, "Perde a vez"…). `null` = nenhum.
 * - **upgradeEffect:** o efeito do uso **aprimorado** (com Brasa, só no RPG Maker), quando ele é
 *   diferente: mais turnos, mais dano por turno, "Perde a vez"… `null` = o aprimorado põe o mesmo
 *   `effect` (pedido do autor em 2026-12-14: "na habilidade não configuramos o aprimoramento do efeito").
 * - **damageType:** com `DANO`, qual Defesa dos alvos desconta (`FISICO` ou `SOBRENATURAL`, o padrão:
 *   as habilidades vêm da Centelha; `domain/damage-defense.ts`). Sem `DANO`, não importa.
 * - `null` (sem alvos) = a habilidade funciona como antes: só a rolagem no chat. A passiva nunca
 *   tem alvos (não é usada na mesa).
 */

export const SKILL_TARGET_ROLLS = ['DANO', 'CURA', 'NENHUM'] as const
export type SkillTargetRoll = (typeof SKILL_TARGET_ROLLS)[number]

/** Peças de uma vez num uso da habilidade. */
export const SKILL_TARGETS_MAX = 20

/** O efeito guardado na habilidade (sem id: cada alvo ganha o seu). */
export type SkillEffect = Omit<TokenEffect, 'id'>

export interface SkillTargeting {
  roll: SkillTargetRoll
  effect: SkillEffect | null
  /** Efeito do uso aprimorado (`null` = o mesmo `effect`). */
  upgradeEffect: SkillEffect | null
  /** Com `DANO`: a Defesa dos alvos que desconta. */
  damageType: SkillDamageType
}

/** O que um uso faz nos alvos: o dado, o tipo do dano e o efeito daquele uso (normal ou aprimorado). */
export interface SkillTargetUse {
  roll: SkillTargetRoll
  damageType: SkillDamageType
  effect: SkillEffect | null
}

const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)

const isTargetRoll = (value: unknown): value is SkillTargetRoll => (SKILL_TARGET_ROLLS as readonly unknown[]).includes(value)

/**
 * Alvos no formato guardado (lê o banco e limpa o que vem da tela). `type` = tipo da habilidade:
 * a passiva não tem alvos. Sem dano/cura e sem efeito (nem no aprimorado), não há o que fazer nos
 * alvos: `null`.
 */
export function normalizeSkillTargeting(input: unknown, type?: string): SkillTargeting | null {
  if (type === 'PASSIVA' || !isRecord(input)) return null
  const roll = isTargetRoll(input.roll) ? input.roll : 'NENHUM'
  const effect = readEffect(input.effect)
  const upgradeEffect = readEffect(input.upgradeEffect)
  if (roll === 'NENHUM' && !effect && !upgradeEffect) return null
  const damageType = isSkillDamageType(input.damageType) ? input.damageType : DEFAULT_SKILL_DAMAGE_TYPE
  return { roll, effect, upgradeEffect, damageType }
}

/**
 * O que o uso faz nos alvos: o aprimorado põe o `upgradeEffect` (se houver), senão o mesmo efeito.
 * `null` = esse uso não tem o que fazer nos alvos (rola como uma habilidade sem alvos): é o caso
 * do uso normal de uma habilidade que só tem efeito quando aprimorada.
 */
export function skillTargetUse(targeting: SkillTargeting | null, upgrade: boolean): SkillTargetUse | null {
  if (!targeting) return null
  const effect = upgrade && targeting.upgradeEffect ? targeting.upgradeEffect : targeting.effect
  if (targeting.roll === 'NENHUM' && !effect) return null
  return { roll: targeting.roll, damageType: targeting.damageType ?? DEFAULT_SKILL_DAMAGE_TYPE, effect }
}

function readEffect(raw: unknown): SkillEffect | null {
  return isRecord(raw) && typeof raw.name === 'string' && raw.name.trim() !== '' ? withoutId(normalizeEffect('', raw as unknown as EffectInput)) : null
}

function withoutId({ id: _id, ...effect }: TokenEffect): SkillEffect {
  return effect
}

/**
 * Peças escolhidas como alvo: sem repetir, até o máximo. Erro em texto se a lista vier
 * errada, ou `null` se está ok.
 */
export function targetsError(tokenIds: readonly number[]): string | null {
  if (tokenIds.length > SKILL_TARGETS_MAX) return `Escolha até ${SKILL_TARGETS_MAX} peças de uma vez`
  if (new Set(tokenIds).size !== tokenIds.length) return 'Cada peça entra uma vez só'
  return null
}

/** O que o uso fez em um alvo (para o chat). */
export interface TargetOutcome {
  name: string
  /** A peça já estava morta: nada aconteceu. */
  dead?: boolean
  /** A peça já tinha o máximo de efeitos: o efeito não entrou. */
  full?: boolean
}

/**
 * Texto do chat com os alvos ("Alvos: Lobo e Corvo."). Os números não aparecem por alvo: a Vida
 * de criaturas e NPCs é segredo dos jogadores (a rolagem já mostra o total do dano ou da cura).
 * O efeito aparece no cartão da rolagem.
 */
export function targetsMessage(outcomes: readonly TargetOutcome[]): string {
  const names = (list: readonly TargetOutcome[]) => joinNames(list.map((o) => o.name))
  const alive = outcomes.filter((o) => !o.dead)
  const parts = [alive.length ? `Alvos: ${names(alive)}.` : 'Nenhum alvo vivo.']
  const full = alive.filter((o) => o.full)
  if (full.length) parts.push(`Sem espaço para mais efeitos: ${names(full)}.`)
  const dead = outcomes.filter((o) => o.dead)
  if (dead.length) parts.push(`Fora de combate: ${names(dead)}.`)
  return parts.join(' ')
}

/** "Lobo", "Lobo e Corvo", "Lobo, Corvo e Iris". */
export function joinNames(names: readonly string[]): string {
  if (names.length <= 1) return names[0] ?? ''
  return `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`
}
