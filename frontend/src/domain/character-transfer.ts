/**
 * Exportar / importar personagem em .json (regras puras, sem Vue nem API).
 *
 * O arquivo é PORTÁVEL: não leva ids do banco. Classe e perícias vão pelo NOME
 * (e a classe também pelo arquétipo), então o mesmo arquivo funciona em outra
 * conta ou em outro servidor. A foto não vai no arquivo.
 *
 * A importação NÃO salva nada sozinha: ela preenche o formulário de "novo
 * personagem" para o jogador conferir e salvar (as regras de validação do
 * formulário e do backend continuam valendo).
 */
import type { Character, Proficiency, RPGClass, SkillDraft } from '@/types/character.types'
import { emptyForm, type CharacterForm } from './character-form'
import { statusFrom } from './editable-status'
import { ARCHETYPES, ATTRIBUTES, DEFAULT_SKILL_TYPE, isSkillType, type Archetype, type SkillType } from './labels'
import { readSkillTargeting, type SkillTargeting } from './skill-targeting'

export const CHARACTER_FILE_FORMAT = 'rpgmaker.character'
/**
 * v2: atributo Tamanho (TAM). Arquivos v1 continuam abrindo (TAM fica 10).
 * v3: Tipo (Personagem ou NPC) e ficha de NPC. Arquivos v1 e v2 abrem como Personagem.
 * v4: tipo de cada habilidade (Ativa: ação, movimento, reação, ação bônus; Passiva). Arquivos antigos: Ativa (ação).
 * v5: Vida, Centelha, Brasa, Alma e Movimento são importados como estão no arquivo (desde 2026-12-12 eles
 *     são editados à mão depois da criação). Nos arquivos v1–v4 eram só informação: o servidor recalcula.
 *     A Iniciativa saiu da ficha (2026-12-12; é um teste de DES na mesa): deixou de ser exportada e,
 *     nos arquivos que a trazem, é ignorada (o formato continua o mesmo, por isso a versão não muda).
 * v6: sem Tipo e sem ficha de NPC (2026-12-12: NPCs são fichas próprias do Mestre, no menu NPCs, e não
 *     viram personagem). Nos arquivos v3–v5, o tipo e a ficha de NPC são ignorados: abre como personagem.
 * v7: alvos e efeito de cada habilidade (`targeting`: o que o dado faz nos alvos e o efeito posto neles).
 *     Nos arquivos v1–v6, as habilidades abrem sem alvos (como eram).
 * v8: o efeito do uso aprimorado (`targeting.upgradeEffect`). Nos arquivos v7, o aprimorado põe o
 *     mesmo efeito (como era).
 * v9: o tipo do dano da habilidade com alvos (`targeting.damageType`: Física ou Sobrenatural, a
 *     Defesa que desconta). Nos arquivos v7–v8, o dano é sobrenatural (o padrão das habilidades).
 */
export const CHARACTER_FILE_VERSION = 9

/** Primeira versão em que os status do arquivo valem na importação. */
const STATUS_KEPT_FROM = 5
/** Cabe a maior história aceita pelo servidor (1 milhão de caracteres) e o resto da ficha. */
export const MAX_CHARACTER_FILE_BYTES = 4 * 1024 * 1024

const MAX_SKILLS = 50

export interface PortableSkill {
  type: SkillType
  name: string
  description: string
  sparkCost: number
  emberCost: number
  upgradeDescription: string
  /** v7: alvos e efeito na mesa (`null` = sem alvos). */
  targeting: SkillTargeting | null
}

export interface PortableCharacter {
  name: string
  race: string
  archetype: Archetype | null
  className: string
  level: number
  age: number
  personality: string
  occupation: string
  height: number
  weight: number
  coins: number
  history: string
  attributes: Record<(typeof ATTRIBUTES)[number]['key'], number>
  /**
   * A partir da v5, Vida, Centelha, Brasa, Alma e Movimento são importados como estão.
   * A Iniciativa saiu da ficha (é um teste de DES na mesa): arquivos que a trazem são lidos sem ela.
   */
  status: { vitality: number; spark: number; embers: number; soul: number; movement: number }
  proficiencies: { name: string; value: number }[]
  skills: PortableSkill[]
}

export interface CharacterFile {
  format: typeof CHARACTER_FILE_FORMAT
  version: number
  exportedAt: string
  character: PortableCharacter
}

// ── Exportar ─────────────────────────────────────────────────

export function toCharacterFile(character: Character, now: Date = new Date()): CharacterFile {
  const base = emptyForm()
  const attributes = Object.fromEntries(
    ATTRIBUTES.map(({ key }) => [key, character.attributes?.[key] ?? base[key]]),
  ) as PortableCharacter['attributes']

  return {
    format: CHARACTER_FILE_FORMAT,
    version: CHARACTER_FILE_VERSION,
    exportedAt: now.toISOString(),
    character: {
      name: character.name,
      race: character.race,
      archetype: character.archetype ?? null,
      className: character.class_name ?? '',
      level: character.level ?? 0,
      age: character.age ?? 0,
      personality: character.personality ?? '',
      occupation: character.occupation ?? '',
      height: character.height ?? 0,
      weight: character.weight ?? 0,
      coins: character.coins ?? 0,
      history: character.history ?? '',
      attributes,
      status: {
        vitality: character.status?.vitality ?? 0,
        spark: character.status?.spark ?? 0,
        embers: character.status?.embers ?? 0,
        soul: character.status?.soul ?? 0,
        movement: character.status?.movement ?? 0,
      },
      // Só as perícias com pontos (as demais voltam como 0 na importação)
      proficiencies: character.proficiencies
        .filter((p) => p.value > 0)
        .map((p) => ({ name: p.proficiency.name, value: p.value })),
      skills: (character.skills ?? []).map((s) => ({
        type: s.type ?? DEFAULT_SKILL_TYPE,
        name: s.name,
        description: s.description,
        sparkCost: s.sparkCost ?? 0,
        emberCost: s.emberCost ?? 0,
        upgradeDescription: s.upgradeDescription ?? '',
        targeting: readSkillTargeting(s.targeting, s.type),
      })),
    },
  }
}

/** "Íris Vex" → "iris-vex.rpgmaker.json" (sem acentos nem caracteres estranhos no nome do arquivo). */
export function characterFileName(name: string): string {
  const slug = name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return `${slug || 'personagem'}.rpgmaker.json`
}

// ── Importar: ler e validar o arquivo ───────────────────────

export type ParseResult = { ok: true; file: CharacterFile } | { ok: false; error: string }

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const text = (v: unknown): string => (typeof v === 'string' ? v : '')
/** Número inteiro >= 0 (ou o padrão, se vier algo inválido). */
const count = (v: unknown, fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.trunc(v)) : fallback
/** Número decimal >= 0 (altura, peso). */
const measure = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, v) : 0)

/**
 * Lê o texto do arquivo e devolve um personagem normalizado.
 * Campos ausentes ou com tipo errado viram o valor padrão; só falha quando o
 * arquivo não é um personagem do RPG Maker (ou não tem nome).
 */
export function parseCharacterFile(raw: string): ParseResult {
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return { ok: false, error: 'O arquivo não é um JSON válido.' }
  }

  if (!isObject(data) || data.format !== CHARACTER_FILE_FORMAT || !isObject(data.character)) {
    return { ok: false, error: 'Este arquivo não é um personagem exportado pelo RPG Maker.' }
  }
  if (typeof data.version !== 'number' || data.version > CHARACTER_FILE_VERSION) {
    return { ok: false, error: 'Este arquivo foi criado por uma versão mais nova do RPG Maker.' }
  }

  const c = data.character
  const name = text(c.name).trim()
  if (!name) return { ok: false, error: 'O personagem do arquivo não tem nome.' }

  const base = emptyForm()
  const attrs = isObject(c.attributes) ? c.attributes : {}
  const status = isObject(c.status) ? c.status : {}
  const archetype = typeof c.archetype === 'string' && c.archetype in ARCHETYPES ? (c.archetype as Archetype) : null

  return {
    ok: true,
    file: {
      format: CHARACTER_FILE_FORMAT,
      version: data.version,
      exportedAt: text(data.exportedAt),
      character: {
        name,
        race: text(c.race).trim(),
        archetype,
        className: text(c.className).trim(),
        level: count(c.level, 0),
        age: count(c.age, 0),
        personality: text(c.personality),
        occupation: text(c.occupation),
        height: measure(c.height),
        weight: measure(c.weight),
        coins: count(c.coins, 0),
        history: text(c.history),
        attributes: Object.fromEntries(
          ATTRIBUTES.map(({ key }) => [key, count(attrs[key], base[key])]),
        ) as PortableCharacter['attributes'],
        status: {
          vitality: count(status.vitality, 0),
          spark: count(status.spark, 0),
          embers: count(status.embers, 0),
          soul: count(status.soul, 0),
          movement: count(status.movement, 0),
        },
        proficiencies: (Array.isArray(c.proficiencies) ? c.proficiencies : [])
          .filter(isObject)
          .map((p) => ({ name: text(p.name).trim(), value: count(p.value, 0) }))
          .filter((p) => p.name),
        skills: (Array.isArray(c.skills) ? c.skills : [])
          .filter(isObject)
          .map((s) => {
            const type = isSkillType(s.type) ? s.type : DEFAULT_SKILL_TYPE
            return {
              type,
              name: text(s.name).trim(),
              description: text(s.description),
              sparkCost: count(s.sparkCost, 0),
              emberCost: count(s.emberCost, 0),
              upgradeDescription: text(s.upgradeDescription),
              // Arquivos v1–v6 não trazem: a habilidade abre sem alvos (e os v7, sem o efeito aprimorado)
              targeting: readSkillTargeting(s.targeting, type),
            }
          })
          .filter((s) => s.name)
          .slice(0, MAX_SKILLS),
      },
    },
  }
}

// ── Importar: transformar no formulário ──────────────────────

export interface ImportedCharacter {
  form: CharacterForm
  proficiencyValues: Record<number, number>
  skills: SkillDraft[]
  /** Avisos para o jogador (ex.: perícia que não existe neste servidor). */
  warnings: string[]
}

const normalizeName = (s: string) => s.normalize('NFC').trim().toLocaleLowerCase('pt-BR')

/**
 * Converte o arquivo nos dados do formulário, achando a classe (pelo arquétipo,
 * depois pelo nome) e as perícias (pelo nome) no catálogo deste servidor.
 */
export function fromCharacterFile(
  file: CharacterFile,
  classes: RPGClass[],
  proficiencies: Proficiency[],
): ImportedCharacter {
  const c = file.character
  const warnings: string[] = []

  const rpgClass =
    (c.archetype && classes.find((k) => k.archetype === c.archetype)) ||
    classes.find((k) => normalizeName(k.name) === normalizeName(c.className))
  // Ficha sem classe (de um sistema sem Arquétipo): nada a avisar
  if (!rpgClass && (c.className || c.archetype)) {
    warnings.push(`A classe "${c.className || c.archetype || '?'}" não foi encontrada: escolha uma em "Dados gerais".`)
  }

  const byName = new Map(proficiencies.map((p) => [normalizeName(p.name), p.id]))
  const proficiencyValues: Record<number, number> = {}
  const unknown: string[] = []
  for (const p of c.proficiencies) {
    const id = byName.get(normalizeName(p.name))
    if (id === undefined) unknown.push(p.name)
    else proficiencyValues[id] = p.value
  }
  if (unknown.length) warnings.push(`Perícias que não existem aqui e foram ignoradas: ${unknown.join(', ')}.`)

  const form: CharacterForm = {
    ...emptyForm(),
    name: c.name,
    race: c.race,
    classId: rpgClass?.id ?? 0,
    level: c.level,
    age: c.age,
    personality: c.personality,
    occupation: c.occupation,
    height: c.height,
    weight: c.weight,
    coins: c.coins,
    ...c.attributes,
    // Arquivos antigos: o servidor calcula pelos atributos (como na época)
    status: file.version >= STATUS_KEPT_FROM ? statusFrom(c.status) : null,
    history: c.history,
  }

  // O arquivo não leva o Recurso das habilidades (nem a ficha do sistema): elas vêm sem custo de Recurso
  const skills: SkillDraft[] = c.skills.map((s) => ({ ...s, resourceField: null, resourceCost: 0, tempId: crypto.randomUUID() }))

  return { form, proficiencyValues, skills, warnings }
}
