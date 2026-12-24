import { describe, expect, test } from 'vitest'
import {
  CHARACTER_FILE_FORMAT,
  CHARACTER_FILE_VERSION,
  characterFileName,
  fromCharacterFile,
  parseCharacterFile,
  toCharacterFile,
} from '@/domain/character-transfer'
import type { Character, Proficiency, RPGClass } from '@/types/character.types'

const official = (id: number, name: string, archetype: 'ASHEN' | 'SHARD', sparkAttribute: 'constitution' | 'dexterity'): RPGClass => ({
  id,
  name,
  archetype,
  description: '',
  sparkAttribute,
  sparkFormula: '',
  usesSpark: true,
  isPublic: false,
  official: true,
  isMine: false,
  ownerName: null,
  system: { id: 1, name: 'RPG Maker', key: 'RPGMAKER' },
  skillCount: 0,
  characterCount: null,
})
const CLASSES: RPGClass[] = [official(1, 'Ashen', 'ASHEN', 'constitution'), official(2, 'Shard', 'SHARD', 'dexterity')]
const PROFICIENCIES: Proficiency[] = [
  { id: 10, name: 'Furtividade', category: 'COMBATE' },
  { id: 11, name: 'Percepção (Visual)', category: 'INVESTIGACAO' },
]

const IRIS: Character = {
  id: 7,
  name: 'Íris Vex',
  race: 'Meio-sombra',
  level: 2,
  classId: 2,
  class_name: 'Shard',
  archetype: 'SHARD',
  photoUrl: 'http://x/photo.png',
  createdAt: '2026-01-01',
  history: '# Origem\nTelhados.',
  age: 22,
  personality: 'Rápida',
  occupation: null,
  coins: 45,
  height: 1.63,
  weight: 54,
  attributes: { strength: 9, dexterity: 17, constitution: 11, intelligence: 12, education: 11, presence: 10, size: 12, power: 12 },
  status: { vitality: 20, spark: 14, embers: 1, soul: 0, movement: 2 },
  proficiencies: [
    { id: 1, value: 15, proficiencyId: 10, proficiency: PROFICIENCIES[0]! },
    { id: 2, value: 0, proficiencyId: 11, proficiency: PROFICIENCIES[1]! },
  ],
  skills: [
    { id: 99, name: 'Passo Sombrio', type: 'ATIVA_ACAO', description: 'Some.', sparkCost: 2, upgradeDescription: null, emberCost: 1, resourceField: null, resourceCost: 0, targeting: null },
  ],
  sparkFormula: '(DES + POD) / 2',
}

describe('toCharacterFile (exportar)', () => {
  const file = toCharacterFile(IRIS, new Date('2026-12-04T12:00:00Z'))

  test('marca formato, versão e data', () => {
    expect(file.format).toBe(CHARACTER_FILE_FORMAT)
    expect(file.version).toBe(CHARACTER_FILE_VERSION)
    expect(file.exportedAt).toBe('2026-12-04T12:00:00.000Z')
  })

  test('não leva ids do banco nem a foto', () => {
    const json = JSON.stringify(file)
    expect(json).not.toContain('"id"')
    expect(json).not.toContain('classId')
    expect(json).not.toContain('photo')
  })

  test('leva classe e perícias pelo nome (só as perícias com pontos)', () => {
    expect(file.character.archetype).toBe('SHARD')
    expect(file.character.className).toBe('Shard')
    expect(file.character.proficiencies).toEqual([{ name: 'Furtividade', value: 15 }])
    expect(file.character.skills[0]).toEqual({
      type: 'ATIVA_ACAO',
      name: 'Passo Sombrio',
      description: 'Some.',
      sparkCost: 2,
      emberCost: 1,
      upgradeDescription: '',
      targeting: null,
    })
  })
})

describe('characterFileName', () => {
  test('tira acentos e espaços', () => {
    expect(characterFileName('Íris Vex')).toBe('iris-vex.rpgmaker.json')
    expect(characterFileName('Ômega & Lis!')).toBe('omega-lis.rpgmaker.json')
  })

  test('usa um nome padrão quando não sobra nada', () => {
    expect(characterFileName('???')).toBe('personagem.rpgmaker.json')
  })
})

describe('parseCharacterFile (importar)', () => {
  test('ida e volta: o que foi exportado é lido igual', () => {
    const file = toCharacterFile(IRIS)
    const result = parseCharacterFile(JSON.stringify(file))
    expect(result).toEqual({ ok: true, file })
  })

  test('v9: os alvos, o tipo do dano e os efeitos (o normal e o aprimorado) vão e voltam; o formulário recebe os alvos', () => {
    const stun = { name: 'Atordoado', kind: 'DEBUFF' as const, icon: 'stun' as const, maxHp: 0, maxSpark: 0, test: null, perTurn: 0, turns: 1, skipTurn: true }
    const targeting = { roll: 'DANO' as const, effect: stun, upgradeEffect: { ...stun, turns: 2 }, damageType: 'FISICO' as const }
    const withTargets: Character = { ...IRIS, skills: [{ ...IRIS.skills[0]!, targeting }] }
    const file = toCharacterFile(withTargets)
    expect(file.version).toBe(9)
    expect(file.character.skills[0]!.targeting).toEqual(targeting)
    const result = parseCharacterFile(JSON.stringify(file))
    expect(result).toEqual({ ok: true, file })
    expect(fromCharacterFile(file, CLASSES, PROFICIENCIES).skills[0]!.targeting).toEqual(targeting)
    // Arquivo v7 (sem o efeito aprimorado nem o tipo do dano): o aprimorado põe o mesmo efeito; o dano é sobrenatural
    const v7 = { ...file, version: 7, character: { ...file.character, skills: [{ ...file.character.skills[0]!, targeting: { roll: 'DANO', effect: stun } }] } }
    const parsedV7 = parseCharacterFile(JSON.stringify(v7))
    expect(parsedV7.ok && parsedV7.file.character.skills[0]!.targeting).toEqual({ roll: 'DANO', effect: stun, upgradeEffect: null, damageType: 'SOBRENATURAL' })
    // Arquivo v6 (sem alvos): a habilidade abre sem alvos
    const old = { ...file, version: 6, character: { ...file.character, skills: [{ ...file.character.skills[0]!, targeting: undefined }] } }
    const parsed = parseCharacterFile(JSON.stringify(old))
    expect(parsed.ok && parsed.file.character.skills[0]!.targeting).toBeNull()
  })

  test('v6: sem tipo nem ficha de NPC; arquivos v3–v5 de NPC abrem como personagem (a ficha de NPC é ignorada)', () => {
    const file = toCharacterFile(IRIS)
    expect(file.character).not.toHaveProperty('kind')
    expect(file.character).not.toHaveProperty('npc')

    const oldNpc = { ...file, version: 5, character: { ...file.character, kind: 'NPC', npc: { secrets: ['Trai o grupo'] } } }
    const back = parseCharacterFile(JSON.stringify(oldNpc))
    expect(back.ok && back.file.character).not.toHaveProperty('npc')
    expect(back.ok && back.file.character.name).toBe('Íris Vex')
    const form = back.ok && fromCharacterFile(back.file, CLASSES, PROFICIENCIES).form
    expect(form).not.toHaveProperty('kind')
    expect(form).not.toHaveProperty('npc')
  })

  test('recusa JSON inválido, outro formato, versão mais nova e personagem sem nome', () => {
    expect(parseCharacterFile('{oops')).toEqual({ ok: false, error: 'O arquivo não é um JSON válido.' })
    expect(parseCharacterFile('{"format":"outra-coisa","version":1,"character":{}}').ok).toBe(false)
    expect(parseCharacterFile('[]').ok).toBe(false)

    const newer = { format: CHARACTER_FILE_FORMAT, version: CHARACTER_FILE_VERSION + 1, character: { name: 'X' } }
    expect(parseCharacterFile(JSON.stringify(newer))).toMatchObject({ ok: false, error: expect.stringContaining('mais nova') })

    const nameless = { format: CHARACTER_FILE_FORMAT, version: 1, character: { name: '  ' } }
    expect(parseCharacterFile(JSON.stringify(nameless))).toMatchObject({ ok: false, error: expect.stringContaining('nome') })
  })

  test('campos ausentes ou com tipo errado viram o padrão (arquivo editado à mão)', () => {
    const raw = {
      format: CHARACTER_FILE_FORMAT,
      version: 1,
      character: {
        name: 'Kael',
        archetype: 'DRAGAO',
        level: '5',
        coins: -10,
        attributes: { strength: 14.7, power: 'muito' },
        status: null,
        proficiencies: [{ name: 'Furtividade', value: 3 }, { value: 9 }, 'lixo'],
        skills: [{ name: 'Golpe' }, { description: 'sem nome' }, { name: 'Salto', type: 'ATIVA_MOVIMENTO' }, { name: 'Voo', type: 'LIVRE' }],
      },
    }
    const result = parseCharacterFile(JSON.stringify(raw))
    expect(result.ok).toBe(true)
    if (!result.ok) return
    const c = result.file.character
    expect(c.archetype).toBeNull()
    expect(c.level).toBe(0)
    expect(c.coins).toBe(0)
    expect(c.attributes.strength).toBe(14)
    expect(c.attributes.power).toBe(10)
    expect(c.attributes.size).toBe(10) // arquivo v1, sem TAM
    expect(c.status.embers).toBe(0) // a Brasa é calculada pelo servidor (POD ÷ 2)
    expect(c.proficiencies).toEqual([{ name: 'Furtividade', value: 3 }])
    // Sem tipo (arquivo v1–v3) ou com tipo desconhecido: Ativa (ação)
    expect(c.skills).toEqual([
      { type: 'ATIVA_ACAO', name: 'Golpe', description: '', sparkCost: 0, emberCost: 0, upgradeDescription: '', targeting: null },
      { type: 'ATIVA_MOVIMENTO', name: 'Salto', description: '', sparkCost: 0, emberCost: 0, upgradeDescription: '', targeting: null },
      { type: 'ATIVA_ACAO', name: 'Voo', description: '', sparkCost: 0, emberCost: 0, upgradeDescription: '', targeting: null },
    ])
  })
})

describe('fromCharacterFile (preencher o formulário)', () => {
  test('acha a classe pelo arquétipo e as perícias pelo nome (sem diferenciar maiúsculas)', () => {
    const file = toCharacterFile(IRIS)
    file.character.proficiencies = [{ name: 'furtividade', value: 15 }, { name: 'PERCEPÇÃO (VISUAL)', value: 8 }]

    const data = fromCharacterFile(file, CLASSES, PROFICIENCIES)

    expect(data.form.classId).toBe(2)
    expect(data.form.name).toBe('Íris Vex')
    expect(data.form.dexterity).toBe(17)
    expect(data.form.size).toBe(12)
    expect(data.form.occupation).toBe('')
    expect(data.proficiencyValues).toEqual({ 10: 15, 11: 8 })
    expect(data.skills).toHaveLength(1)
    expect(data.skills[0]!.id).toBeUndefined() // habilidade nova, não edita a do personagem original
    expect(data.skills[0]!.type).toBe('ATIVA_ACAO')
    expect(data.warnings).toEqual([])
  })

  test('usa o nome da classe quando não há arquétipo', () => {
    const file = toCharacterFile(IRIS)
    file.character.archetype = null
    file.character.className = 'ashen'
    expect(fromCharacterFile(file, CLASSES, PROFICIENCIES).form.classId).toBe(1)
  })

  test('avisa sobre classe e perícias que não existem neste servidor', () => {
    const file = toCharacterFile(IRIS)
    file.character.archetype = null
    file.character.className = 'Necromante'
    file.character.proficiencies = [{ name: 'Alquimia', value: 4 }]

    const data = fromCharacterFile(file, CLASSES, PROFICIENCIES)

    expect(data.form.classId).toBe(0)
    expect(data.proficiencyValues).toEqual({})
    expect(data.warnings).toHaveLength(2)
    expect(data.warnings[0]).toContain('Necromante')
    expect(data.warnings[1]).toContain('Alquimia')
  })
})

describe('status na importação', () => {
  test('arquivo v5 em diante: Vida, Centelha, Brasa, Alma e Movimento vêm como estão', () => {
    const file = toCharacterFile(IRIS)
    expect(file.version).toBeGreaterThanOrEqual(5)
    const data = fromCharacterFile(file, CLASSES, PROFICIENCIES)
    expect(data.form.status).toEqual({ vitality: 20, spark: 14, embers: 1, soul: 0, movement: 2 })
  })

  test('a Iniciativa saiu da ficha: não é exportada e, em arquivos antigos, é ignorada', () => {
    const file = toCharacterFile(IRIS)
    expect(file.character.status).not.toHaveProperty('initiative')
    const old = { ...file, character: { ...file.character, status: { ...file.character.status, initiative: 7 } } }
    const read = parseCharacterFile(JSON.stringify(old))
    expect(read.ok && read.file.character.status).toEqual({ vitality: 20, spark: 14, embers: 1, soul: 0, movement: 2 })
    expect(fromCharacterFile(old, CLASSES, PROFICIENCIES).form).not.toHaveProperty('initiative')
  })

  test('arquivo antigo (v4 ou menos): o servidor calcula pelos atributos', () => {
    const file = { ...toCharacterFile(IRIS), version: 4 }
    expect(fromCharacterFile(file, CLASSES, PROFICIENCIES).form.status).toBeNull()
  })
})
