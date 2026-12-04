/**
 * Regras do formulário de personagem (criar/editar), sem Vue: fáceis de testar.
 * A tela só liga estes dados aos componentes; o que é enviado ao backend sai daqui.
 */
import type { Character, CharacterSkill, SkillDraft } from '@/types/character.types'
import { ATTRIBUTES } from './labels'

/** Limites do backend (CharacterInputDto), repetidos aqui para avisar antes de salvar. */
export const LIMITS = { name: 50, race: 30, personality: 50, occupation: 50, skillName: 100 } as const

/** Perícia: máximo recomendado pelo sistema (não é trava). */
export const RECOMMENDED_PROFICIENCY_MAX = 18

export interface CharacterForm {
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
  power: number
  // Status (a Centelha não fica aqui: é calculada pelo servidor)
  vitality: number
  embers: number
  soul: number
  initiative: number
  movement: number
  history: string
}

/** Valores iniciais de um personagem novo (iguais aos padrões do backend). */
export function emptyForm(): CharacterForm {
  return {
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
    power: 10,
    vitality: 20,
    embers: 1,
    soul: 0,
    initiative: 0,
    movement: 1,
    history: '',
  }
}

/** Preenche o formulário a partir de um personagem salvo (campos ausentes ficam no padrão). */
export function formFromCharacter(character: Character): CharacterForm {
  const base = emptyForm()
  return {
    ...base,
    name: character.name,
    race: character.race,
    classId: character.classId,
    level: character.level,
    age: character.age ?? 0,
    personality: character.personality ?? '',
    occupation: character.occupation ?? '',
    height: character.height ?? 0,
    weight: character.weight ?? 0,
    coins: character.coins ?? 0,
    // Só as 7 chaves de atributo (o objeto do backend também traz id/characterId)
    ...(character.attributes &&
      Object.fromEntries(ATTRIBUTES.map(({ key }) => [key, character.attributes![key]]))),
    ...(character.status && {
      vitality: character.status.vitality,
      embers: character.status.embers,
      soul: character.status.soul,
      initiative: character.status.initiative,
      movement: character.status.movement,
    }),
    history: character.history ?? '',
  }
}

/** Valor de cada perícia do personagem: { proficiencyId: valor }. */
export function proficiencyValuesFrom(character: Pick<Character, 'proficiencies'>): Record<number, number> {
  return Object.fromEntries(character.proficiencies.map((p) => [p.proficiencyId, p.value]))
}

export type FormErrors = Partial<Record<'name' | 'race' | 'classId' | 'personality' | 'occupation', string>>

/** Mesmas regras do backend, com mensagens por campo. */
export function validateForm(form: CharacterForm): FormErrors {
  const errors: FormErrors = {}
  if (!form.name.trim()) errors.name = 'Informe o nome.'
  else if (form.name.trim().length > LIMITS.name) errors.name = `Máximo de ${LIMITS.name} caracteres.`
  if (!form.race.trim()) errors.race = 'Informe a raça.'
  else if (form.race.trim().length > LIMITS.race) errors.race = `Máximo de ${LIMITS.race} caracteres.`
  if (!form.classId) errors.classId = 'Escolha uma classe.'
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
  return {
    ...form,
    personality: form.personality.trim() || undefined,
    occupation: form.occupation.trim() || undefined,
    history: form.history.trim() ? form.history : undefined,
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
    name: skill.name,
    description: skill.description,
    sparkCost: skill.sparkCost ?? 0,
    emberCost: skill.emberCost ?? 0,
    upgradeDescription: skill.upgradeDescription ?? '',
  }
}

export function toSkillPayload(skill: SkillDraft) {
  return {
    name: skill.name,
    description: skill.description,
    sparkCost: skill.sparkCost,
    emberCost: skill.emberCost,
    upgradeDescription: skill.upgradeDescription,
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
