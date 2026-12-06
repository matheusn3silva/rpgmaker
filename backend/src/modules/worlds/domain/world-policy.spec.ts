import { NOT_MY_WORLD, sortWorlds, UNUSABLE_WORLD, WorldPolicy } from './world-policy'

const mine = { ownerId: 1 }
const others = { ownerId: 2 }

describe('WorldPolicy', () => {
  it('só o dono edita', () => {
    expect(WorldPolicy.canEdit(mine, 1)).toBe(true)
    expect(WorldPolicy.canEdit(others, 1)).toBe(false)
  })

  it('o mundo de outra pessoa só aparece para quem joga numa mesa dele', () => {
    expect(WorldPolicy.canView(mine, 1, false)).toBe(true)
    expect(WorldPolicy.canView(others, 1, false)).toBe(false)
    expect(WorldPolicy.canView(others, 1, true)).toBe(true)
  })

  it('mesa e criatura: sem mundo, o mesmo de antes ou um mundo de quem pede', () => {
    expect(WorldPolicy.ownedWorldError(null, 1, 5, null)).toBeNull()
    expect(WorldPolicy.ownedWorldError(mine, 1, null, 3)).toBeNull()
    expect(WorldPolicy.ownedWorldError(others, 1, null, 3)).toBe(NOT_MY_WORLD)
    expect(WorldPolicy.ownedWorldError(null, 1, null, 99)).toBe(NOT_MY_WORLD)
    // Manter o mundo que já tem é sempre permitido
    expect(WorldPolicy.ownedWorldError(others, 1, 3, 3)).toBeNull()
  })

  it('ficha: também o mundo de uma mesa onde a pessoa joga', () => {
    expect(WorldPolicy.sheetWorldError(mine, 1, false, null, 3)).toBeNull()
    expect(WorldPolicy.sheetWorldError(others, 1, true, null, 3)).toBeNull()
    expect(WorldPolicy.sheetWorldError(others, 1, false, null, 3)).toBe(UNUSABLE_WORLD)
    expect(WorldPolicy.sheetWorldError(null, 1, false, null, 99)).toBe(UNUSABLE_WORLD)
    expect(WorldPolicy.sheetWorldError(others, 1, false, 3, 3)).toBeNull()
    expect(WorldPolicy.sheetWorldError(null, 1, false, 3, null)).toBeNull()
  })

  it('cabe na mesa: uma das duas sem mundo, ou o mesmo mundo', () => {
    expect(WorldPolicy.fitsTable(null, 2)).toBe(true)
    expect(WorldPolicy.fitsTable(1, null)).toBe(true)
    expect(WorldPolicy.fitsTable(1, 1)).toBe(true)
    expect(WorldPolicy.fitsTable(1, 2)).toBe(false)
  })

  it('lista: os seus primeiro, por nome', () => {
    const list = sortWorlds([
      { name: 'Zênite', isMine: false },
      { name: 'Brasil 1920', isMine: true },
      { name: 'Aldeia', isMine: false },
      { name: 'Ártico', isMine: true },
    ])
    expect(list.map((w) => w.name)).toEqual(['Ártico', 'Brasil 1920', 'Aldeia', 'Zênite'])
  })
})
