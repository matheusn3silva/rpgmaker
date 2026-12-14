import { sheetStatusChange, sheetStatusKeys } from './sheet-status'

describe('máximos da ficha na mesa', () => {
  it('Vida, Alma e Movimento vêm dos Atributos; Centelha e Brasa, do arquétipo', () => {
    expect(sheetStatusKeys(true, true)).toEqual(['vitality', 'spark', 'embers', 'soul', 'movement'])
    expect(sheetStatusKeys(true, false)).toEqual(['vitality', 'soul', 'movement'])
    expect(sheetStatusKeys(false, true)).toEqual(['spark', 'embers'])
    expect(sheetStatusKeys(false, false)).toEqual([])
  })

  it('só muda o que a ficha tem e o que foi enviado, entre 0 e o máximo', () => {
    const keys = sheetStatusKeys(true, false)
    expect(sheetStatusChange({ vitality: 20, spark: 9, soul: -3, movement: 99999 }, keys)).toEqual({ vitality: 20, soul: 0, movement: 9999 })
  })

  it('nada para mudar = null', () => {
    expect(sheetStatusChange({ spark: 5 }, sheetStatusKeys(true, false))).toBeNull()
    expect(sheetStatusChange({}, sheetStatusKeys(true, true))).toBeNull()
  })
})
