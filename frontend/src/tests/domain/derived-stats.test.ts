import { describe, expect, it } from 'vitest'
import {
  ATTRIBUTE_ARRAY_TOTAL,
  damageBonus,
  damageBonusLabel,
  maxEmbers,
  maxVitality,
  movement,
  sizeHint,
  soul,
} from '@/domain/derived-stats'

// Mesmos casos do backend (characters/domain/derived-stats.spec.ts)
describe('valores calculados', () => {
  it('Vida = (CON + TAM) / 2, para baixo', () => {
    expect(maxVitality({ constitution: 15, size: 12 })).toBe(13)
  })

  it('Movimento 7, 8 ou 9 comparando FOR e DES com TAM', () => {
    expect(movement({ strength: 8, dexterity: 9, size: 12 })).toBe(7)
    expect(movement({ strength: 14, dexterity: 8, size: 12 })).toBe(8)
    expect(movement({ strength: 10, dexterity: 10, size: 10 })).toBe(8)
    expect(movement({ strength: 14, dexterity: 13, size: 12 })).toBe(9)
  })

  it('Alma = POD × 12', () => {
    expect(soul({ power: 13 })).toBe(156)
  })

  it('Brasa = POD ÷ 2, para baixo', () => {
    expect(maxEmbers({ power: 12 })).toBe(6)
    expect(maxEmbers({ power: 13 })).toBe(6)
    expect(maxEmbers({ power: 1 })).toBe(0)
  })

  it('Dano Extra pela tabela de FOR + TAM', () => {
    expect(damageBonus({ strength: 6, size: 6 })).toEqual({ damageBonus: '-2' })
    expect(damageBonus({ strength: 10, size: 10 })).toEqual({ damageBonus: null })
    expect(damageBonus({ strength: 16, size: 14 })).toEqual({ damageBonus: '+1d4' })
    expect(damageBonus({ strength: 52, size: 52 })).toEqual({ damageBonus: '+5d6' })
    expect(damageBonus({ strength: 60, size: 61 })).toEqual({ damageBonus: '+7d6' })
    expect(damageBonusLabel(null)).toBe('Nenhum')
  })

  it('campo vazio no formulário conta como 0', () => {
    expect(maxVitality({ constitution: '' as unknown as number, size: 12 })).toBe(6)
  })
})

describe('ajudas da ficha', () => {
  it('distribuição sugerida soma 92', () => {
    expect(ATTRIBUTE_ARRAY_TOTAL).toBe(92)
  })

  it('altura e peso pelo TAM', () => {
    expect(sizeHint(12)).toBe('1,60–1,70 m · 70–80 kg')
    expect(sizeHint(13)).toBe('1,60–1,70 m · 70–80 kg')
    expect(sizeHint(30)).toBeNull()
  })
})
