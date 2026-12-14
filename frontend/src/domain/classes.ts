/**
 * Classes de personagem (decisão do autor em 2026-12-12): as 3 oficiais do RPG Maker (Ashen,
 * Shard e Lumen) e as criadas pelos usuários, para o RPG Maker (com o atributo da Centelha:
 * CON, DES ou INT) ou para outro sistema (nome, descrição e habilidades, sem Centelha nem Brasa).
 * Espelha `backend/src/modules/classes/domain/class-rules.ts`.
 */
import type { ClassInput, RPGClass, RPGClassWithSkills, SkillDraft, SparkAttribute } from '@/types/character.types'
import { DEFAULT_SKILL_TYPE } from './labels'
import { isSparkAttribute } from '@/utils/spark'
import { skillResourcePayload, type SkillResourceOption } from './skill-resource'
import { readSkillTargeting, targetingPayload } from './skill-targeting'

export const CLASS_LIMITS = {
  name: 50,
  description: 2000,
  skills: 20,
  skillName: 100,
  skillDescription: 2000,
  cost: 99,
  perUser: 50,
} as const

// ── Listas ────────────────────────────────────────────────

/** Classes que uma ficha do sistema pode escolher. */
export function classesOfSystem(classes: readonly RPGClass[], systemId: number): RPGClass[] {
  return classes.filter((c) => c.system.id === systemId)
}

export type ClassGroupKey = 'official' | 'mine' | 'others'

export const CLASS_GROUP_TITLES: Record<ClassGroupKey, string> = {
  official: 'Oficiais do RPG Maker',
  mine: 'Minhas classes',
  others: 'Da comunidade e das suas mesas',
}

export const classGroupOf = (c: Pick<RPGClass, 'official' | 'isMine'>): ClassGroupKey => (c.official ? 'official' : c.isMine ? 'mine' : 'others')

/** Grupos da lista (na ordem: oficiais, minhas, outras), sem os vazios. */
export function groupClasses(classes: readonly RPGClass[]): { key: ClassGroupKey; title: string; items: RPGClass[] }[] {
  return (['official', 'mine', 'others'] as const)
    .map((key) => ({ key, title: CLASS_GROUP_TITLES[key], items: classes.filter((c) => classGroupOf(c) === key) }))
    .filter((g) => g.items.length > 0)
}

const fold = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('pt-BR')

/** Busca por nome, descrição ou sistema (sem diferenciar acentos e maiúsculas). */
export function searchClasses(classes: readonly RPGClass[], query: string): RPGClass[] {
  const q = fold(query.trim())
  if (!q) return [...classes]
  return classes.filter((c) => [c.name, c.description, c.system.name].some((text) => fold(text).includes(q)))
}

/** Texto curto que descreve a classe na lista ("RPG Maker · Centelha (DES + POD) ÷ 2 · 3 habilidades"). */
export function classSubtitle(c: Pick<RPGClass, 'system' | 'sparkFormula' | 'skillCount'>): string {
  const skills = c.skillCount === 1 ? '1 habilidade' : `${c.skillCount} habilidades`
  return [c.system.name, c.sparkFormula ? `Centelha ${c.sparkFormula}` : null, skills].filter(Boolean).join(' · ')
}

/**
 * Opções do campo Classe da ficha. No RPG Maker a classe é obrigatória; nos outros sistemas,
 * "Sem classe" vem primeiro. A classe que a ficha já tem fica na lista mesmo que não apareça
 * mais (ex.: o dono a deixou privada).
 */
export function classSelectOptions(
  classes: readonly RPGClass[],
  { required, current }: { required: boolean; current?: { id: number; name: string } | null },
): { value: number; label: string }[] {
  const options = classes.map((c) => ({ value: c.id, label: c.official || c.isMine || !c.ownerName ? c.name : `${c.name} (de ${c.ownerName})` }))
  if (current && !classes.some((c) => c.id === current.id)) options.push({ value: current.id, label: current.name })
  return required ? options : [{ value: 0, label: 'Sem classe' }, ...options]
}

// ── Formulário ────────────────────────────────────────────

export interface ClassForm {
  systemId: number
  name: string
  description: string
  /** Só no RPG Maker. */
  sparkAttribute: SparkAttribute | ''
  isPublic: boolean
  skills: SkillDraft[]
}

export type ClassFormErrors = Partial<Record<'name' | 'description' | 'sparkAttribute' | 'skills', string>>

export function emptyClassForm(systemId = 0): ClassForm {
  return { systemId, name: '', description: '', sparkAttribute: '', isPublic: false, skills: [] }
}

export function classToForm(c: RPGClassWithSkills): ClassForm {
  return {
    systemId: c.system.id,
    name: c.name,
    description: c.description,
    sparkAttribute: c.sparkAttribute ?? '',
    isPublic: c.isPublic,
    skills: c.skills.map((s) => ({
      tempId: `s${s.id}`,
      id: s.id,
      type: s.type,
      name: s.name,
      description: s.description,
      sparkCost: s.sparkCost,
      emberCost: s.emberCost,
      upgradeDescription: s.upgradeDescription ?? '',
      resourceField: s.resourceField ?? null,
      resourceCost: s.resourceCost ?? 0,
      targeting: readSkillTargeting(s.targeting, s.type),
    })),
  }
}

/** Mesmas regras do servidor, com mensagens por campo. `usesSpark` = o sistema é o RPG Maker. */
export function validateClassForm(form: ClassForm, usesSpark: boolean): ClassFormErrors {
  const errors: ClassFormErrors = {}
  const name = form.name.trim()
  if (!name) errors.name = 'Dê um nome à classe.'
  else if (name.length > CLASS_LIMITS.name) errors.name = `Máximo de ${CLASS_LIMITS.name} caracteres.`
  if (form.description.trim().length > CLASS_LIMITS.description) errors.description = `Máximo de ${CLASS_LIMITS.description} caracteres.`
  if (usesSpark && !isSparkAttribute(form.sparkAttribute)) errors.sparkAttribute = 'Escolha o atributo da Centelha.'
  if (form.skills.length > CLASS_LIMITS.skills) errors.skills = `Use no máximo ${CLASS_LIMITS.skills} habilidades.`
  else {
    const names = form.skills.map((s) => s.name.trim().toLocaleLowerCase('pt-BR'))
    const repeated = names.find((n, i) => names.indexOf(n) !== i)
    if (repeated !== undefined) errors.skills = 'Duas habilidades com o mesmo nome.'
  }
  return errors
}

const cost = (value: unknown) => Math.min(Math.max(Math.trunc(Number(value) || 0), 0), CLASS_LIMITS.cost)

/**
 * Corpo do POST/PATCH /classes. Sem Centelha (outros sistemas), as habilidades vão sem custo de
 * Centelha e sem aprimoramento, mas podem gastar um dos `resources` (Recursos da ficha do sistema);
 * a passiva nunca tem custo. Na edição, o sistema não vai (não muda).
 */
export function classPayload(form: ClassForm, usesSpark: boolean, creating: boolean, resources: readonly SkillResourceOption[] = []): ClassInput {
  return {
    ...(creating && { systemId: form.systemId }),
    name: form.name.trim(),
    description: form.description.trim(),
    ...(usesSpark && isSparkAttribute(form.sparkAttribute) && { sparkAttribute: form.sparkAttribute }),
    isPublic: form.isPublic,
    skills: form.skills.map((s) => {
      const withCost = usesSpark && s.type !== 'PASSIVA'
      const upgrade = withCost ? s.upgradeDescription.trim() : ''
      return {
        name: s.name.trim(),
        type: s.type ?? DEFAULT_SKILL_TYPE,
        description: s.description.trim(),
        sparkCost: withCost ? cost(s.sparkCost) : 0,
        upgradeDescription: upgrade || null,
        emberCost: upgrade ? cost(s.emberCost) : 0,
        targeting: targetingPayload(s.targeting, s.type, usesSpark),
        ...skillResourcePayload(s, usesSpark ? [] : resources),
      }
    }),
  }
}
