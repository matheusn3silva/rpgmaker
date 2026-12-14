import { describe, expect, it } from 'vitest'
import { shouldReloadSheet } from '@/domain/sheet-sync'

const view = { myId: 7, openCharacterId: 4 }

describe('shouldReloadSheet', () => {
  it('recarrega quando outra pessoa muda a ficha aberta', () => {
    expect(shouldReloadSheet({ characterId: 4, byUserId: 2 }, view)).toBe(true)
  })

  it('o que você muda na mesa já aparece: não recarrega', () => {
    expect(shouldReloadSheet({ characterId: 4, byUserId: 7 }, view)).toBe(false)
  })

  it('salva na tela do personagem: recarrega até para quem salvou (outra aba ou aparelho)', () => {
    expect(shouldReloadSheet({ characterId: 4, byUserId: 7, fromEditor: true }, view)).toBe(true)
  })

  it('aviso de outro personagem ou sem ficha aberta: não recarrega', () => {
    expect(shouldReloadSheet({ characterId: 5, byUserId: 2, fromEditor: true }, view)).toBe(false)
    expect(shouldReloadSheet({ characterId: 4, byUserId: 2 }, { myId: 7, openCharacterId: null })).toBe(false)
  })
})
