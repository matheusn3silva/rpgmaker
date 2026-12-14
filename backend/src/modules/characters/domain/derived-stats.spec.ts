import type { AttributeValues } from './attributes'
import { calculatedStatus, damageBonus, MAX_STATUS_VALUE, maxEmbers, maxVitality, movement, resolveStatus, soul } from './derived-stats'

const base: AttributeValues = {
  strength: 10,
  dexterity: 10,
  constitution: 10,
  intelligence: 10,
  education: 10,
  presence: 10,
  size: 10,
  power: 10,
}

describe('Vida', () => {
  it('(CON + TAM) / 2, arredondando para baixo', () => {
    expect(maxVitality({ constitution: 14, size: 12 })).toBe(13)
    expect(maxVitality({ constitution: 15, size: 12 })).toBe(13)
  })
})

describe('Movimento', () => {
  it('FOR e DES menores que TAM → 7', () => {
    expect(movement({ strength: 8, dexterity: 9, size: 12 })).toBe(7)
  })

  it('FOR e DES maiores que TAM → 9', () => {
    expect(movement({ strength: 14, dexterity: 13, size: 12 })).toBe(9)
  })

  it('um deles maior ou igual a TAM, ou os três iguais → 8', () => {
    expect(movement({ strength: 14, dexterity: 8, size: 12 })).toBe(8)
    expect(movement({ strength: 12, dexterity: 8, size: 12 })).toBe(8)
    expect(movement({ strength: 12, dexterity: 14, size: 12 })).toBe(8)
    expect(movement({ strength: 10, dexterity: 10, size: 10 })).toBe(8)
  })
})

describe('Alma', () => {
  it('POD × 12', () => {
    expect(soul({ power: 13 })).toBe(156)
    expect(soul({ power: 0 })).toBe(0)
  })
})

describe('Brasa', () => {
  it('POD ÷ 2, arredondando para baixo', () => {
    expect(maxEmbers({ power: 12 })).toBe(6)
    expect(maxEmbers({ power: 13 })).toBe(6)
    expect(maxEmbers({ power: 1 })).toBe(0)
    expect(maxEmbers({ power: 0 })).toBe(0)
  })
})

describe('Dano Extra (FOR + TAM)', () => {
  const at = (total: number) => damageBonus({ strength: total, size: 0 })

  it.each([
    [2, '-2'],
    [12, '-2'],
    [13, '-1'],
    [16, '-1'],
    [17, null],
    [24, null],
    [25, '+1d4'],
    [32, '+1d4'],
    [33, '+1d6'],
    [40, '+1d6'],
    [41, '+2d6'],
    [56, '+2d6'],
    [57, '+3d6'],
    [72, '+3d6'],
    [73, '+4d6'],
    [88, '+4d6'],
    [89, '+5d6'],
    [104, '+5d6'],
  ])('FOR+TAM %i → %s', (total, bonus) => {
    expect(at(total)).toEqual({ damageBonus: bonus })
  })

  it('acima de 104: +1d6 a cada 16 pontos ou parte', () => {
    expect(at(105)).toEqual({ damageBonus: '+6d6' })
    expect(at(120)).toEqual({ damageBonus: '+6d6' })
    expect(at(121)).toEqual({ damageBonus: '+7d6' })
  })

  it('soma FOR e TAM', () => {
    expect(damageBonus({ strength: 16, size: 14 })).toEqual({ damageBonus: '+1d4' })
  })
})

describe('calculatedStatus', () => {
  it('junta Vida, Centelha, Brasa, Alma e Movimento', () => {
    const a = { ...base, strength: 16, constitution: 14, size: 12, power: 13 }
    // Ashen: Centelha = (CON 14 + POD 13) / 2 = 13; Brasa = 13 / 2 = 6
    expect(calculatedStatus('constitution', a)).toEqual({ vitality: 13, spark: 13, embers: 6, soul: 156, movement: 8 })
  })

  it('sem arquétipo: sem Centelha e sem Brasa', () => {
    expect(calculatedStatus(null, { ...base, power: 14 })).toMatchObject({ spark: 0, embers: 0 })
  })
})

describe('resolveStatus (o cálculo vale só na criação)', () => {
  const base = { vitality: 12, spark: 13, embers: 6, soul: 144, movement: 8 }

  it('o valor enviado vence; o que não veio fica com a base', () => {
    expect(resolveStatus({ vitality: 20, soul: undefined }, base, true)).toEqual({ ...base, vitality: 20 })
  })

  it('fica entre 0 e o máximo e ignora o que não é número', () => {
    expect(resolveStatus({ spark: -5, movement: 1e9, soul: Number.NaN }, base, true)).toMatchObject({ spark: 0, movement: MAX_STATUS_VALUE, soul: 144 })
  })

  it('sem arquétipo, Centelha e Brasa ficam 0 mesmo se enviadas', () => {
    expect(resolveStatus({ spark: 9, embers: 4 }, base, false)).toMatchObject({ spark: 0, embers: 0, vitality: 12 })
  })
})
