/**
 * Classes de personagem (decisão do autor em 2026-12-12: "Classes são livres para os jogadores e
 * mestres"; "usuários tenham total liberdade para fazer Fichas, Sistemas, Classes…").
 *
 *  - As 3 oficiais (Ashen, Shard e Lumen) são do RPG Maker, sem dono: ninguém edita, todos usam
 *    e copiam.
 *  - Qualquer um cria classes para um sistema que possa usar nas fichas. Privada (só o dono) ou
 *    pública (todos usam e copiam). Quem joga numa mesa usa também as classes do Mestre dela.
 *  - No RPG Maker a classe escolhe o atributo da Centelha (CON, DES ou INT) e as habilidades
 *    têm custo de Centelha, aprimoramento e custo de Brasa. Nos outros sistemas não há Centelha
 *    nem Brasa: a classe tem nome, descrição e habilidades, e cada habilidade pode gastar um
 *    Recurso da ficha do sistema (Mana, Energia…).
 */
import { isSkillType, DEFAULT_SKILL_TYPE, type SkillTypeKey } from '../../characters/domain/skill-types'
import type { SheetField } from '../../systems/domain/sheet-template'
import { normalizeSkillResource } from '../../systems/domain/skill-resource'
import { normalizeSkillTargeting, type SkillTargeting } from '../../tables/domain/skill-targeting'

export const CLASS_LIMITS = {
  name: 50,
  description: 2000,
  skills: 20,
  skillName: 100,
  skillDescription: 2000,
  /** Custo de Centelha ou de Brasa de uma habilidade. */
  cost: 99,
  /** Classes por usuário. */
  perUser: 50,
} as const

export const CLASS_NOT_FOUND = 'Classe não encontrada'

/** O que a política precisa saber de uma classe. */
export interface ClassAccessInfo {
  ownerId: number | null
  isPublic: boolean
}

export const ClassPolicy = {
  /** Veio com o app (Ashen, Shard e Lumen). */
  isOfficial: (c: ClassAccessInfo) => c.ownerId === null,
  isOwner: (c: ClassAccessInfo, userId: number) => c.ownerId !== null && c.ownerId === userId,
  canEdit: (c: ClassAccessInfo, userId: number) => ClassPolicy.isOwner(c, userId),
  /**
   * Escolher na ficha (e ver): oficial, sua, pública ou de um Mestre de uma mesa onde joga
   * (`masterIds`). Manter a classe que a ficha já tem sempre pode (fica no serviço).
   */
  canUse: (c: ClassAccessInfo, userId: number, masterIds: readonly number[] = []) =>
    c.ownerId === null || c.isPublic || c.ownerId === userId || masterIds.includes(c.ownerId),
}

/** Nome da cópia ("Cópia de X"), cortado no limite. */
export function copyClassName(name: string): string {
  return `Cópia de ${name}`.slice(0, CLASS_LIMITS.name).trimEnd()
}

export interface ClassSkillInput {
  name: string
  type?: string
  description: string
  sparkCost?: number
  upgradeDescription?: string | null
  emberCost?: number
  resourceField?: string | null
  resourceCost?: number
  /** Alvos e efeito na mesa (`tables/domain/skill-targeting.ts`). */
  targeting?: unknown
}

export interface ClassSkillData {
  name: string
  type: SkillTypeKey
  description: string
  sparkCost: number
  upgradeDescription: string | null
  emberCost: number
  resourceField: string | null
  resourceCost: number
  targeting: SkillTargeting | null
}

type Result<T> = { ok: true; value: T } | { ok: false; error: string }

const clampCost = (value: number | undefined) => Math.min(Math.max(Math.trunc(value ?? 0), 0), CLASS_LIMITS.cost)

/**
 * Confere e limpa as habilidades da classe. `withSpark` = o sistema tem Centelha e Brasa (só o
 * RPG Maker): sem ele, os custos ficam 0 e não há aprimoramento, mas a habilidade pode gastar um
 * dos `resources` (Recursos da ficha do sistema). A passiva não tem custo.
 */
export function normalizeClassSkills(
  input: readonly ClassSkillInput[],
  withSpark: boolean,
  resources: readonly SheetField[] = [],
): Result<ClassSkillData[]> {
  if (input.length > CLASS_LIMITS.skills) return { ok: false, error: `Use no máximo ${CLASS_LIMITS.skills} habilidades por classe` }
  const names = new Set<string>()
  const skills: ClassSkillData[] = []
  for (const item of input) {
    const name = item.name.trim()
    const description = item.description.trim()
    if (!name || !description) return { ok: false, error: 'Cada habilidade precisa de nome e descrição' }
    if (name.length > CLASS_LIMITS.skillName) return { ok: false, error: `O nome da habilidade deve ter no máximo ${CLASS_LIMITS.skillName} caracteres` }
    if (description.length > CLASS_LIMITS.skillDescription) {
      return { ok: false, error: `A descrição da habilidade deve ter no máximo ${CLASS_LIMITS.skillDescription} caracteres` }
    }
    const key = name.toLocaleLowerCase('pt-BR')
    if (names.has(key)) return { ok: false, error: `Duas habilidades com o nome "${name}"` }
    names.add(key)
    const type = isSkillType(item.type) ? item.type : DEFAULT_SKILL_TYPE
    const passive = type === 'PASSIVA'
    const upgrade = withSpark && !passive ? item.upgradeDescription?.trim() || null : null
    if (upgrade && upgrade.length > CLASS_LIMITS.skillDescription) {
      return { ok: false, error: `O aprimoramento deve ter no máximo ${CLASS_LIMITS.skillDescription} caracteres` }
    }
    const resource = normalizeSkillResource({ ...item, type }, withSpark ? null : resources)
    if (!resource.ok) return { ok: false, error: `${name}: ${resource.error}` }
    skills.push({
      name,
      type,
      description,
      sparkCost: withSpark && !passive ? clampCost(item.sparkCost) : 0,
      upgradeDescription: upgrade,
      emberCost: upgrade ? clampCost(item.emberCost) : 0,
      ...resource.value,
      targeting: normalizeSkillTargeting(item.targeting, type),
    })
  }
  return { ok: true, value: skills }
}
