import { describe, expect, test } from 'vitest'
import { hpChange, hpChangeLabel } from '@/domain/hp-floats'

const at = (hp: number, shield = 0, maxHp = 20) => ({ hp, shield, maxHp })

describe('hpChange (o número que sobe da peça)', () => {
  test('dano: o que caiu da Vida e do escudo juntos', () => {
    expect(hpChange(at(20), at(15))).toEqual({ kind: 'damage', amount: 5 })
    // O escudo absorveu 3 e a Vida perdeu 2
    expect(hpChange(at(20, 3), at(18, 0))).toEqual({ kind: 'damage', amount: 5 })
    // Só o escudo
    expect(hpChange(at(20, 4), at(20, 1))).toEqual({ kind: 'damage', amount: 3 })
  })

  test('cura: o que a Vida subiu', () => {
    expect(hpChange(at(10), at(13))).toEqual({ kind: 'heal', amount: 3 })
  })

  test('nada a mostrar: igual, peça nova, Vida escondida, só escudo novo ou o máximo mudou junto', () => {
    expect(hpChange(at(10), at(10))).toBeNull()
    expect(hpChange(null, at(10))).toBeNull()
    expect(hpChange(at(10), null)).toBeNull()
    // Ganhar escudo não é cura
    expect(hpChange(at(10, 0), at(10, 5))).toBeNull()
    // Efeito de Vida máxima (ou a ficha salva) leva a atual junto
    expect(hpChange(at(20, 0, 20), at(15, 0, 15))).toBeNull()
  })

  test('o rótulo: −5 e +3', () => {
    expect(hpChangeLabel({ kind: 'damage', amount: 5 })).toBe('−5')
    expect(hpChangeLabel({ kind: 'heal', amount: 3 })).toBe('+3')
  })
})
