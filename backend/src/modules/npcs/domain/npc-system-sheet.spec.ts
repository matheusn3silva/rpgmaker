import { npcInitiativeValue, npcRollableField, readNpcSystemSheet } from './npc-system-sheet'

const FIELDS = [
  { id: 'des', label: 'Destreza', type: 'ATRIBUTO' },
  { id: 'furt', label: 'Furtividade', type: 'PERICIA', attribute: 'des' },
  { id: 'ca', label: 'Classe de Armadura', type: 'NUMERO' },
  { id: 'nota', label: 'Nota', type: 'TEXTO' },
]

describe('ficha de NPC do sistema', () => {
  it('lê só os valores dos campos que a ficha tem hoje', () => {
    const sheet = readNpcSystemSheet(FIELDS, { des: 14, ca: 12, sumiu: 3, nota: 'Manca' })
    expect(sheet.values).toEqual({ des: 14, ca: 12, nota: 'Manca' })
    expect(sheet.fields.map((f) => f.id)).toEqual(['des', 'furt', 'ca', 'nota'])
  })

  it('aceita JSON quebrado como ficha vazia', () => {
    expect(readNpcSystemSheet(null, 'x')).toEqual({ fields: [], values: {} })
    expect(readNpcSystemSheet(FIELDS, [1, 2]).values).toEqual({})
  })

  it('só Atributos e Perícias rolam teste', () => {
    const sheet = readNpcSystemSheet(FIELDS, {})
    expect(npcRollableField(sheet, 'des')?.label).toBe('Destreza')
    expect(npcRollableField(sheet, 'furt')?.attribute).toBe('des')
    expect(npcRollableField(sheet, 'ca')).toBeNull()
    expect(npcRollableField(sheet, 'nota')).toBeNull()
    expect(npcRollableField(sheet, 'nada')).toBeNull()
  })

  it('a iniciativa usa o Atributo da ficha de NPC quando ele foi preenchido', () => {
    expect(npcInitiativeValue(readNpcSystemSheet(FIELDS, { des: 16 }), 'des')).toBe(16)
    // Em branco ou fora da ficha de NPC: vale a DES digitada no NPC
    expect(npcInitiativeValue(readNpcSystemSheet(FIELDS, {}), 'des')).toBeNull()
    expect(npcInitiativeValue(readNpcSystemSheet(FIELDS, { des: 16 }), 'agi')).toBeNull()
    // Só um Atributo vale (a Perícia com o mesmo id não)
    expect(npcInitiativeValue(readNpcSystemSheet(FIELDS, { furt: 5 }), 'furt')).toBeNull()
  })
})
