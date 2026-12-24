import { describe, expect, it } from 'vitest'
import {
  CLASS_LIMITS,
  classPayload,
  classSelectOptions,
  classSubtitle,
  classToForm,
  classesOfSystem,
  emptyClassForm,
  groupClasses,
  searchClasses,
  validateClassForm,
  type ClassForm,
} from '@/domain/classes'
import type { RPGClass, RPGClassWithSkills, SkillDraft } from '@/types/character.types'

const RPGMAKER = { id: 1, name: 'RPG Maker', key: 'RPGMAKER' }
const MEDIEVAL = { id: 7, name: 'Medieval', key: null }

function cls(over: Partial<RPGClass> = {}): RPGClass {
  return {
    id: 1,
    name: 'Ashen',
    description: 'Força bruta',
    archetype: 'ASHEN',
    sparkAttribute: 'constitution',
    sparkFormula: '(CON + POD) ÷ 2',
    usesSpark: true,
    isPublic: true,
    official: true,
    isMine: false,
    ownerName: null,
    system: RPGMAKER,
    skillCount: 2,
    characterCount: null,
    ...over,
  }
}

const ASHEN = cls()
const CACADOR = cls({ id: 10, name: 'Caçador', archetype: null, sparkAttribute: 'dexterity', sparkFormula: '(DES + POD) ÷ 2', official: false, isMine: true, isPublic: false, ownerName: 'Eu', skillCount: 1 })
const CAVALEIRO = cls({
  id: 20,
  name: 'Cavaleiro',
  description: 'Escudo e espada',
  archetype: null,
  sparkAttribute: null,
  sparkFormula: null,
  usesSpark: false,
  official: false,
  ownerName: 'Ana',
  system: MEDIEVAL,
  skillCount: 3,
})

function skill(over: Partial<SkillDraft> = {}): SkillDraft {
  return { tempId: 't1', type: 'ATIVA_ACAO', name: 'Golpe', description: 'Bate', sparkCost: 2, emberCost: 1, upgradeDescription: 'Bate mais', resourceField: null, resourceCost: 0, targeting: null, ...over }
}

describe('listas de classes', () => {
  it('cada sistema mostra só as classes dele', () => {
    expect(classesOfSystem([ASHEN, CACADOR, CAVALEIRO], 1)).toEqual([ASHEN, CACADOR])
    expect(classesOfSystem([ASHEN, CACADOR, CAVALEIRO], 7)).toEqual([CAVALEIRO])
    expect(classesOfSystem([ASHEN], 99)).toEqual([])
  })

  it('grupos na ordem oficiais, minhas, outras; sem os vazios', () => {
    expect(groupClasses([CAVALEIRO, CACADOR, ASHEN]).map((g) => [g.key, g.items.map((c) => c.name)])).toEqual([
      ['official', ['Ashen']],
      ['mine', ['Caçador']],
      ['others', ['Cavaleiro']],
    ])
    expect(groupClasses([CACADOR]).map((g) => g.key)).toEqual(['mine'])
  })

  it('busca por nome, descrição ou sistema, sem diferenciar acentos e maiúsculas', () => {
    const all = [ASHEN, CACADOR, CAVALEIRO]
    expect(searchClasses(all, 'cacador')).toEqual([CACADOR])
    expect(searchClasses(all, 'ESPADA')).toEqual([CAVALEIRO])
    expect(searchClasses(all, 'medieval')).toEqual([CAVALEIRO])
    expect(searchClasses(all, '   ')).toEqual(all)
  })

  it('subtítulo: sistema, fórmula da Centelha (só no RPG Maker) e habilidades', () => {
    expect(classSubtitle(ASHEN)).toBe('RPG Maker · Centelha (CON + POD) ÷ 2 · 2 habilidades')
    expect(classSubtitle(CACADOR)).toBe('RPG Maker · Centelha (DES + POD) ÷ 2 · 1 habilidade')
    expect(classSubtitle(CAVALEIRO)).toBe('Medieval · 3 habilidades')
  })
})

describe('campo Classe da ficha', () => {
  it('no RPG Maker a classe é obrigatória: sem "Sem classe"', () => {
    expect(classSelectOptions([ASHEN, CACADOR], { required: true })).toEqual([
      { value: 1, label: 'Ashen' },
      { value: 10, label: 'Caçador' },
    ])
  })

  it('nos outros sistemas "Sem classe" vem primeiro; a de outra pessoa mostra quem criou', () => {
    expect(classSelectOptions([CAVALEIRO], { required: false })).toEqual([
      { value: 0, label: 'Sem classe' },
      { value: 20, label: 'Cavaleiro (de Ana)' },
    ])
  })

  it('a classe que a ficha já tem continua na lista, mesmo que não venha mais', () => {
    expect(classSelectOptions([], { required: false, current: { id: 30, name: 'Antiga' } })).toEqual([
      { value: 0, label: 'Sem classe' },
      { value: 30, label: 'Antiga' },
    ])
    expect(classSelectOptions([ASHEN], { required: true, current: { id: 1, name: 'Ashen' } })).toHaveLength(1)
  })
})

describe('formulário da classe', () => {
  const valid = (over: Partial<ClassForm> = {}): ClassForm => ({ ...emptyClassForm(1), name: 'Caçador', sparkAttribute: 'dexterity', ...over })

  it('começa vazio no sistema dado', () => {
    expect(emptyClassForm(7)).toEqual({ systemId: 7, name: '', description: '', sparkAttribute: '', isPublic: false, skills: [] })
  })

  it('edição: traz os dados e as habilidades da classe', () => {
    const detail: RPGClassWithSkills = {
      ...CACADOR,
      canEdit: true,
      skills: [{ id: 5, name: 'Rastro', type: 'PASSIVA', description: 'Segue', sparkCost: 0, upgradeDescription: null, emberCost: 0, resourceField: null, resourceCost: 0, targeting: null }],
      resources: [],
    }
    expect(classToForm(detail)).toEqual({
      systemId: 1,
      name: 'Caçador',
      description: 'Força bruta',
      sparkAttribute: 'dexterity',
      isPublic: false,
      skills: [{ tempId: 's5', id: 5, type: 'PASSIVA', name: 'Rastro', description: 'Segue', sparkCost: 0, emberCost: 0, upgradeDescription: '', resourceField: null, resourceCost: 0, targeting: null }],
    })
  })

  it('nome obrigatório e com limite', () => {
    expect(validateClassForm(valid({ name: '   ' }), true).name).toBe('Dê um nome à classe.')
    expect(validateClassForm(valid({ name: 'x'.repeat(CLASS_LIMITS.name + 1) }), true).name).toContain('Máximo')
    expect(validateClassForm(valid(), true)).toEqual({})
  })

  it('o atributo da Centelha só é pedido no RPG Maker', () => {
    expect(validateClassForm(valid({ sparkAttribute: '' }), true).sparkAttribute).toBe('Escolha o atributo da Centelha.')
    expect(validateClassForm(valid({ sparkAttribute: '' }), false)).toEqual({})
  })

  it('habilidades: no máximo 20 e sem nomes repetidos', () => {
    const many = Array.from({ length: CLASS_LIMITS.skills + 1 }, (_, i) => skill({ tempId: `t${i}`, name: `H${i}` }))
    expect(validateClassForm(valid({ skills: many }), true).skills).toContain(`${CLASS_LIMITS.skills}`)
    expect(validateClassForm(valid({ skills: [skill(), skill({ tempId: 't2', name: ' golpe ' })] }), true).skills).toBe('Duas habilidades com o mesmo nome.')
  })

  it('payload do RPG Maker: atributo da Centelha e custos (a passiva não tem custo)', () => {
    const form = valid({ name: '  Caçador ', description: ' d ', skills: [skill(), skill({ tempId: 't2', name: 'Faro', type: 'PASSIVA', sparkCost: 3 })] })
    expect(classPayload(form, true, true)).toEqual({
      systemId: 1,
      name: 'Caçador',
      description: 'd',
      sparkAttribute: 'dexterity',
      isPublic: false,
      skills: [
        { name: 'Golpe', type: 'ATIVA_ACAO', description: 'Bate', sparkCost: 2, upgradeDescription: 'Bate mais', emberCost: 1, resourceField: null, resourceCost: 0, targeting: null },
        { name: 'Faro', type: 'PASSIVA', description: 'Bate', sparkCost: 0, upgradeDescription: null, emberCost: 0, resourceField: null, resourceCost: 0, targeting: null },
      ],
    })
  })

  it('payload de outro sistema: sem Centelha, sem custos e sem aprimoramento', () => {
    const payload = classPayload({ ...valid({ systemId: 7, skills: [skill()] }) }, false, true)
    expect(payload).not.toHaveProperty('sparkAttribute')
    expect(payload.skills).toEqual([{ name: 'Golpe', type: 'ATIVA_ACAO', description: 'Bate', sparkCost: 0, upgradeDescription: null, emberCost: 0, resourceField: null, resourceCost: 0, targeting: null }])
  })

  it('alvos da habilidade: vão no payload (sem Centelha no efeito fora do RPG Maker); a passiva não leva', () => {
    const effect = { name: 'Preso', kind: 'DEBUFF' as const, icon: null, maxHp: 0, maxSpark: 3, test: null, perTurn: 0, turns: 1, skipTurn: true }
    const targeting = { roll: 'DANO' as const, effect, upgradeEffect: { ...effect, turns: 2 }, damageType: 'FISICO' as const }
    // Fora do RPG Maker não há Brasa: o efeito aprimorado não vai
    const other = classPayload(valid({ systemId: 7, skills: [skill({ targeting })] }), false, true)
    expect(other.skills[0]!.targeting).toEqual({ roll: 'DANO', effect: { ...effect, maxSpark: 0 }, upgradeEffect: null, damageType: 'FISICO' })
    const rpgMaker = classPayload(valid({ skills: [skill({ targeting }), skill({ tempId: 't2', name: 'Faro', type: 'PASSIVA', targeting })] }), true, true)
    expect(rpgMaker.skills.map((s) => s.targeting)).toEqual([targeting, null])
  })

  it('payload de outro sistema: a habilidade gasta um Recurso da ficha (só um que exista; a passiva não gasta)', () => {
    const mana = [{ id: 'mana', label: 'Mana' }]
    const skills = [
      skill({ resourceField: 'mana', resourceCost: 3 }),
      skill({ tempId: 't2', name: 'Aura', type: 'PASSIVA', resourceField: 'mana', resourceCost: 3 }),
      skill({ tempId: 't3', name: 'Velha', resourceField: 'energia', resourceCost: 1 }),
    ]
    const payload = classPayload(valid({ systemId: 7, skills }), false, true, mana)
    expect(payload.skills.map((s) => [s.name, s.resourceField, s.resourceCost])).toEqual([
      ['Golpe', 'mana', 3],
      ['Aura', null, 0],
      ['Velha', null, 0],
    ])
    // No RPG Maker, a habilidade usa Centelha
    expect(classPayload(valid({ skills }), true, true, mana).skills[0]).toMatchObject({ sparkCost: 2, resourceField: null, resourceCost: 0 })
  })

  it('na edição o sistema não vai (não muda depois de criada)', () => {
    expect(classPayload(valid(), true, false)).not.toHaveProperty('systemId')
  })

  it('custos ficam entre 0 e 99; sem aprimoramento, a Brasa é 0', () => {
    const [s] = classPayload(valid({ skills: [skill({ sparkCost: 500, emberCost: 4, upgradeDescription: '  ' })] }), true, true).skills
    expect(s).toMatchObject({ sparkCost: CLASS_LIMITS.cost, upgradeDescription: null, emberCost: 0 })
  })
})
