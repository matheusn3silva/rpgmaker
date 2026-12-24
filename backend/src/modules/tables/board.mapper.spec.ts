import { DEFAULT_CREATURE_HP, defensesOf, toBoardDrawing, toBoardScene, toBoardToken, tokenForViewer, type TokenRow } from './board.mapper'

const base = {
  id: 1,
  x: 3,
  y: -2,
  hp: null,
  spark: null,
  embers: null,
  tableId: 9,
  ownerId: 7,
  characterId: null,
  name: null,
  maxHp: null,
  dexterity: 10,
  createdAt: new Date(),
  updatedAt: new Date(),
  character: null,
  creatureId: null,
  creature: null,
  npcId: null,
  npc: null,
  pulsesUsed: 0,
  emberPulsesUsed: 0,
  sceneId: 7,
  shield: 0,
  effects: [],
  size: 1,
  dead: false,
  clone: false,
  vision: null,
} satisfies TokenRow

const iris = {
  id: 4,
  name: 'Iris',
  level: 2,
  photoUrl: null,
  class: { name: 'Lumen', archetype: 'LUMEN' as const },
  status: { vitality: 20, spark: 6, embers: 3 },
  systemSheet: {},
  system: { baseParts: ['ARQUETIPO', 'ATRIBUTOS', 'PERICIAS', 'HABILIDADES'], lifeField: null, sheetFields: [] },
}

describe('toBoardToken', () => {
  it('personagem: máximos da ficha e Vida/Centelha cheias quando nunca mexidas', () => {
    const token = toBoardToken({ ...base, characterId: 4, character: iris })
    expect(token).toMatchObject({ name: 'Iris', hp: 20, maxHp: 20, spark: 6, maxSpark: 6 })
    expect(token.character).toEqual({ id: 4, name: 'Iris', level: 2, photoUrl: null, class: iris.class })
  })

  it('sistema sem Atributos nem Arquétipo: Vida do Recurso escolhido, sem Centelha e sem Brasa', () => {
    const sheetFields = [{ id: 'pv', label: 'PV', type: 'RECURSO' }]
    const other = { ...iris, class: null, systemSheet: { pv: { current: 4, max: 9 } }, system: { baseParts: ['PERICIAS'], lifeField: 'pv', sheetFields } }
    const token = toBoardToken({ ...base, characterId: 4, character: other })
    expect(token).toMatchObject({ hp: 9, maxHp: 9, spark: null, maxSpark: null, embers: null, maxEmbers: null })
    // Os valores da ficha do sistema não vão para a peça (todos na mesa recebem)
    expect(token.character).not.toHaveProperty('systemSheet')
    expect(token.character).not.toHaveProperty('system')
    // Classe do próprio sistema (sem arquétipo): a peça mostra, e continua sem Centelha
    const knight = toBoardToken({ ...base, characterId: 4, character: { ...other, class: { name: 'Cavaleiro', archetype: null } } })
    expect(knight.character?.class).toEqual({ name: 'Cavaleiro', archetype: null })
    expect(knight.maxSpark).toBeNull()
    // Sem o campo de Vida, a peça fica sem Vida
    expect(toBoardToken({ ...base, characterId: 4, character: { ...other, system: { ...other.system, lifeField: null } } }).maxHp).toBe(0)
  })

  it('personagem: usa os valores da mesa, sem passar do máximo', () => {
    const token = toBoardToken({ ...base, hp: 25, spark: 2, characterId: 4, character: iris })
    expect(token).toMatchObject({ hp: 20, spark: 2 })
  })

  it('criatura: nome e Vida da própria peça, sem Centelha', () => {
    const token = toBoardToken({ ...base, name: 'Lobo Cinzento', maxHp: 14, hp: 9 })
    expect(token).toMatchObject({ name: 'Lobo Cinzento', hp: 9, maxHp: 14, spark: null, maxSpark: null, character: null })
  })

  it('criatura do bestiário leva o id e a imagem (sem as anotações)', () => {
    const token = toBoardToken({ ...base, name: 'Lobo', maxHp: 14, creatureId: 5, creature: { id: 5, imageUrl: 'http://x/lobo.png', pulses: 0, emberPulses: 0, physicalDefense: 9, supernaturalDefense: null } })
    // A Defesa fica só no servidor (o desconto do dano): não vai para a peça
    expect(token.creature).toEqual({ id: 5, imageUrl: 'http://x/lobo.png' })
    expect(JSON.stringify(token)).not.toContain('physicalDefense')
    expect(token.pulses).toBeNull()
    expect(toBoardToken(base).creature).toBeNull()
  })

  it('NPC do Mestre leva o id e a imagem (a ficha fica com o Mestre)', () => {
    const sheet = { importance: 'SECUNDARIO', secrets: ['Segredo'] }
    const token = toBoardToken({ ...base, name: 'Capitão Rhys', maxHp: 18, npcId: 3, npc: { id: 3, imageUrl: 'http://x/rhys.png', sheet } })
    expect(token).toMatchObject({ name: 'Capitão Rhys', maxHp: 18, character: null, creature: null, spark: null, pulses: null, emberPulses: null })
    expect(token.npc).toEqual({ id: 3, imageUrl: 'http://x/rhys.png' })
    expect(JSON.stringify(token)).not.toContain('Segredo')
  })

  it('NPC Importante com Pulso: a peça conta os usos, como as criaturas', () => {
    const sheet = { importance: 'IMPORTANTE', pulses: 3, emberPulses: 1 }
    const token = toBoardToken({ ...base, npcId: 3, pulsesUsed: 2, emberPulsesUsed: 5, npc: { id: 3, imageUrl: null, sheet } })
    expect(token.pulses).toEqual({ used: 2, max: 3 })
    expect(token.emberPulses).toEqual({ used: 1, max: 1 })
    expect(toBoardToken(base).npc).toBeNull()
  })

  it('Pulsos da criatura: gastos e máximo (os gastos nunca passam do máximo)', () => {
    const boss = { id: 6, imageUrl: null, pulses: 3, emberPulses: 1, physicalDefense: null, supernaturalDefense: null }
    const token = toBoardToken({ ...base, name: 'Rei', creatureId: 6, creature: boss, pulsesUsed: 2, emberPulsesUsed: 5 })
    expect(token.pulses).toEqual({ used: 2, max: 3 })
    expect(token.emberPulses).toEqual({ used: 1, max: 1 })
  })

  it('tamanho (1 a 5 casas) e morte vão para a peça', () => {
    expect(toBoardToken(base)).toMatchObject({ size: 1, dead: false, vision: null })
    expect(toBoardToken({ ...base, size: 3, dead: true })).toMatchObject({ size: 3, dead: true })
    expect(toBoardToken({ ...base, size: 40 }).size).toBe(5)
  })

  it('criatura sem Vida informada usa o padrão', () => {
    expect(toBoardToken(base)).toMatchObject({ name: 'Criatura', maxHp: DEFAULT_CREATURE_HP, hp: DEFAULT_CREATURE_HP })
  })
})

describe('defensesOf (desconto do dano)', () => {
  it('criatura do bestiário: as colunas; NPC: a ficha (a Defesa antiga vale para as duas); personagem: nenhuma', () => {
    expect(defensesOf({ creature: { id: 1, imageUrl: null, pulses: 0, emberPulses: 0, physicalDefense: 9, supernaturalDefense: 3 }, npc: null })).toEqual({ physical: 9, supernatural: 3 })
    expect(defensesOf({ creature: null, npc: { id: 2, imageUrl: null, sheet: { physicalDefense: 6, supernaturalDefense: null } } })).toEqual({ physical: 6, supernatural: null })
    expect(defensesOf({ creature: null, npc: { id: 2, imageUrl: null, sheet: { defense: 12 } } })).toEqual({ physical: 12, supernatural: 12 })
    expect(defensesOf({ creature: null, npc: null })).toEqual({ physical: null, supernatural: null })
  })
})

describe('toBoardDrawing', () => {
  it('devolve os pontos como lista (ou vazia se o JSON vier estranho)', () => {
    const row = { id: 1, sceneId: 7, shape: 'line', color: '#ff0000', width: 0.1, authorId: 2 }
    expect(toBoardDrawing({ ...row, points: [0, 0, 1, 1] }).points).toEqual([0, 0, 1, 1])
    expect(toBoardDrawing({ ...row, points: { x: 1 } }).points).toEqual([])
  })
})

describe('toBoardScene', () => {
  const row = {
    id: 7,
    name: 'Cripta',
    backgroundUrl: null,
    backgroundX: 2,
    backgroundY: -1,
    backgroundWidth: 30,
    showGrid: false,
    fogEnabled: false,
    fog: [],
    fogVersion: 2,
    walls: [],
  }

  it('sem imagem, não há mapa (a posição guardada não vai junto)', () => {
    expect(toBoardScene(row)).toEqual({ sceneId: 7, sceneName: 'Cripta', background: null, showGrid: false, fog: { enabled: false, rects: [], version: 2 }, walls: [] })
  })

  it('com imagem, devolve a URL, a posição e a largura em casas', () => {
    expect(toBoardScene({ ...row, backgroundUrl: 'http://x/mapa.png' }).background).toEqual({ url: 'http://x/mapa.png', x: 2, y: -1, width: 30 })
  })

  it('névoa: lê os retângulos guardados e descarta o que estiver estragado', () => {
    const fog = [{ x: 1, y: 1, w: 2, h: 2, reveal: true }, { x: 'x' }]
    expect(toBoardScene({ ...row, fogEnabled: true, fog }).fog).toEqual({ enabled: true, rects: [{ x: 1, y: 1, w: 2, h: 2, reveal: true }], version: 2 })
  })

  it('paredes: lê as guardadas e descarta as estragadas', () => {
    const walls = [{ id: 'a', x1: 0, y1: 0, x2: 3, y2: 0 }, { id: 'b', x1: 1, y1: 1, x2: 1, y2: 1 }, { x1: 0 }]
    expect(toBoardScene({ ...row, walls }).walls).toEqual([{ id: 'a', x1: 0, y1: 0, x2: 3, y2: 0 }])
  })
})

describe('Brasa na peça', () => {
  it('personagem: cheia quando nunca mexida, sem passar do máximo da ficha', () => {
    expect(toBoardToken({ ...base, characterId: 4, character: iris })).toMatchObject({ embers: 3, maxEmbers: 3 })
    expect(toBoardToken({ ...base, embers: 1, characterId: 4, character: iris })).toMatchObject({ embers: 1 })
    expect(toBoardToken({ ...base, embers: 9, characterId: 4, character: iris })).toMatchObject({ embers: 3 })
  })

  it('criatura não tem Brasa', () => {
    expect(toBoardToken({ ...base, name: 'Lobo', maxHp: 8 })).toMatchObject({ embers: null, maxEmbers: null })
  })
})

describe('escudo e efeitos na peça', () => {
  const effect = (over: Record<string, unknown>) => ({ id: 'a1', name: 'Bênção', kind: 'BUFF', maxHp: 0, maxSpark: 0, test: null, ...over })

  it('os máximos somam os modificadores dos efeitos (nunca abaixo de 0)', () => {
    const token = toBoardToken({ ...base, characterId: 4, character: iris, effects: [effect({ maxHp: 5, maxSpark: -2 })] })
    expect(token).toMatchObject({ hp: 25, maxHp: 25, spark: 4, maxSpark: 4 })
    expect(toBoardToken({ ...base, name: 'Lobo', maxHp: 8, effects: [effect({ maxHp: -50 })] })).toMatchObject({ hp: 0, maxHp: 0 })
  })

  it('leva o escudo e os efeitos lidos do banco (descarta os estragados)', () => {
    const token = toBoardToken({ ...base, shield: 6, effects: [effect({}), { name: 'sem id' }] })
    expect(token.shield).toBe(6)
    expect(token.effects).toEqual([{ id: 'a1', name: 'Bênção', kind: 'BUFF', icon: null, maxHp: 0, maxSpark: 0, test: null, perTurn: 0, turns: null, skipTurn: false }])
  })

  it('Vida secreta: o escudo e os números dos efeitos somem, o nome fica', () => {
    const wolf = toBoardToken({ ...base, name: 'Lobo', maxHp: 12, shield: 3, effects: [effect({ name: 'Fúria', maxHp: 4 })] })
    const seen = tokenForViewer(wolf, { userId: 99, isMaster: false })
    expect(seen).toMatchObject({ hp: 0, maxHp: 0, shield: 0 })
    expect(seen.effects).toEqual([expect.objectContaining({ name: 'Fúria', maxHp: 0, perTurn: 0 })])
    expect(tokenForViewer(wolf, { userId: 99, isMaster: true })).toMatchObject({ shield: 3, maxHp: 16 })
  })
})

describe('tokenForViewer (Vida secreta de criaturas e NPCs)', () => {
  const creature = toBoardToken({ ...base, name: 'Lobo', maxHp: 12, hp: 5 })
  const npc = toBoardToken({ ...base, name: 'Capitão Rhys', maxHp: 18, npcId: 3, npc: { id: 3, imageUrl: null, sheet: {} } })
  const player = toBoardToken({ ...base, characterId: 4, character: iris })
  const jogador = { userId: 99, isMaster: false }

  it('jogador que não controla a peça não recebe a Vida de criatura nem de NPC', () => {
    expect(tokenForViewer(creature, jogador)).toMatchObject({ hp: 0, maxHp: 0, name: 'Lobo' })
    expect(tokenForViewer(npc, jogador)).toMatchObject({ hp: 0, maxHp: 0 })
  })

  it('o Mestre e quem controla a peça veem tudo', () => {
    expect(tokenForViewer(creature, { userId: 99, isMaster: true })).toMatchObject({ hp: 5, maxHp: 12 })
    expect(tokenForViewer(npc, { userId: 7, isMaster: false })).toMatchObject({ hp: 18, maxHp: 18 })
  })

  it('personagem de jogador: a Vida é de todos', () => {
    expect(tokenForViewer(player, jogador)).toMatchObject({ hp: 20, maxHp: 20 })
  })
})
