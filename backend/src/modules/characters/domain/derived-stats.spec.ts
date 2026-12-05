import type { AttributeValues } from './attributes'
import { calculatedStatus, damageBonus, maxVitality, movement, soul } from './derived-stats'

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

describe('Dano Extra e Corpo (FOR + TAM)', () => {
  const at = (total: number) => damageBonus({ strength: total, size: 0 })

  it.each([
    [2, '-2', -2],
    [12, '-2', -2],
    [13, '-1', -1],
    [16, '-1', -1],
    [17, null, 0],
    [24, null, 0],
    [25, '+1d4', 1],
    [32, '+1d4', 1],
    [33, '+1d6', 2],
    [40, '+1d6', 2],
    [41, '+2d6', 3],
    [56, '+2d6', 3],
    [57, '+3d6', 4],
    [72, '+3d6', 4],
    [73, '+4d6', 5],
    [88, '+4d6', 5],
    [89, '+5d6', 6],
    [104, '+5d6', 6],
  ])('FOR+TAM %i → %s, Corpo %i', (total, bonus, build) => {
    expect(at(total)).toEqual({ damageBonus: bonus, build })
  })

  it('acima de 104: +1d6 e +1 de Corpo a cada 16 pontos ou parte', () => {
    expect(at(105)).toEqual({ damageBonus: '+6d6', build: 7 })
    expect(at(120)).toEqual({ damageBonus: '+6d6', build: 7 })
    expect(at(121)).toEqual({ damageBonus: '+7d6', build: 8 })
  })

  it('soma FOR e TAM', () => {
    expect(damageBonus({ strength: 16, size: 14 })).toEqual({ damageBonus: '+1d4', build: 1 })
  })
})

describe('calculatedStatus', () => {
  it('junta Vida, Centelha, Alma e Movimento', () => {
    const a = { ...base, strength: 16, constitution: 14, size: 12, power: 13 }
    expect(calculatedStatus('ASHEN', a)).toEqual({ vitality: 13, spark: 14, soul: 156, movement: 8 })
  })
})
