import { describe, expect, test } from 'vitest'
import { calculatedStatus, clampStatus, MAX_STATUS_VALUE, statusChanges, statusFrom } from '@/domain/editable-status'

const attrs = { strength: 10, dexterity: 10, constitution: 15, intelligence: 10, education: 10, presence: 10, size: 12, power: 13 }

// Mesmos casos do backend (derived-stats.spec.ts)
describe('status editáveis', () => {
  test('o cálculo da criação: Vida, Centelha, Brasa, Alma e Movimento', () => {
    expect(calculatedStatus('constitution', attrs)).toEqual({ vitality: 13, spark: 14, embers: 6, soul: 156, movement: 7 })
  })

  test('sem arquétipo, Centelha e Brasa ficam 0', () => {
    expect(calculatedStatus(null, attrs)).toMatchObject({ spark: 0, embers: 0, vitality: 13 })
  })

  test('valores ficam inteiros entre 0 e o máximo; vazio = 0', () => {
    expect(clampStatus('12')).toBe(12)
    expect(clampStatus(-3)).toBe(0)
    expect(clampStatus(1e9)).toBe(MAX_STATUS_VALUE)
    expect(clampStatus('')).toBe(0)
    expect(clampStatus(7.9)).toBe(7)
  })

  test('lê os status salvos (ausentes = 0)', () => {
    expect(statusFrom({ vitality: 20, spark: null })).toEqual({ vitality: 20, spark: 0, embers: 0, soul: 0, movement: 0 })
    expect(statusFrom(null)).toEqual({ vitality: 0, spark: 0, embers: 0, soul: 0, movement: 0 })
  })

  test('na mesa, só vai o que mudou e o que a ficha tem', () => {
    const before = { vitality: 12, spark: null, embers: null, soul: 120, movement: 8 }
    expect(statusChanges(before, { vitality: '15', spark: 9, soul: 120, movement: 8 })).toEqual({ vitality: 15 })
    expect(statusChanges(before, { vitality: 12, soul: 120 })).toBeNull()
  })
})
