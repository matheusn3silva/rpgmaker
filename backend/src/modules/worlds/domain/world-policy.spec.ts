import { NOT_MY_WORLD, sortWorlds, WorldPolicy } from './world-policy'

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

  it('mesa: sem mundo, o mesmo de antes ou um mundo do Mestre', () => {
    expect(WorldPolicy.tableWorldError(null, 1, 5, null)).toBeNull()
    expect(WorldPolicy.tableWorldError(mine, 1, null, 3)).toBeNull()
    expect(WorldPolicy.tableWorldError(others, 1, null, 3)).toBe(NOT_MY_WORLD)
    expect(WorldPolicy.tableWorldError(null, 1, null, 99)).toBe(NOT_MY_WORLD)
    // Manter o mundo que a mesa já tem é sempre permitido
    expect(WorldPolicy.tableWorldError(others, 1, 3, 3)).toBeNull()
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
