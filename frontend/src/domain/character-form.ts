/**
 * Regras do formulário de personagem (criar/editar), sem Vue: fáceis de testar.
 * A tela só liga estes dados aos componentes; o que é enviado ao backend sai daqui.
 */
import type { Character, CharacterSkill, SkillDraft } from '@/types/character.types'
import { ATTRIBUTES, DEFAULT_SKILL_TYPE } from './labels'
import { ALL_BASE_PARTS, hasPart } from './system-sheet'
import { statusFrom, type EditableStatus } from './editable-status'
import { skillResourcePayload, type SkillResourceOption } from './skill-resource'
import { readSkillTargeting, targetingPayload } from './skill-targeting'
import type { BasePart } from '@/types/system.types'

/** Limites do backend (CharacterInputDto), repetidos aqui para avisar antes de salvar. */
export const LIMITS = { name: 50, race: 30, personality: 50, occupation: 50, skillName: 100 } as const

/** Perícia: máximo recomendado pelo sistema (não é trava). */
export const RECOMMENDED_PROFICIENCY_MAX = 18

export interface CharacterForm {
  /** Sistema de RPG da ficha (0 = ainda não escolhido: o servidor usa o oficial). */
  systemId: number
  /** Mundo da ficha (0 = sem mundo). */
  worldId: number
  name: string
  race: string
  classId: number
  level: number
  age: number
  personality: string
  occupation: string
  height: number
  weight: number
  coins: number
  strength: number
  dexterity: number
  constitution: number
  intelligence: number
  education: number
  presence: number
  size: number
  power: number
  /**
   * Vida, Centelha, Brasa, Alma e Movimento. `null` = ficha nova: o servidor calcula pelos atributos.
   * Depois da criação (ou ao importar), os valores são editados à mão e enviados como estão.
   */
  status: EditableStatus | null
  history: string
}

/** Valores iniciais de um personagem novo (iguais aos padrões do backend). */
export function emptyForm(): CharacterForm {
  return {
    systemId: 0,
    worldId: 0,
    name: '',
    race: '',
    classId: 0,
    level: 0,
    age: 0,
    personality: '',
    occupation: '',
    height: 0,
    weight: 0,
    coins: 0,
    strength: 10,
    dexterity: 10,
    constitution: 10,
    intelligence: 10,
    education: 10,
    presence: 10,
    size: 10,
    power: 10,
    status: null,
    history: '',
  }
}

/** Preenche o formulário a partir de um personagem salvo (campos ausentes ficam no padrão). */
export function formFromCharacter(character: Character): CharacterForm {
  const base = emptyForm()
  return {
    ...base,
    systemId: character.system?.id ?? 0,
    worldId: character.world?.id ?? 0,
    name: character.name,
    race: character.race,
    classId: character.classId ?? 0,
    level: character.level,
    age: character.age ?? 0,
    personality: character.personality ?? '',
    occupation: character.occupation ?? '',
    height: character.height ?? 0,
    weight: character.weight ?? 0,
    coins: character.coins ?? 0,
    // Só as chaves de atributo (o objeto do backend também traz id/characterId)
    ...(character.attributes &&
      Object.fromEntries(ATTRIBUTES.map(({ key }) => [key, character.attributes![key] ?? base[key]]))),
    ...(character.status && { status: statusFrom(character.status) }),
    history: character.history ?? '',
  }
}

/** Valor de cada perícia do personagem: { proficiencyId: valor }. */
export function proficiencyValuesFrom(character: Pick<Character, 'proficiencies'>): Record<number, number> {
  return Object.fromEntries(character.proficiencies.map((p) => [p.proficiencyId, p.value]))
}

export type FormErrors = Partial<Record<'name' | 'race' | 'classId' | 'personality' | 'occupation', string>>

/**
 * Mesmas regras do backend, com mensagens por campo. A classe só é obrigatória no RPG Maker
 * (o sistema com o Arquétipo; `parts`, de domain/system-sheet.ts); nos outros, é opcional.
 */
export function validateForm(form: CharacterForm, parts: readonly BasePart[] = ALL_BASE_PARTS): FormErrors {
  const errors: FormErrors = {}
  if (!form.name.trim()) errors.name = 'Informe o nome.'
  else if (form.name.trim().length > LIMITS.name) errors.name = `Máximo de ${LIMITS.name} caracteres.`
  if (!form.race.trim()) errors.race = 'Informe a raça.'
  else if (form.race.trim().length > LIMITS.race) errors.race = `Máximo de ${LIMITS.race} caracteres.`
  if (hasPart(parts, 'ARQUETIPO') && !form.classId) errors.classId = 'Escolha uma classe.'
  if (form.personality.length > LIMITS.personality) errors.personality = `Máximo de ${LIMITS.personality} caracteres.`
  if (form.occupation.length > LIMITS.occupation) errors.occupation = `Máximo de ${LIMITS.occupation} caracteres.`
  return errors
}

/**
 * Corpo do POST/PUT /characters. O PUT substitui tudo: texto vazio vai como
 * ausente e o backend grava null (é assim que se "apaga" personalidade/ocupação).
 * Todas as perícias do catálogo são enviadas (0 nas não preenchidas).
 */
export function toCharacterPayload(form: CharacterForm, proficiencyValues: Record<number, number>) {
  const { status, ...rest } = form
  return {
    ...rest,
    // Ficha nova: sem os status (o servidor calcula). Depois: os valores editados.
    ...(status ? statusFrom(status) : {}),
    // Qualquer sistema pode ter classe (as dele); 0 = sem classe
    classId: form.classId || null,
    personality: form.personality.trim() || undefined,
    occupation: form.occupation.trim() || undefined,
    history: form.history.trim() ? form.history : undefined,
    systemId: form.systemId || undefined,
    worldId: form.worldId || null,
    proficiencies: Object.entries(proficiencyValues).map(([id, value]) => ({
      proficiencyId: Number(id),
      value: Math.max(0, Math.trunc(Number(value) || 0)),
    })),
  }
}

export function skillDraftFrom(skill: CharacterSkill): SkillDraft {
  return {
    tempId: crypto.randomUUID(),
    id: skill.id,
    type: skill.type ?? DEFAULT_SKILL_TYPE,
    name: skill.name,
    description: skill.description,
    sparkCost: skill.sparkCost ?? 0,
    emberCost: skill.emberCost ?? 0,
    upgradeDescription: skill.upgradeDescription ?? '',
    resourceField: skill.resourceField ?? null,
    resourceCost: skill.resourceCost ?? 0,
    targeting: readSkillTargeting(skill.targeting, skill.type),
  }
}

/**
 * Corpo do POST/PUT da habilidade. `resources` = os Recursos da ficha do sistema que ela pode
 * gastar (fora do RPG Maker); sem a lista (campos do sistema ainda não carregados), o Recurso não vai.
 */
export function toSkillPayload(skill: SkillDraft, resources?: readonly SkillResourceOption[]) {
  return {
    type: skill.type,
    name: skill.name,
    description: skill.description,
    sparkCost: skill.sparkCost,
    emberCost: skill.emberCost,
    upgradeDescription: skill.upgradeDescription,
    targeting: targetingPayload(skill.targeting, skill.type),
    ...(resources && skillResourcePayload(skill, resources)),
  }
}

/** O que salvar das habilidades: novas (sem id), existentes (com id) e removidas. */
export function planSkillChanges(drafts: SkillDraft[], removedIds: number[]) {
  return {
    create: drafts.filter((s) => !s.id),
    update: drafts.filter((s): s is SkillDraft & { id: number } => !!s.id),
    remove: removedIds,
  }
}
