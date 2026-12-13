import {
  isRollable,
  normalizeSheetFields,
  normalizeSheetValues,
  numericValue,
  readResource,
  readSheetFields,
  readSheetValues,
  SHEET_LIMITS,
  TABLE_EDITABLE_TYPES,
  tableFieldValue,
  type SheetField,
} from './sheet-template'

const FIELDS: SheetField[] = [
  { id: 'for', label: 'Força', type: 'ATRIBUTO' },
  { id: 'fur', label: 'Furtividade', type: 'PERICIA' },
  { id: 'san', label: 'Sanidade', type: 'RECURSO' },
  { id: 'def', label: 'Defesa', type: 'NUMERO' },
  { id: 'ant', label: 'Antecedente', type: 'TEXTO' },
]

describe('normalizeSheetFields', () => {
  it('mantém ids válidos e tira espaços dos nomes', () => {
    const result = normalizeSheetFields([{ id: 'for', label: '  Força ', type: 'ATRIBUTO' }])
    expect(result).toEqual({ ok: true, value: [{ id: 'for', label: 'Força', type: 'ATRIBUTO' }] })
  })

  it('gera ids novos para campos sem id, inválidos ou repetidos, sem colidir com os existentes', () => {
    const result = normalizeSheetFields([
      { id: 'c1', label: 'A', type: 'NUMERO' },
      { label: 'B', type: 'NUMERO' },
      { id: 'Inválido!', label: 'C', type: 'TEXTO' },
      { id: 'c1', label: 'D', type: 'RECURSO' },
    ])
    expect(result.ok && result.value.map((f) => f.id)).toEqual(['c1', 'c2', 'c3', 'c4'])
  })

  it('recusa nome vazio, nome longo, tipo desconhecido e campos demais', () => {
    expect(normalizeSheetFields([{ label: '  ', type: 'NUMERO' }]).ok).toBe(false)
    expect(normalizeSheetFields([{ label: 'x'.repeat(SHEET_LIMITS.label + 1), type: 'NUMERO' }]).ok).toBe(false)
    expect(normalizeSheetFields([{ label: 'X', type: 'DADO' }]).ok).toBe(false)
    const many = Array.from({ length: SHEET_LIMITS.fields + 1 }, (_, i) => ({ label: `F${i}`, type: 'NUMERO' }))
    expect(normalizeSheetFields(many).ok).toBe(false)
  })
})

describe('atributo da perícia', () => {
  it('liga a perícia a um ATRIBUTO da lista, mesmo quando o id dele é trocado', () => {
    const result = normalizeSheetFields([
      { id: 'des', label: 'Destreza', type: 'ATRIBUTO' },
      { id: 'furt', label: 'Furtividade', type: 'PERICIA', attribute: 'des' },
      { id: 'BAD ID', label: 'Força', type: 'ATRIBUTO' },
      { label: 'Atletismo', type: 'PERICIA', attribute: 'BAD ID' },
    ])
    expect(result.ok && result.value).toEqual([
      { id: 'des', label: 'Destreza', type: 'ATRIBUTO' },
      { id: 'furt', label: 'Furtividade', type: 'PERICIA', attribute: 'des' },
      { id: 'c1', label: 'Força', type: 'ATRIBUTO' },
      { id: 'c2', label: 'Atletismo', type: 'PERICIA', attribute: 'c1' },
    ])
  })

  it('ignora a ligação que não aponta para um atributo ou que não é de perícia', () => {
    const result = normalizeSheetFields([
      { id: 'san', label: 'Sanidade', type: 'RECURSO' },
      { id: 'a', label: 'A', type: 'PERICIA', attribute: 'san' },
      { id: 'b', label: 'B', type: 'PERICIA', attribute: 'sumiu' },
      { id: 'c', label: 'C', type: 'NUMERO', attribute: 'san' },
    ])
    expect(result.ok && result.value.every((field) => !('attribute' in field))).toBe(true)
  })

  it('no banco: a ligação só vale se o atributo ainda existir', () => {
    const stored = [
      { id: 'des', label: 'Destreza', type: 'ATRIBUTO' },
      { id: 'furt', label: 'Furtividade', type: 'PERICIA', attribute: 'des' },
      { id: 'atl', label: 'Atletismo', type: 'PERICIA', attribute: 'for' },
    ]
    expect(readSheetFields(stored)).toEqual([
      { id: 'des', label: 'Destreza', type: 'ATRIBUTO' },
      { id: 'furt', label: 'Furtividade', type: 'PERICIA', attribute: 'des' },
      { id: 'atl', label: 'Atletismo', type: 'PERICIA' },
    ])
  })
})

describe('readSheetFields', () => {
  it('ignora o que está fora do formato', () => {
    expect(readSheetFields(null)).toEqual([])
    expect(readSheetFields([{ id: 'a', label: 'A', type: 'NUMERO' }, { id: 1 }, 'x', { id: 'b', label: 'B', type: 'X' }])).toEqual([
      { id: 'a', label: 'A', type: 'NUMERO' },
    ])
  })
})

describe('readResource', () => {
  it('limita o atual entre 0 e o máximo e usa o máximo quando falta o atual', () => {
    expect(readResource({ max: 10 })).toEqual({ current: 10, max: 10 })
    expect(readResource({ current: 15, max: 10 })).toEqual({ current: 10, max: 10 })
    expect(readResource({ current: -3, max: 10 })).toEqual({ current: 0, max: 10 })
    expect(readResource({ current: 2 })).toBeNull()
    expect(readResource(5)).toBeNull()
  })
})

describe('normalizeSheetValues', () => {
  it('guarda cada tipo no seu formato e descarta campos que o sistema não tem', () => {
    const result = normalizeSheetValues(FIELDS, {
      for: 60,
      fur: 45.9,
      san: { current: 40, max: 50 },
      def: 12,
      ant: '  Ex-policial ',
      outro: 99,
    })
    expect(result).toEqual({
      ok: true,
      value: { for: 60, fur: 45, san: { current: 40, max: 50 }, def: 12, ant: 'Ex-policial' },
    })
  })

  it('deixa de fora valores vazios', () => {
    expect(normalizeSheetValues(FIELDS, { for: null, ant: '', def: undefined })).toEqual({ ok: true, value: {} })
  })

  it('limita números à faixa', () => {
    const result = normalizeSheetValues(FIELDS, { for: 100000, def: -100000 })
    expect(result).toEqual({ ok: true, value: { for: SHEET_LIMITS.number, def: -SHEET_LIMITS.number } })
  })

  it('recusa tipo errado e texto longo demais, dizendo o campo', () => {
    expect(normalizeSheetValues(FIELDS, { for: '10' })).toEqual({ ok: false, error: 'Força: digite um número' })
    expect(normalizeSheetValues(FIELDS, { ant: 5 })).toEqual({ ok: false, error: 'Antecedente: digite um texto' })
    expect(normalizeSheetValues(FIELDS, { san: 5 })).toEqual({ ok: false, error: 'Sanidade: informe o valor máximo' })
    expect(normalizeSheetValues(FIELDS, { ant: 'x'.repeat(SHEET_LIMITS.text + 1) }).ok).toBe(false)
  })
})

describe('readSheetValues', () => {
  it('lê só os campos que o sistema tem hoje, no tipo atual', () => {
    const stored = { for: 50, san: { current: 3, max: 10 }, ant: 'Texto', removido: 7, def: 'era texto' }
    expect(readSheetValues(FIELDS, stored)).toEqual({ for: 50, san: { current: 3, max: 10 }, ant: 'Texto' })
    expect(readSheetValues(FIELDS, null)).toEqual({})
    expect(readSheetValues(FIELDS, [1, 2])).toEqual({})
  })
})

describe('isRollable / numericValue', () => {
  it('só atributos e perícias rolam teste', () => {
    expect(['ATRIBUTO', 'PERICIA', 'RECURSO', 'NUMERO', 'TEXTO'].filter((t) => isRollable(t as SheetField['type']))).toEqual([
      'ATRIBUTO',
      'PERICIA',
    ])
  })

  it('campo sem valor vale 0 no teste', () => {
    expect(numericValue({ for: 12 }, 'for')).toBe(12)
    expect(numericValue({}, 'for')).toBe(0)
  })
})

describe('Marcador, Escolha e Marcas', () => {
  const NEW: SheetField[] = [
    { id: 'insp', label: 'Inspiração', type: 'MARCADOR' },
    { id: 'alin', label: 'Alinhamento', type: 'ESCOLHA', options: ['Leal', 'Neutro', 'Caótico'] },
    { id: 'morte', label: 'Testes contra a morte', type: 'MARCAS', marks: 3 },
  ]

  it('a Escolha guarda as opções sem espaços, vazias ou repetidas; precisa de pelo menos uma', () => {
    const result = normalizeSheetFields([{ id: 'alin', label: 'Alinhamento', type: 'ESCOLHA', options: [' Leal ', '', 'Neutro', 'Leal'] }])
    expect(result).toEqual({ ok: true, value: [{ id: 'alin', label: 'Alinhamento', type: 'ESCOLHA', options: ['Leal', 'Neutro'] }] })
    expect(normalizeSheetFields([{ label: 'Raça', type: 'ESCOLHA', options: ['  '] }])).toEqual({ ok: false, error: 'Raça: escreva as opções da escolha' })
    expect(normalizeSheetFields([{ label: 'Raça', type: 'ESCOLHA' }])).toEqual({ ok: false, error: 'Raça: escreva as opções da escolha' })
    const many = Array.from({ length: SHEET_LIMITS.options + 1 }, (_, i) => `Opção ${i}`)
    expect(normalizeSheetFields([{ label: 'Raça', type: 'ESCOLHA', options: many }])).toEqual({ ok: false, error: `Raça: até ${SHEET_LIMITS.options} opções` })
    expect(normalizeSheetFields([{ label: 'Raça', type: 'ESCOLHA', options: ['x'.repeat(SHEET_LIMITS.option + 1)] }])).toEqual({
      ok: false,
      error: `Raça: opções com até ${SHEET_LIMITS.option} caracteres`,
    })
  })

  it('as Marcas vão de 1 a 10 (padrão 3); os outros tipos não guardam opções nem marcas', () => {
    const result = normalizeSheetFields([
      { label: 'Exaustão', type: 'MARCAS', marks: 6 },
      { label: 'Morte', type: 'MARCAS' },
      { label: 'Força', type: 'ATRIBUTO', options: ['a'], marks: 2 },
    ])
    expect(result.ok && result.value).toEqual([
      { id: 'c1', label: 'Exaustão', type: 'MARCAS', marks: 6 },
      { id: 'c2', label: 'Morte', type: 'MARCAS', marks: 3 },
      { id: 'c3', label: 'Força', type: 'ATRIBUTO' },
    ])
    expect(normalizeSheetFields([{ label: 'Morte', type: 'MARCAS', marks: 0 }])).toEqual({ ok: false, error: 'Morte: de 1 a 10 marcas' })
    expect(normalizeSheetFields([{ label: 'Morte', type: 'MARCAS', marks: 11 }])).toEqual({ ok: false, error: 'Morte: de 1 a 10 marcas' })
  })

  it('lê opções e marcas do banco, ignorando o que estiver fora do formato', () => {
    expect(
      readSheetFields([
        { id: 'a', label: 'A', type: 'ESCOLHA', options: ['x', 3, 'y'] },
        { id: 'b', label: 'B', type: 'MARCAS', marks: 40 },
        { id: 'c', label: 'C', type: 'MARCAS' },
        { id: 'd', label: 'D', type: 'MARCADOR', marks: 2 },
      ]),
    ).toEqual([
      { id: 'a', label: 'A', type: 'ESCOLHA', options: ['x', 'y'] },
      { id: 'b', label: 'B', type: 'MARCAS', marks: 10 },
      { id: 'c', label: 'C', type: 'MARCAS', marks: 3 },
      { id: 'd', label: 'D', type: 'MARCADOR' },
    ])
  })

  it('valores: Marcador sim/não, uma opção da lista e as Marcas até o total', () => {
    expect(normalizeSheetValues(NEW, { insp: true, alin: ' Caótico ', morte: 9 })).toEqual({ ok: true, value: { insp: true, alin: 'Caótico', morte: 3 } })
    // Desmarcado, em branco e zero não ficam guardados
    expect(normalizeSheetValues(NEW, { insp: false, alin: '', morte: 0 })).toEqual({ ok: true, value: {} })
    expect(normalizeSheetValues(NEW, { insp: 'sim' })).toEqual({ ok: false, error: 'Inspiração: marque ou desmarque' })
    expect(normalizeSheetValues(NEW, { alin: 'Bom' })).toEqual({ ok: false, error: 'Alinhamento: escolha uma das opções' })
    expect(normalizeSheetValues(NEW, { morte: 'duas' })).toEqual({ ok: false, error: 'Testes contra a morte: digite um número' })
  })

  it('a ficha salva perde a opção que saiu da lista e as Marcas além do total', () => {
    const stored = { insp: true, alin: 'Mau', morte: 5 }
    expect(readSheetValues(NEW, stored)).toEqual({ insp: true, morte: 3 })
    expect(readSheetValues(NEW, { insp: 'true', alin: 'Leal' })).toEqual({ alin: 'Leal' })
  })

  it('na mesa: Recurso, Marcas e Marcador mudam com toques; os outros não', () => {
    expect(TABLE_EDITABLE_TYPES).toEqual(['RECURSO', 'MARCAS', 'MARCADOR'])
    expect(tableFieldValue(NEW[2]!, {}, 2)).toBe(2)
    expect(tableFieldValue(NEW[2]!, {}, 7)).toBe(3)
    expect(tableFieldValue(NEW[2]!, {}, -1)).toBe(0)
    expect(tableFieldValue(NEW[0]!, {}, 1)).toBe(true)
    expect(tableFieldValue(NEW[0]!, { insp: true }, 0)).toBe(false)
    expect(tableFieldValue(FIELDS[2]!, { san: { current: 3, max: 10 } }, 12)).toEqual({ current: 10, max: 10 })
    expect(tableFieldValue(FIELDS[0]!, {}, 3)).toBeNull()
    expect(tableFieldValue(NEW[1]!, {}, 1)).toBeNull()
  })
})

describe('Seções', () => {
  const WITH_SECTIONS: SheetField[] = [
    { id: 's1', label: 'Combate', type: 'SECAO' },
    { id: 'for', label: 'Força', type: 'ATRIBUTO' },
    { id: 's2', label: 'Magias', type: 'SECAO' },
    { id: 'mana', label: 'Mana', type: 'RECURSO' },
  ]

  it('a seção é um campo com nome, sem valor nem teste', () => {
    const result = normalizeSheetFields([
      { label: ' Combate ', type: 'SECAO', options: ['x'], marks: 2 },
      { label: 'Força', type: 'ATRIBUTO' },
    ])
    expect(result.ok && result.value).toEqual([
      { id: 'c1', label: 'Combate', type: 'SECAO' },
      { id: 'c2', label: 'Força', type: 'ATRIBUTO' },
    ])
    expect(normalizeSheetFields([{ label: '', type: 'SECAO' }])).toEqual({ ok: false, error: 'Dê um nome para cada campo da ficha' })
    expect(isRollable('SECAO')).toBe(false)
  })

  it('valores enviados ou guardados para uma seção são ignorados', () => {
    expect(normalizeSheetValues(WITH_SECTIONS, { s1: 5, for: 12 })).toEqual({ ok: true, value: { for: 12 } })
    expect(readSheetValues(WITH_SECTIONS, { s1: 5, s2: 'x', mana: { current: 2, max: 4 } })).toEqual({ mana: { current: 2, max: 4 } })
    expect(tableFieldValue(WITH_SECTIONS[0]!, {}, 1)).toBeNull()
  })
})
